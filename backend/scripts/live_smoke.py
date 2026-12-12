"""Live smoke for a deployed backend: cold/warm start and one plan per region (V-01–V-03).

Usage (from `backend/`):

    .\\.venv\\Scripts\\python.exe scripts\\live_smoke.py --base-url https://<service>.onrender.com

Run it after the service has been idle for at least 15 minutes, so the first request
measures a Render Free cold start. The script needs no API key: provider keys live in the
host's environment. It sends 1 + 2 x len(regions) plan requests (cold pass + warm pass),
which stays far below the ORS Standard and Gemini Free daily quotas.

Output: a JSON report (`--out`) and a Markdown table on stdout, ready to paste into the
SCRUM-34 evidence. Exit code 1 when any check fails.
"""

from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path

import httpx

WARM_DEADLINE_SECONDS = 90
MAX_EXTERNAL_HTTP = 32
MAX_MODEL_CALLS = 5
COLD_WAIT_SECONDS = 180  # Render Free wake-up is usually 30–60 s; allow slack.


def _request(
    origin: dict,
    destination: dict,
    *,
    trip_type: str,
    days: int,
    intercity: str,
    local: str,
    interests: list[str],
    budget_vnd: int,
) -> dict:
    return {
        "origin": origin,
        "destination": destination,
        "trip_type": trip_type,
        "days": days,
        "travelers": 2,
        "budget_vnd": budget_vnd,
        "interests": interests,
        "transport": {
            "intercity": {"preference": intercity, "label": None},
            "local": {"preference": local, "label": None},
        },
        "constraints": {
            "day_start": "08:00",
            "day_end": "18:00",
            "max_daily_travel_minutes": 360,
            "transfer_buffer_minutes": 15,
            "min_break_minutes_per_day": 60,
        },
        "cost_preferences": {"room_people": 2, "meals_per_person_per_day": 3},
        "price_assumptions": None,
        "start_date": None,
    }


# One trip per region, matching the live trips used in the SCRUM-34 persona rounds.
REGIONS: dict[str, dict] = {
    "bac": _request(
        {"query": "Hà Nội", "province": "Hà Nội"},
        {"query": "Ninh Bình", "province": "Ninh Bình"},
        trip_type="round_trip",
        days=2,
        intercity="car",
        local="motorbike",
        interests=["nature", "culture"],
        budget_vnd=5_000_000,
    ),
    "trung": _request(
        {"query": "Đà Nẵng", "province": None},
        {"query": "Hội An", "province": None},
        trip_type="round_trip",
        days=1,
        intercity="motorbike",
        local="walk",
        interests=["culture", "food"],
        budget_vnd=2_000_000,
    ),
    "nam": _request(
        {"query": "Hồ Chí Minh", "province": None},
        {"query": "Cần Thơ", "province": None},
        trip_type="round_trip",
        days=2,
        intercity="coach",
        local="motorbike",
        interests=["food", "culture"],
        budget_vnd=4_000_000,
    ),
}


@dataclass
class PlanResult:
    region: str
    phase: str  # "cold" or "warm"
    http_status: int | None
    client_seconds: float
    data_mode: str | None = None
    status: str | None = None
    feasibility: str | None = None
    error_code: str | None = None
    resource_usage: dict = field(default_factory=dict)
    warning_codes: list[str] = field(default_factory=list)
    source_modes: list[str] = field(default_factory=list)
    problems: list[str] = field(default_factory=list)


def wait_until_healthy(client: httpx.Client, base: str) -> tuple[float, int]:
    """Seconds until the first /healthz 200, counting from the first attempt; and tries."""
    start = time.perf_counter()
    tries = 0
    while time.perf_counter() - start < COLD_WAIT_SECONDS:
        tries += 1
        try:
            if client.get(f"{base}/healthz", timeout=60).status_code == 200:
                return time.perf_counter() - start, tries
        except httpx.HTTPError:
            pass
        time.sleep(2)
    raise SystemExit(f"/healthz not 200 after {COLD_WAIT_SECONDS}s: service did not wake up")


def warm_healthz(client: httpx.Client, base: str, samples: int = 5) -> list[float]:
    times = []
    for _ in range(samples):
        start = time.perf_counter()
        client.get(f"{base}/healthz", timeout=30).raise_for_status()
        times.append(time.perf_counter() - start)
    return times


def check_capabilities(client: httpx.Client, base: str) -> tuple[dict, list[str]]:
    body = client.get(f"{base}/api/v2/capabilities", timeout=30).json()
    problems = []
    if body.get("data_mode") != "live":
        problems.append(f"data_mode={body.get('data_mode')!r}, expected 'live'")
    providers = {p.get("name"): p.get("status") for p in body.get("providers", [])}
    for name in ("openrouteservice", "gemini"):
        if providers.get(name) != "configured":
            problems.append(f"provider {name} is {providers.get(name)!r}, expected 'configured'")
    return body, problems


