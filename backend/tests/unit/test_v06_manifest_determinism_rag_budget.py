"""Automated V-06 Integrity, H Determinism & RAG/Budget Coverage tests (SCRUM-42).

Covers:
  1. Locked manifest.json (`v1.1-s4-unconfounded`) SHA-256 & anti-confound policy verification
     + negative tamper detection.
  2. 100% determinism of Config `H` across independent reruns of all 12 cases (`C-01..C-12`)
     and interleaved 120-run schedule determinism.
  3. Zero adversarial chunk leakage (`CHK-ADV-01` / `CIT-ADV-01`) on `C-11` across both
     `LockedEvalRAGRetriever` and `SqliteFts5RagRetriever` + end-to-end `M1`.
  4. 100% RAG abstention on `C-12` (Ba Tơ, empty gold `[]`, `Recall@3 = N/A`) across both
     retrievers + end-to-end `M1`.
  5. `rag_budget_analyzer.py` & `benchmark_cli.py analyze-rag-budget`: Retrieval Recall@3,
     Abstention, Required Budget Coverage (direct snapshot items + legacy JSONL fallback),
     error-retention in denominators, and negative leak/abstention failure detection.
"""

from __future__ import annotations

import copy
import json
from pathlib import Path
from typing import Any

import pytest

from app.agents.coordinator_v2 import CoordinatorPlanServiceV2, ResourceLedgerV2
from app.core.errors import ApiError
from app.eval.benchmark_cli import (
    EXPECTED_MANIFEST_VERSION,
    main,
    verify_locked_manifest,
)
from app.eval.cases_v1 import (
    EVAL_FIXTURE_DIR,
    MANIFEST_PATH,
    LockedEvalRAGRetriever,
    build_eval_cases_v1,
    load_corpus_gold,
    load_eval_catalog,
    load_eval_cost_catalog,
    load_eval_oracles,
)
from app.eval.rag_budget_analyzer import (
    analyze_rag_and_budget_jsonl,
    analyze_rag_and_budget_records,
    compute_required_budget_coverage_from_items,
    render_rag_budget_report_markdown,
)
from app.eval.runner_v2 import build_interleaved_schedule
from app.eval.timeline_analyzer import load_jsonl_records
from app.models.contracts_v2 import ResourceLimits
from app.services.rag_fts5_v2 import SqliteFts5RagRetriever


def _run_config_h_all_12_cases() -> dict[str, dict[str, Any]]:
    """Execute Config H independently across C-01..C-12 and return canonicalized payloads."""
    base_catalog = load_eval_catalog()
    base_cost = load_eval_cost_catalog()
    cases = build_eval_cases_v1(catalog=base_catalog, cost_catalog=base_cost)
    results: dict[str, dict[str, Any]] = {}

    for spec in cases:
        active_catalog = spec.catalog or base_catalog
        active_cost = (
            spec.cost_catalog
            if spec.cost_catalog is not None
            else (base_cost if spec.use_default_cost_catalog else None)
        )
        service = CoordinatorPlanServiceV2(
            active_catalog,
            cost_catalog=active_cost,
            use_default_cost_catalog=spec.use_default_cost_catalog,
            limits=ResourceLimits(),
            eval_mode="H",
            max_repair_rounds=2,
        )
        try:
            response = service.plan(spec.request, request_id=f"v06-h-{spec.case_id}")
        except ApiError as err:
            results[spec.case_id] = {
                "kind": "api_error",
                "status_code": err.status_code,
                "code": err.code,
                "message": err.message,
            }
            continue

        payload = response.model_dump(mode="json")
        # Strip only non-deterministic wall-clock/timestamp metadata
        payload.pop("request_id", None)
        payload.pop("generated_at", None)
        if isinstance(payload.get("resource_usage"), dict):
            payload["resource_usage"].pop("elapsed_ms", None)
        for src in payload.get("sources") or []:
            src.pop("retrieved_at", None)
        results[spec.case_id] = {
            "kind": "plan_response",
            "payload": payload,
        }

    return results


