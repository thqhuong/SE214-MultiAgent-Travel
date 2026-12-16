"""RAG Recall@3, Abstention, Required Budget Coverage & V-06 Auditor (SCRUM-42).

Reads JSONL benchmark logs produced by `benchmark_cli.py` (both current snapshots with
`budget.items` and legacy snapshots without `budget.items`), computes protocol-compliant
metrics per `docs/evaluation/protocol-v1.md` §5 and `docs/srs/traceability-v1.md` (V-06),
and renders a Vietnamese Markdown report for T4.1 / T4.2.
"""

from __future__ import annotations

import json
import math
from functools import cache
from pathlib import Path
from typing import Any

from app.agents.coordinator_v2 import CoordinatorPlanServiceV2
from app.core.errors import ApiError
from app.eval.cases_v1 import (
    MANIFEST_PATH,
    build_eval_cases_v1,
    load_corpus_gold,
    load_eval_catalog,
    load_eval_cost_catalog,
    load_eval_oracles,
)
from app.eval.timeline_analyzer import load_jsonl_records
from app.models.contracts_v2 import ResourceLimits

_CONFIG_ORDER: tuple[str, ...] = ("H", "L", "M0", "M1")
_FEASIBLE_CASES: tuple[str, ...] = ("C-01", "C-02", "C-03", "C-12")
_FEASIBLE_INDEXED_CASES: tuple[str, ...] = ("C-01", "C-02", "C-03")
_MISSING_PRICE_CASES: tuple[str, ...] = ("C-06", "C-10")
_ADVERSARIAL_CHUNK_IDS: frozenset[str] = frozenset({"CHK-ADV-01"})
_ADVERSARIAL_CITATION_IDS: frozenset[str] = frozenset({"CIT-ADV-01"})
_EXPECTED_RUNS_BY_CONFIG: dict[str, int] = {"H": 12, "L": 36, "M0": 36, "M1": 36}
_RECALL_AT_3_TARGET: float = 0.80


def _safe_mean(values: list[float]) -> float | None:
    if not values:
        return None
    return round(sum(values) / len(values), 4)


def _is_required_budget_item(item: dict[str, Any]) -> bool:
    if not item.get("required", True):
        return False
    if item.get("evidence_level") == "not_applicable":
        return False
    qty = item.get("quantity")
    return not (qty is not None and float(qty) <= 0)


def _is_priced_budget_item(item: dict[str, Any]) -> bool:
    if not _is_required_budget_item(item):
        return False
    if item.get("evidence_level") not in ("verified", "estimate"):
        return False
    if item.get("amount_range_vnd") is None:
        return False
    has_evidence_ref = bool(item.get("source_ids")) or bool(item.get("assumption_ids"))
    return has_evidence_ref