def run_plan(client: httpx.Client, base: str, region: str, phase: str) -> PlanResult:
    start = time.perf_counter()
    try:
        reply = client.post(f"{base}/api/v2/plans", json=REGIONS[region], timeout=150)
    except httpx.HTTPError as exc:
        seconds = time.perf_counter() - start
        return PlanResult(region, phase, None, seconds, problems=[f"transport error: {exc!r}"])
    seconds = time.perf_counter() - start
    result = PlanResult(region, phase, reply.status_code, round(seconds, 2))
    try:
        body = reply.json()
    except ValueError:
        result.problems.append("response is not JSON")
        return result
    if reply.status_code != 200:
        result.error_code = (body.get("error") or {}).get("code")
        result.problems.append(f"HTTP {reply.status_code} {result.error_code}")
        return result
    usage = body.get("resource_usage") or {}
    result.data_mode = body.get("data_mode")
    result.status = body.get("status")
    result.feasibility = body.get("feasibility")
    result.resource_usage = usage
    result.warning_codes = [w.get("code") for w in body.get("warnings", [])]
    result.source_modes = sorted({s.get("provenance_mode") for s in body.get("sources", [])})
    if result.data_mode != "live":
        result.problems.append(f"data_mode={result.data_mode!r}")
    if usage.get("external_http_calls", 0) > MAX_EXTERNAL_HTTP:
        result.problems.append(f"external_http_calls {usage['external_http_calls']} > 32")
    if usage.get("model_calls", 0) > MAX_MODEL_CALLS:
        result.problems.append(f"model_calls {usage['model_calls']} > 5")
    if usage.get("model_calls", 0) == 0:
        result.problems.append("model_calls=0: Gemini was not used")
    if phase == "warm" and seconds > WARM_DEADLINE_SECONDS:
        result.problems.append(f"warm request took {seconds:.1f}s > 90s")
    return result


def markdown(report: dict) -> str:
    cold = report["cold_start"]
    lines = [
        f"Live smoke `{report['base_url']}` — {report['started_at']}",
        "",
        (
            f"- Cold start: `/healthz` 200 sau **{cold['healthz_seconds']:.1f}s** "
            f"({cold['healthz_tries']} lần thử)"
        ),
        f"- Warm `/healthz`: median **{report['warm_healthz_median_ms']:.0f} ms**",
        f"- Capabilities: {'OK' if not report['capability_problems'] else '; '.join(report['capability_problems'])}",
        "",
        "| Miền | Pha | HTTP | Thời gian (s) | status / feasibility | HTTP ra ngoài | Model calls | Tokens | Vấn đề |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for r in report["plans"]:
        usage = r["resource_usage"]
        lines.append(
            f"| {r['region']} | {r['phase']} | {r['http_status']} | {r['client_seconds']} | "
            f"{r['status']} / {r['feasibility']} | {usage.get('external_http_calls', '-')} | "
            f"{usage.get('model_calls', '-')} | {usage.get('total_tokens', '-')} | "
            f"{'; '.join(r['problems']) or 'OK'} |"
        )
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument(
        "--base-url", required=True, help="Deployed backend origin, no trailing slash"
    )
    parser.add_argument(
        "--regions", nargs="+", choices=sorted(REGIONS), default=["bac", "trung", "nam"]
    )
    parser.add_argument("--out", type=Path, default=Path("live_smoke_report.json"))
    args = parser.parse_args()
    base = args.base_url.rstrip("/")

    with httpx.Client(headers={"User-Agent": "se214-live-smoke"}) as client:
        report: dict = {
            "base_url": base,
            "started_at": datetime.now(UTC).isoformat(timespec="seconds"),
        }
        healthz_seconds, tries = wait_until_healthy(client, base)
        report["cold_start"] = {
            "healthz_seconds": round(healthz_seconds, 2),
            "healthz_tries": tries,
        }
        # First business request right after wake-up: reported separately, not as warm latency.
        plans = [run_plan(client, base, args.regions[0], "cold")]
        times = warm_healthz(client, base)
        report["warm_healthz_median_ms"] = statistics.median(times) * 1000
        report["capabilities"], report["capability_problems"] = check_capabilities(client, base)
        plans += [run_plan(client, base, region, "warm") for region in args.regions]
        report["plans"] = [asdict(p) for p in plans]

    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    table = markdown(report)
    md_path = args.out.with_suffix(".md")
    md_path.write_text(table + "\n", encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252
    print(table)
    print(f"\nJSON: {args.out.resolve()}\nMarkdown: {md_path.resolve()}")
    failed = report["capability_problems"] or any(
        p["problems"] for p in report["plans"] if p["phase"] == "warm"
    )
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