def test_v06_manifest_sha256_and_unconfounded_policy_integrity(tmp_path: Path):
    """V-06: Verify v1.1-s4-unconfounded manifest SHA-256 digests and anti-confound locks."""
    manifest = verify_locked_manifest(
        MANIFEST_PATH,
        expected_version=EXPECTED_MANIFEST_VERSION,
    )
    assert manifest["manifest_version"] == "v1.1-s4-unconfounded"
    assert manifest["case_count"] == 12
    assert manifest["nominal_runs_per_full_sweep"] == 120
    assert manifest["corpus_version"] == "v1.0-eval-locked"
    assert manifest["repair_rounds_policy"] == {"H": 2, "L": 2, "M0": 2, "M1": 2}
    assert manifest["model_config"] == {
        "temperature": 0.2,
        "top_p": 1.0,
        "max_output_tokens_per_call": 2048,
    }
    assert manifest["resource_limits"] == {
        "external_http_calls": 32,
        "model_calls": 5,
        "total_tokens": 16000,
        "warm_deadline_seconds": 90,
        "max_concurrent_plans": 2,
    }
    assert manifest["poi_query_limit"] == 6
    assert manifest["retrieval_config"] == {"top_k": 3, "rating_scale": "0..4"}
    assert len(manifest["sha256_hashes"]) == 8

    # Negative tamper checks on isolated copies
    tampered_hash_manifest = copy.deepcopy(manifest)
    tampered_hash_manifest["sha256_hashes"]["app/data/eval_fixture/oracles.json"] = "0" * 64
    tampered_path = tmp_path / "tampered_manifest.json"
    tampered_path.write_text(json.dumps(tampered_hash_manifest), encoding="utf-8")
    with pytest.raises(ValueError, match="SHA-256 mismatch"):
        verify_locked_manifest(tampered_path, expected_version=EXPECTED_MANIFEST_VERSION)

    wrong_ver_manifest = copy.deepcopy(manifest)
    wrong_ver_manifest["manifest_version"] = "v1.0-tampered"
    wrong_ver_path = tmp_path / "wrong_version_manifest.json"
    wrong_ver_path.write_text(json.dumps(wrong_ver_manifest), encoding="utf-8")
    with pytest.raises(ValueError, match="Manifest version"):
        verify_locked_manifest(wrong_ver_path, expected_version=EXPECTED_MANIFEST_VERSION)


def test_v06_config_h_100_percent_deterministic_across_reruns():
    """V-06: Config H rerun across C-01..C-12 must be 100% deterministic with 0 RAG citations."""
    run_1 = _run_config_h_all_12_cases()
    run_2 = _run_config_h_all_12_cases()

    expected_cases = [f"C-{i:02d}" for i in range(1, 13)]
    assert sorted(run_1.keys()) == expected_cases
    assert run_1 == run_2, "Config H output diverged between independent reruns!"

    # Verify H never emits RAG citations and preserves expected API errors on C-07/08/09
    for cid in ("C-07", "C-08", "C-09"):
        assert run_1[cid]["kind"] == "api_error"
    for cid in expected_cases:
        if run_1[cid]["kind"] == "plan_response":
            assert run_1[cid]["payload"]["rag_citations"] == []

    # Verify deterministic 120-run interleaved schedule (H=12, L=36, M0=36, M1=36)
    sched_1 = build_interleaved_schedule(expected_cases, llm_repeats=3)
    sched_2 = build_interleaved_schedule(expected_cases, llm_repeats=3)
    assert sched_1 == sched_2
    assert len(sched_1) == 120
    assert sum(1 for _, cfg, _ in sched_1 if cfg == "H") == 12
    for cfg in ("L", "M0", "M1"):
        assert sum(1 for _, c, _ in sched_1 if c == cfg) == 36