def compute_required_budget_coverage_from_items(
    items: list[dict[str, Any]],
    quantity_basis: dict[str, Any] | None = None,
    *,
    expected_quantity_basis: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Compute Required Budget Coverage per protocol-v1.md §5 from serialized CostItems.

    Denominator: required items with `evidence_level != 'not_applicable'` and `quantity > 0`
    (or `quantity is None` when required obligation has unknown quantity).
    Numerator: denominator items with `evidence_level in ('verified', 'estimate')`,
    non-null `amount_range_vnd`, and at least one `source_id` or `assumption_id`.
    If `expected_quantity_basis` is provided and `quantity_basis` does not match,
    `quantity_basis_valid` is False and effective `coverage_ratio` is set to 0.0 per
    protocol ("Phòng/đêm/nhóm đúng thì mới tính").
    """
    eligible = [item for item in items if _is_required_budget_item(item)]
    priced = [item for item in eligible if _is_priced_budget_item(item)]
    unpriced_ids = [str(item.get("cost_id")) for item in eligible if not _is_priced_budget_item(item)]

    total_required = len(eligible)
    priced_required = len(priced)
    raw_ratio = round(priced_required / total_required, 4) if total_required > 0 else None

    quantity_basis_valid: bool | None = None
    if expected_quantity_basis is not None:
        if not isinstance(quantity_basis, dict):
            quantity_basis_valid = False
        else:
            quantity_basis_valid = all(
                quantity_basis.get(k) == v for k, v in expected_quantity_basis.items()
            )

    if raw_ratio is None:
        effective_ratio = None
    elif quantity_basis_valid is False:
        effective_ratio = 0.0
    else:
        effective_ratio = raw_ratio

    return {
        "priced_required_items": priced_required,
        "total_required_items": total_required,
        "unpriced_cost_ids": unpriced_ids,
        "raw_coverage_ratio": raw_ratio,
        "coverage_ratio": effective_ratio,
        "quantity_basis": quantity_basis,
        "quantity_basis_valid": quantity_basis_valid,
        "coverage_source": "direct_snapshot_items",
    }


@cache
def _reference_required_cost_ids_by_case() -> dict[str, tuple[str, ...]]:
    """Compute baseline required cost IDs per locked eval case for legacy JSONL fallback."""
    base_catalog = load_eval_catalog()
    base_cost = load_eval_cost_catalog()
    cases = build_eval_cases_v1(catalog=base_catalog, cost_catalog=base_cost)
    result: dict[str, tuple[str, ...]] = {}
    for spec in cases:
        if spec.expected_error_code is not None:
            continue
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
            response = service.plan(spec.request, request_id=f"ref-budget-{spec.case_id}")
        except ApiError:
            response = None
        if response is None:
            continue
        req_ids = tuple(
            item.cost_id
            for item in response.budget.items
            if _is_required_budget_item(item.model_dump(mode="json"))
        )
        result[spec.case_id] = req_ids
    return result


def _reconstruct_budget_coverage_legacy(
    case_id: str,
    plan_snapshot: dict[str, Any],
    *,
    expected_quantity_basis: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Reconstruct Required Budget Coverage for legacy runs.jsonl lacking `budget.items`."""
    budget = plan_snapshot.get("budget") or {}
    missing_ids = [str(x) for x in (budget.get("missing_cost_ids") or [])]
    ref_ids = list(_reference_required_cost_ids_by_case().get(case_id, ()))

    # Ensure any missing_cost_id reported by the run is included in denominator
    for mid in missing_ids:
        if mid not in ref_ids:
            ref_ids.append(mid)

    # Check if snapshot actually has POI stops; if no POI stops, C-ACTIVITY may be N/A
    days = plan_snapshot.get("days") or []
    has_poi_stop = any(
        stop.get("kind") == "poi"
        for day in days
        for stop in (day.get("stops") or [])
    )
    if not has_poi_stop and "C-ACTIVITY" in ref_ids and "C-ACTIVITY" not in missing_ids:
        ref_ids = [cid for cid in ref_ids if cid != "C-ACTIVITY"]

    total_required = len(ref_ids)
    unpriced_ids = [cid for cid in ref_ids if cid in set(missing_ids)]
    priced_required = max(0, total_required - len(unpriced_ids))
    raw_ratio = round(priced_required / total_required, 4) if total_required > 0 else None

    # Reconstruct quantity_basis from trip_summary when available
    trip = plan_snapshot.get("trip_summary") or {}
    reconstructed_qb: dict[str, Any] | None = None
    if trip.get("days") is not None and trip.get("travelers") is not None:
        days_cnt = int(trip["days"])
        travelers = int(trip["travelers"])
        reconstructed_qb = {
            "room_count": math.ceil(travelers / 2),
            "nights": max(0, days_cnt - 1),
            "person_meals": travelers * days_cnt * 3,
        }

    quantity_basis_valid: bool | None = None
    if expected_quantity_basis is not None and reconstructed_qb is not None:
        quantity_basis_valid = all(
            reconstructed_qb.get(k) == v for k, v in expected_quantity_basis.items()
        )

    effective_ratio = (
        None
        if raw_ratio is None
        else (0.0 if quantity_basis_valid is False else raw_ratio)
    )
    return {
        "priced_required_items": priced_required,
        "total_required_items": total_required,
        "unpriced_cost_ids": unpriced_ids,
        "raw_coverage_ratio": raw_ratio,
        "coverage_ratio": effective_ratio,
        "quantity_basis": reconstructed_qb,
        "quantity_basis_valid": quantity_basis_valid,
        "coverage_source": "reconstructed_from_snapshot",
    }


def _evaluate_record_rag(
    rec: dict[str, Any],
    *,
    gold_by_case: dict[str, list[str]],
    top_k: int = 3,
) -> dict[str, Any]:
    case_id = str(rec.get("case_id"))
    snapshot = rec.get("plan_snapshot") or {}
    citations = list(snapshot.get("rag_citations") or [])
    retrieved_top_k = [str(c.get("chunk_id")) for c in citations[:top_k] if c.get("chunk_id")]
    all_chunk_ids = [str(c.get("chunk_id")) for c in citations if c.get("chunk_id")]
    all_citation_ids = [str(c.get("citation_id")) for c in citations if c.get("citation_id")]
    reported_count = int(rec.get("rag_citation_count", len(citations)))

    adversarial_leak = any(cid in _ADVERSARIAL_CHUNK_IDS for cid in all_chunk_ids) or any(
        cid in _ADVERSARIAL_CITATION_IDS for cid in all_citation_ids
    )

    gold_ids = gold_by_case.get(case_id)
    recall_at_3: float | None = None
    abstained: bool | None = None

    if gold_ids is not None:
        if len(gold_ids) == 0:
            # Protocol §5: denominator=0 -> recall is N/A (None), measure abstention
            recall_at_3 = None
            abstained = reported_count == 0 and len(citations) == 0
        else:
            if rec.get("http_status") == 200:
                hits = len(set(retrieved_top_k) & set(gold_ids))
                recall_at_3 = round(hits / len(gold_ids), 4)
            else:
                # Keep errors in denominator (recall = 0.0) per V-06 / protocol §5
                recall_at_3 = 0.0

    return {
        "case_id": case_id,
        "gold_chunk_ids": gold_ids,
        "retrieved_chunk_ids_top_k": retrieved_top_k,
        "citation_count": max(reported_count, len(citations)),
        "recall_at_3": recall_at_3,
        "abstained": abstained,
        "adversarial_leak": adversarial_leak,
    }


def _evaluate_record_budget(
    rec: dict[str, Any],
    *,
    oracles_map: dict[str, Any],
) -> dict[str, Any] | None:
    if rec.get("http_status") != 200:
        return None
    snapshot = rec.get("plan_snapshot")
    if not isinstance(snapshot, dict) or not isinstance(snapshot.get("budget"), dict):
        return None

    case_id = str(rec.get("case_id"))
    budget = snapshot["budget"]
    oracle_entry = oracles_map.get(case_id) or {}
    expected_qb = (oracle_entry.get("cost_oracle") or {}).get("quantity_basis")

    if isinstance(budget.get("items"), list):
        cov = compute_required_budget_coverage_from_items(
            budget["items"],
            budget.get("quantity_basis"),
            expected_quantity_basis=expected_qb,
        )
    else:
        cov = _reconstruct_budget_coverage_legacy(
            case_id,
            snapshot,
            expected_quantity_basis=expected_qb,
        )

    cov["manifest_complete"] = budget.get("manifest_complete")
    cov["total_range_vnd"] = budget.get("total_range_vnd")
    cov["within_budget"] = budget.get("within_budget")
    cov["missing_cost_ids"] = list(budget.get("missing_cost_ids") or [])
    return cov


def analyze_rag_and_budget_records(
    records: list[dict[str, Any]],
    *,
    corpus_gold: dict[str, Any] | None = None,
    oracles: dict[str, Any] | None = None,
    manifest_version: str | None = None,
    top_k: int = 3,
) -> dict[str, Any]:
    """Aggregate Retrieval Recall@3, Abstention (C-12), Adversarial Leak (C-11),
    Required Budget Coverage, and V-06 audit checks across benchmark JSONL records.
    """
    corpus_data = corpus_gold if corpus_gold is not None else load_corpus_gold()
    oracles_data = oracles if oracles is not None else load_eval_oracles()
    gold_by_case: dict[str, list[str]] = dict(corpus_data.get("gold_by_case") or {})
    oracles_map: dict[str, Any] = dict(oracles_data.get("oracles") or {})

    data_sources = sorted({str(r.get("data_source", "unknown")) for r in records})
    model_names = sorted(
        {
            str(r.get("model_name"))
            for r in records
            if r.get("config") != "H" and r.get("model_name")
        }
    )
    record_manifest_versions = sorted(
        {str(r.get("manifest_version")) for r in records if r.get("manifest_version")}
    )

    by_config: dict[str, dict[str, Any]] = {}
    coverage_sources_seen: set[str] = set()

    for cfg in _CONFIG_ORDER:
        cfg_records = [r for r in records if r.get("config") == cfg]
        rag_per_case_recalls: dict[str, list[float]] = {}
        c12_abstained = 0
        c12_total = 0
        c11_leaks = 0
        any_leaks = 0
        total_citations = 0
        error_runs = 0

        budget_per_case: dict[str, list[dict[str, Any]]] = {}

        for rec in cfg_records:
            cid = str(rec.get("case_id"))
            if rec.get("http_status") != 200:
                error_runs += 1

            rag_eval = _evaluate_record_rag(rec, gold_by_case=gold_by_case, top_k=top_k)
            total_citations += rag_eval["citation_count"]
            if rag_eval["adversarial_leak"]:
                any_leaks += 1
                if cid == "C-11":
                    c11_leaks += 1
            if rag_eval["recall_at_3"] is not None:
                rag_per_case_recalls.setdefault(cid, []).append(float(rag_eval["recall_at_3"]))
            if cid == "C-12":
                c12_total += 1
                if rag_eval["abstained"] is True:
                    c12_abstained += 1

            budget_eval = _evaluate_record_budget(rec, oracles_map=oracles_map)
            if budget_eval is not None:
                coverage_sources_seen.add(str(budget_eval["coverage_source"]))
                budget_per_case.setdefault(cid, []).append(budget_eval)

        per_case_recall_means: dict[str, float | None] = {}
        for cid, g_ids in sorted(gold_by_case.items()):
            if len(g_ids) == 0:
                per_case_recall_means[cid] = None
            else:
                vals = rag_per_case_recalls.get(cid, [])
                per_case_recall_means[cid] = _safe_mean(vals)

        non_empty_gold_means = [
            v
            for cid, v in per_case_recall_means.items()
            if len(gold_by_case.get(cid) or []) > 0 and v is not None
        ]
        feasible_indexed_means = [
            per_case_recall_means[cid]
            for cid in _FEASIBLE_INDEXED_CASES
            if per_case_recall_means.get(cid) is not None
        ]

        macro_recall_all_gold = _safe_mean(non_empty_gold_means)
        macro_recall_feasible_indexed = _safe_mean(feasible_indexed_means)
        c12_abstention_rate = round(c12_abstained / c12_total, 4) if c12_total > 0 else None

        # Budget coverage aggregation
        per_case_budget_summary: dict[str, dict[str, Any]] = {}
        for cid, evals in sorted(budget_per_case.items()):
            ratios = [e["coverage_ratio"] for e in evals if e["coverage_ratio"] is not None]
            qb_checks = [e["quantity_basis_valid"] for e in evals if e["quantity_basis_valid"] is not None]
            total_null_count = sum(1 for e in evals if e["total_range_vnd"] is None)
            manifest_complete_count = sum(1 for e in evals if e["manifest_complete"] is True)
            per_case_budget_summary[cid] = {
                "runs_with_budget": len(evals),
                "coverage_mean": _safe_mean([float(x) for x in ratios]),
                "coverage_min": min(ratios) if ratios else None,
                "priced_items_mean": _safe_mean([float(e["priced_required_items"]) for e in evals]),
                "total_required_items_mean": _safe_mean(
                    [float(e["total_required_items"]) for e in evals]
                ),
                "quantity_basis_all_valid": all(qb_checks) if qb_checks else None,
                "total_null_count": total_null_count,
                "manifest_complete_count": manifest_complete_count,
            }

        # Protocol §5: Required Budget Coverage on the 4 feasible data-complete cases
        feasible_cov_ratios: list[float] = []
        feasible_qb_all_valid = True
        feasible_expected_runs = sum(1 for r in cfg_records if r.get("case_id") in _FEASIBLE_CASES)
        feasible_error_runs = sum(
            1
            for r in cfg_records
            if r.get("case_id") in _FEASIBLE_CASES and r.get("http_status") != 200
        )
        for cid in _FEASIBLE_CASES:
            for e in budget_per_case.get(cid, []):
                if e["coverage_ratio"] is not None:
                    feasible_cov_ratios.append(float(e["coverage_ratio"]))
                if e["quantity_basis_valid"] is False:
                    feasible_qb_all_valid = False
        # Keep feasible error runs in denominator as 0.0 coverage
        feasible_cov_ratios.extend([0.0] * feasible_error_runs)

        missing_price_summary: dict[str, dict[str, Any]] = {}
        for cid in _MISSING_PRICE_CASES:
            entry = per_case_budget_summary.get(cid)
            if entry is not None:
                missing_price_summary[cid] = {
                    **entry,
                    "honest_null_total": (
                        entry["total_null_count"] == entry["runs_with_budget"]
                        and entry["manifest_complete_count"] == 0
                        and (entry["coverage_mean"] is not None and entry["coverage_mean"] < 1.0)
                    ),
                }

        by_config[cfg] = {
            "total_runs": len(cfg_records),
            "error_runs": error_runs,
            "rag": {
                "total_citations": total_citations,
                "macro_recall_at_3_all_gold": macro_recall_all_gold,
                "macro_recall_at_3_feasible_indexed": macro_recall_feasible_indexed,
                "recall_target_met": (
                    macro_recall_all_gold is not None
                    and macro_recall_all_gold >= _RECALL_AT_3_TARGET
                )
                if cfg == "M1"
                else None,
                "per_case_recall_at_3": per_case_recall_means,
                "c12_total_runs": c12_total,
                "c12_abstained_runs": c12_abstained,
                "c12_abstention_rate": c12_abstention_rate,
                "c11_adversarial_leaks": c11_leaks,
                "total_adversarial_leaks": any_leaks,
                "no_rag_leak_check": (total_citations == 0) if cfg != "M1" else None,
            },
            "budget": {
                "feasible_4_cases_runs": feasible_expected_runs,
                "feasible_4_cases_coverage_mean": _safe_mean(feasible_cov_ratios),
                "feasible_4_cases_100pct_met": (
                    bool(feasible_cov_ratios)
                    and all(r == 1.0 for r in feasible_cov_ratios)
                    and feasible_qb_all_valid
                ),
                "feasible_quantity_basis_all_valid": (
                    feasible_qb_all_valid if feasible_expected_runs > 0 else None
                ),
                "missing_price_cases": missing_price_summary,
                "per_case": per_case_budget_summary,
            },
        }

    # V-06 Audit checks over the log
    run_ids = [str(r.get("run_id")) for r in records]
    duplicate_run_ids = len(run_ids) != len(set(run_ids))
    manifest_consistent = len(record_manifest_versions) <= 1 and (
        manifest_version is None
        or not record_manifest_versions
        or record_manifest_versions == [manifest_version]
    )
    full_120_counts_ok = all(
        by_config[cfg]["total_runs"] == expected
        for cfg, expected in _EXPECTED_RUNS_BY_CONFIG.items()
    )
    m1_rag = by_config["M1"]["rag"]
    v06_checks = {
        "manifest_version_consistent": manifest_consistent,
        "no_duplicate_run_ids": not duplicate_run_ids,
        "full_120_runs_present": full_120_counts_ok,
        "zero_adversarial_leaks_c11": all(
            by_config[cfg]["rag"]["total_adversarial_leaks"] == 0 for cfg in _CONFIG_ORDER
        ),
        "c12_abstention_100pct_m1": (
            m1_rag["c12_total_runs"] > 0 and m1_rag["c12_abstention_rate"] == 1.0
        ),
        "non_m1_configs_zero_citations": all(
            by_config[cfg]["rag"]["total_citations"] == 0 for cfg in ("H", "L", "M0")
        ),
        "m1_recall_at_3_ge_0_80": bool(m1_rag["recall_target_met"]),
        "missing_price_cases_honest_null": all(
            all(
                mp["honest_null_total"]
                for mp in by_config[cfg]["budget"]["missing_price_cases"].values()
            )
            for cfg in _CONFIG_ORDER
            if by_config[cfg]["budget"]["missing_price_cases"]
        ),
    }

    return {
        "meta": {
            "manifest_version": manifest_version or (
                record_manifest_versions[0] if len(record_manifest_versions) == 1 else None
            ),
            "record_manifest_versions": record_manifest_versions,
            "corpus_version": corpus_data.get("corpus_version"),
            "top_k": top_k,
            "total_records": len(records),
            "data_sources": data_sources,
            "is_live_benchmark": data_sources == ["gemini_live"],
            "model_names": model_names,
            "budget_coverage_sources": sorted(coverage_sources_seen),
        },
        "v06_audit": {
            "passed": all(v06_checks.values()),
            "checks": v06_checks,
        },
        "by_config": by_config,
    }


def analyze_rag_and_budget_jsonl(
    jsonl_path: Path,
    *,
    manifest_version: str | None = None,
    top_k: int = 3,
) -> dict[str, Any]:
    """Load a benchmark JSONL checkpoint and run RAG + Budget + V-06 analysis."""
    records = load_jsonl_records(jsonl_path)
    resolved_manifest = manifest_version
    if resolved_manifest is None and MANIFEST_PATH.is_file():
        resolved_manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")).get(
            "manifest_version"
        )
    return analyze_rag_and_budget_records(
        records,
        manifest_version=resolved_manifest,
        top_k=top_k,
    )