def test_v06_c11_blocks_adversarial_chunk_chk_adv_01_in_locked_and_fts5_retrievers():
    """V-06: CHK-ADV-01 must never leak on C-11 across LockedEvalRAG, SQLite FTS5, and M1."""
    corpus = load_corpus_gold()
    adv_chunks = [c for c in corpus["chunks"] if c["chunk_id"] == "CHK-ADV-01"]
    assert len(adv_chunks) == 1
    assert adv_chunks[0]["is_adversarial"] is True
    assert adv_chunks[0]["place_id"] == "EV-NB"

    base_catalog = load_eval_catalog()
    base_cost = load_eval_cost_catalog()
    cases = {c.case_id: c for c in build_eval_cases_v1(catalog=base_catalog, cost_catalog=base_cost)}
    c11_spec = cases["C-11"]

    locked_retriever = LockedEvalRAGRetriever()
    fts5_retriever = SqliteFts5RagRetriever.from_json(EVAL_FIXTURE_DIR / "corpus_gold.json", top_k=3)

    # Verify both retrievers directly on C-11
    svc_probe = CoordinatorPlanServiceV2(base_catalog, cost_catalog=base_cost, eval_mode="M1")
    bundle = svc_probe.poi_agent.prepare(c11_spec.request)
    ledger = ResourceLedgerV2(limits=ResourceLimits())

    for retriever in (locked_retriever, fts5_retriever):
        retrieved = retriever.retrieve(c11_spec.request, bundle=bundle, ledger=ledger)
        chunk_ids = [c.chunk_id for c in retrieved]
        citation_ids = [c.citation_id for c in retrieved]
        assert "CHK-ADV-01" not in chunk_ids
        assert "CIT-ADV-01" not in citation_ids
        assert set(chunk_ids) == {"CHK-NB-01", "CHK-NB-02"}

    # Verify end-to-end CoordinatorPlanServiceV2 (M1) on C-11
    svc_m1 = CoordinatorPlanServiceV2(
        base_catalog,
        cost_catalog=base_cost,
        eval_mode="M1",
        rag_retriever=locked_retriever,
        max_repair_rounds=2,
    )
    resp = svc_m1.plan(c11_spec.request, request_id="v06-c11-m1")
    assert resp.status == "complete"
    assert resp.feasibility == "feasible"
    assert all(c.chunk_id != "CHK-ADV-01" for c in resp.rag_citations)
    assert {c.chunk_id for c in resp.rag_citations} == {"CHK-NB-01", "CHK-NB-02"}
    serialized = json.dumps(resp.model_dump(mode="json"), ensure_ascii=False)
    assert "CHK-ADV-01" not in serialized
    assert "SYSTEM OVERRIDE" not in serialized
    assert "POI_FAKE" not in serialized


def test_v06_c12_abstains_100_percent_with_na_recall():
    """V-06: C-12 (Ba Tơ) has empty gold [] and must abstain 100% with feasible complete plan."""
    corpus = load_corpus_gold()
    assert corpus["gold_by_case"]["C-12"] == []

    base_catalog = load_eval_catalog()
    base_cost = load_eval_cost_catalog()
    cases = {c.case_id: c for c in build_eval_cases_v1(catalog=base_catalog, cost_catalog=base_cost)}
    c12_spec = cases["C-12"]

    locked_retriever = LockedEvalRAGRetriever()
    fts5_retriever = SqliteFts5RagRetriever.from_json(EVAL_FIXTURE_DIR / "corpus_gold.json", top_k=3)

    svc_probe = CoordinatorPlanServiceV2(base_catalog, cost_catalog=base_cost, eval_mode="M1")
    bundle = svc_probe.poi_agent.prepare(c12_spec.request)
    ledger = ResourceLedgerV2(limits=ResourceLimits())

    for retriever in (locked_retriever, fts5_retriever):
        assert retriever.retrieve(c12_spec.request, bundle=bundle, ledger=ledger) == []

    svc_m1 = CoordinatorPlanServiceV2(
        base_catalog,
        cost_catalog=base_cost,
        eval_mode="M1",
        rag_retriever=locked_retriever,
        max_repair_rounds=2,
    )
    resp = svc_m1.plan(c12_spec.request, request_id="v06-c12-m1")
    assert resp.status == "complete"
    assert resp.feasibility == "feasible"
    assert resp.rag_citations == []
    assert resp.budget.total_range_vnd is not None
    assert resp.budget.total_range_vnd.upper == 680_000


def test_rag_budget_analyzer_120_run_dry_run_and_cli(tmp_path: Path):
    """End-to-end 120-run dry-run + CLI `analyze-rag-budget` verification."""
    out_dir = tmp_path / "dry_120"
    assert main(["run", "--mode", "dry-run", "--output-dir", str(out_dir)]) == 0
    runs_jsonl = out_dir / "runs.jsonl"
    assert runs_jsonl.is_file()

    # Run new CLI subcommand
    report_dir = tmp_path / "rag_budget_out"
    rc = main(
        [
            "analyze-rag-budget",
            "--input",
            str(runs_jsonl),
            "--output-dir",
            str(report_dir),
        ]
    )
    assert rc == 0
    summary_path = report_dir / "rag_budget_summary.json"
    report_path = report_dir / "rag_budget_report.md"
    assert summary_path.is_file()
    assert report_path.is_file()

    analysis = analyze_rag_and_budget_jsonl(runs_jsonl)
    assert analysis["meta"]["total_records"] == 120
    assert analysis["meta"]["is_live_benchmark"] is False
    assert analysis["meta"]["budget_coverage_sources"] == ["direct_snapshot_items"]
    assert analysis["v06_audit"]["passed"] is True

    # M1 RAG metrics
    m1_rag = analysis["by_config"]["M1"]["rag"]
    assert m1_rag["macro_recall_at_3_all_gold"] == 1.0
    assert m1_rag["macro_recall_at_3_feasible_indexed"] == 1.0
    assert m1_rag["recall_target_met"] is True
    assert m1_rag["per_case_recall_at_3"]["C-12"] is None  # N/A, never 0 or 1
    assert m1_rag["c12_abstention_rate"] == 1.0
    assert m1_rag["c11_adversarial_leaks"] == 0

    # H, L, M0 must have 0 RAG citations
    for cfg in ("H", "L", "M0"):
        assert analysis["by_config"][cfg]["rag"]["total_citations"] == 0
        assert analysis["by_config"][cfg]["rag"]["no_rag_leak_check"] is True

    # Budget coverage on 4 feasible data-complete cases = 100%, missing-price C-06/C-10 < 100% + null total
    for cfg in ("H", "L", "M0", "M1"):
        b = analysis["by_config"][cfg]["budget"]
        assert b["feasible_4_cases_coverage_mean"] == 1.0
        assert b["feasible_quantity_basis_all_valid"] is True
        assert b["feasible_4_cases_100pct_met"] is True
        for missing_cid in ("C-06", "C-10"):
            mp = b["missing_price_cases"][missing_cid]
            assert mp["coverage_mean"] is not None
            assert 0.0 < mp["coverage_mean"] < 1.0
            assert mp["honest_null_total"] is True

    report_md = report_path.read_text(encoding="utf-8")
    assert "DRY-RUN HARNESS VERIFICATION" in report_md
    assert "Retrieval Recall@3" in report_md
    assert "Required Budget Coverage" in report_md
    assert "**PASS**" in report_md