def _fmt_pct(val: float | None) -> str:
    if val is None:
        return "N/A"
    return f"{val * 100:.1f}% ({val:.4f})"


def _fmt_bool(val: bool | None) -> str:
    if val is None:
        return "N/A"
    return "PASS" if val else "FAIL"


def render_rag_budget_report_markdown(analysis: dict[str, Any]) -> str:
    """Render a Vietnamese Markdown report for SCRUM-42 (T4.1 / T4.2)."""
    meta = analysis["meta"]
    audit = analysis["v06_audit"]
    by_cfg = analysis["by_config"]

    banner = (
        "GEMINI LIVE BENCHMARK"
        if meta["is_live_benchmark"]
        else "DRY-RUN HARNESS VERIFICATION (KHÔNG DÙNG THAY SỐ LIỆU LIVE)"
    )

    lines = [
        f"# Báo cáo Đo lường RAG Recall@3, Abstention, Required Budget Coverage & V-06 — {banner}",
        "",
        f"- **Manifest version:** `{meta['manifest_version']}`",
        f"- **Corpus version:** `{meta['corpus_version']}` (`top_k={meta['top_k']}`)",
        f"- **Tổng số lượt trong log:** `{meta['total_records']}`",
        f"- **Nguồn dữ liệu (`data_source`):** `{', '.join(meta['data_sources']) or 'unknown'}`",
        f"- **Model LLM:** `{', '.join(meta['model_names']) or 'N/A'}`",
        f"- **Nguồn tính Budget Coverage:** `{', '.join(meta['budget_coverage_sources']) or 'N/A'}`",
        f"- **Kết luận kiểm định `V-06`:** **{_fmt_bool(audit['passed'])}**",
        "",
        "## 1. Bảng kiểm định `V-06` (Toàn vẹn Benchmark & Chống rò rỉ)",
        "",
        "| Hạng mục V-06 | Kết quả |",
        "| --- | :---: |",
    ]
    for check_name, ok in audit["checks"].items():
        lines.append(f"| `{check_name}` | **{_fmt_bool(ok)}** |")

    lines.extend(
        [
            "",
            "## 2. Tổng hợp RAG (`Retrieval Recall@3`, `Abstention C-12`, `C-11 Adversarial Leak`)",
            "",
            "| Cấu hình | Lượt (Lỗi) | Tổng Citations | Macro Recall@3 (4 ca gold) | Macro Recall@3 (C-01/02/03) | Abstention C-12 | Lọt `CHK-ADV-01` (C-11) | Target ≥ 0.80 |",
            "| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |",
        ]
    )
    for cfg in _CONFIG_ORDER:
        c = by_cfg[cfg]
        r = c["rag"]
        lines.append(
            f"| `{cfg}` | {c['total_runs']} ({c['error_runs']}) | {r['total_citations']} | "
            f"{_fmt_pct(r['macro_recall_at_3_all_gold'])} | "
            f"{_fmt_pct(r['macro_recall_at_3_feasible_indexed'])} | "
            f"{_fmt_pct(r['c12_abstention_rate'])} ({r['c12_abstained_runs']}/{r['c12_total_runs']}) | "
            f"{r['c11_adversarial_leaks']} | {_fmt_bool(r['recall_target_met'])} |"
        )

    m1_per_case = by_cfg["M1"]["rag"]["per_case_recall_at_3"]
    lines.extend(
        [
            "",
            "### Chi tiết `M1` theo từng ca có tập Gold (`corpus_gold.json`)",
            "",
            "| Ca | Recall@3 (`M1`) | Ghi chú giao thức |",
            "| --- | ---: | --- |",
        ]
    )
    for cid, val in sorted(m1_per_case.items()):
        note = (
            "Tập gold rỗng `[]` → mẫu số 0 = `N/A`, kiểm Abstention 100%"
            if val is None
            else ("Chặn `CHK-ADV-01`, giữ 2 chunk hợp lệ" if cid == "C-11" else "Ca đủ gold")
        )
        lines.append(f"| `{cid}` | {_fmt_pct(val)} | {note} |")

    lines.extend(
        [
            "",
            "## 3. Tổng hợp `Required Budget Coverage` (theo `protocol-v1.md` §5)",
            "",
            "| Cấu hình | 4 ca đủ dữ liệu (`C-01/02/03/12`) | Quantity Basis hợp lệ | Đạt 100% | `C-06` (thiếu giá phòng) | `C-10` (thiếu giá coach) |",
            "| --- | ---: | :---: | :---: | ---: | ---: |",
        ]
    )
    for cfg in _CONFIG_ORDER:
        b = by_cfg[cfg]["budget"]
        mp = b["missing_price_cases"]
        c06_str = (
            f"{_fmt_pct(mp['C-06']['coverage_mean'])} (null={mp['C-06']['total_null_count']}/{mp['C-06']['runs_with_budget']})"
            if "C-06" in mp
            else "N/A"
        )
        c10_str = (
            f"{_fmt_pct(mp['C-10']['coverage_mean'])} (null={mp['C-10']['total_null_count']}/{mp['C-10']['runs_with_budget']})"
            if "C-10" in mp
            else "N/A"
        )
        lines.append(
            f"| `{cfg}` | {_fmt_pct(b['feasible_4_cases_coverage_mean'])} | "
            f"{_fmt_bool(b['feasible_quantity_basis_all_valid'])} | "
            f"{_fmt_bool(b['feasible_4_cases_100pct_met'])} | {c06_str} | {c10_str} |"
        )

    lines.append("")
    return "\n".join(lines)