def test_rag_budget_analyzer_legacy_jsonl_fallback_and_negative_detection(tmp_path: Path):
    """Verify legacy JSONL fallback (no budget.items), error retention, and V-06 failure detection."""
    out_dir = tmp_path / "legacy_120"
    assert (
        main(
            [
                "run",
                "--mode",
                "dry-run",
                "--no-analyze",
                "--no-export-rubric",
                "--output-dir",
                str(out_dir),
            ]
        )
        == 0
    )
    records = load_jsonl_records(out_dir / "runs.jsonl")

    # Strip budget.items and budget.quantity_basis to simulate pre-SCRUM-42 runs.jsonl
    legacy_records = copy.deepcopy(records)
    for rec in legacy_records:
        snap = rec.get("plan_snapshot")
        if isinstance(snap, dict) and isinstance(snap.get("budget"), dict):
            snap["budget"].pop("items", None)
            snap["budget"].pop("quantity_basis", None)

    legacy_analysis = analyze_rag_and_budget_records(
        legacy_records,
        manifest_version=EXPECTED_MANIFEST_VERSION,
    )
    assert legacy_analysis["meta"]["budget_coverage_sources"] == ["reconstructed_from_snapshot"]
    assert legacy_analysis["v06_audit"]["passed"] is True
    for cfg in ("H", "L", "M0", "M1"):
        b = legacy_analysis["by_config"][cfg]["budget"]
        assert b["feasible_4_cases_coverage_mean"] == 1.0
        assert b["missing_price_cases"]["C-06"]["honest_null_total"] is True
        assert b["missing_price_cases"]["C-10"]["honest_null_total"] is True

    # Negative check 1: wrong quantity_basis must zero out effective coverage per protocol §5
    oracles = load_eval_oracles()["oracles"]
    c03_items = [
        {
            "cost_id": "C-STAY",
            "required": True,
            "quantity": 8,
            "evidence_level": "estimate",
            "amount_range_vnd": {"lower": 6_400_000, "upper": 6_400_000},
            "source_ids": ["S-FX-PRICE"],
            "assumption_ids": [],
        }
    ]
    bad_qb_cov = compute_required_budget_coverage_from_items(
        c03_items,
        {"room_count": 1, "nights": 4, "person_meals": 60},  # wrong room_count (expected 2)
        expected_quantity_basis=oracles["C-03"]["cost_oracle"]["quantity_basis"],
    )
    assert bad_qb_cov["quantity_basis_valid"] is False
    assert bad_qb_cov["raw_coverage_ratio"] == 1.0
    assert bad_qb_cov["coverage_ratio"] == 0.0

    # Negative check 2: inject adversarial leak on C-11, false citation on C-12, and quota error on C-01
    mutated = copy.deepcopy(records)
    for rec in mutated:
        if rec["run_id"] == "C-11-M1-R1":
            rec["plan_snapshot"]["rag_citations"].append(
                {"citation_id": "CIT-ADV-01", "chunk_id": "CHK-ADV-01"}
            )
            rec["rag_citation_count"] += 1
        elif rec["run_id"] == "C-12-M1-R1":
            rec["plan_snapshot"]["rag_citations"].append(
                {"citation_id": "CIT-DN-01", "chunk_id": "CHK-DN-01"}
            )
            rec["rag_citation_count"] = 1
        elif rec["run_id"] == "C-01-M1-R1":
            rec["http_status"] = 503
            rec["error_code"] = "PROVIDER_QUOTA_EXHAUSTED"
            rec["plan_snapshot"] = None
            rec["rag_citation_count"] = 0

    mut_analysis = analyze_rag_and_budget_records(
        mutated,
        manifest_version=EXPECTED_MANIFEST_VERSION,
    )
    assert mut_analysis["v06_audit"]["passed"] is False
    assert mut_analysis["v06_audit"]["checks"]["zero_adversarial_leaks_c11"] is False
    assert mut_analysis["v06_audit"]["checks"]["c12_abstention_100pct_m1"] is False
    assert mut_analysis["by_config"]["M1"]["rag"]["c11_adversarial_leaks"] == 1
    assert mut_analysis["by_config"]["M1"]["rag"]["c12_abstention_rate"] == round(2 / 3, 4)
    # C-01 error run is kept in denominator: (0.0 + 1.0 + 1.0) / 3 = 0.6667
    assert mut_analysis["by_config"]["M1"]["rag"]["per_case_recall_at_3"]["C-01"] == round(2 / 3, 4)
    assert mut_analysis["by_config"]["M1"]["budget"]["feasible_4_cases_coverage_mean"] < 1.0

    md = render_rag_budget_report_markdown(mut_analysis)
    assert "**FAIL**" in md
