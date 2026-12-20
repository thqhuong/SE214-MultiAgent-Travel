"""Integration tests for POST /api/v2/plans/stream SSE Multi-Agent streaming (SCRUM-64)."""

from __future__ import annotations

import json
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from fastapi.testclient import TestClient

from app.agents.coordinator_v2 import CoordinatorPlanServiceV2
from app.config import Settings
from app.core.admission_v2 import PlanAdmissionController
from app.core.catalog_v2 import FixtureCatalog
from app.core.errors import ProviderUnavailable
from app.main import create_app
from app.models.contracts_v2 import PlanRequestV2, PlanResponseV2

EXAMPLES = Path(__file__).resolve().parents[2] / "examples" / "v2"

VALID_STAGES = {"coordinator", "poi", "rag", "planning", "budget", "validator", "repair", "improve"}
VALID_AGENTS = {
    "CoordinatorAgent",
    "POIAgent",
    "RAGRetriever",
    "PlanningAgent",
    "BudgetAgent",
    "PlanValidator",
}
VALID_STATUSES = {"running", "done", "retry", "fallback"}


def _plan_body(**overrides) -> dict:
    body = json.loads((EXAMPLES / "plan_request.json").read_text(encoding="utf-8"))
    body.update(overrides)
    return body


def _parse_sse(raw_text: str) -> list[tuple[str, dict]]:
    events: list[tuple[str, dict]] = []
    for block in raw_text.strip().split("\n\n"):
        if not block.strip():
            continue
        event_name = ""
        data_lines: list[str] = []
        for line in block.splitlines():
            if line.startswith("event:"):
                event_name = line.split(":", 1)[1].strip()
            elif line.startswith("data:"):
                data_lines.append(line.split(":", 1)[1].strip())
        assert event_name, f"Missing event header in SSE block: {block!r}"
        assert data_lines, f"Missing data payload in SSE block: {block!r}"
        events.append((event_name, json.loads("\n".join(data_lines))))
    return events


def test_stream_emits_real_agent_events_and_valid_plan_result():
    app = create_app(settings=Settings(environment="test", data_mode="fixture"))
    client = TestClient(app)

    response = client.post("/api/v2/plans/stream", json=_plan_body())
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert response.headers["cache-control"] == "no-cache"
    assert response.headers["x-accel-buffering"] == "no"

    events = _parse_sse(response.text)
    agent_events = [payload for name, payload in events if name == "agent_event"]
    result_events = [payload for name, payload in events if name == "plan_result"]
    error_events = [payload for name, payload in events if name == "plan_error"]

    assert not error_events
    assert len(result_events) == 1
    assert len(agent_events) >= 5

    # Verify strict SSE event schema & sequential step IDs
    for idx, evt in enumerate(agent_events, start=1):
        assert evt["step_id"] == f"evt-{idx}"
        assert evt["stage"] in VALID_STAGES
        assert evt["from_agent"] in VALID_AGENTS
        assert evt["to_agent"] in VALID_AGENTS
        assert evt["status"] in VALID_STATUSES
        assert isinstance(evt["message"], str) and len(evt["message"]) > 0
        assert isinstance(evt["metrics"], dict)
        assert isinstance(evt["elapsed_ms"], int) and evt["elapsed_ms"] >= 0

    stages = [evt["stage"] for evt in agent_events]
    assert "poi" in stages
    assert "rag" in stages
    assert "planning" in stages
    assert "budget" in stages
    assert "validator" in stages
    assert stages.index("poi") < stages.index("planning") < stages.index("budget")
    assert stages.index("budget") < stages.index("validator")

    # Final event must be plan_result matching PlanResponseV2 contract
    assert events[-1][0] == "plan_result"
    parsed_plan = PlanResponseV2.model_validate(result_events[0])
    assert parsed_plan.request_id == response.headers["X-Request-ID"]
    assert parsed_plan.feasibility == "feasible"
    # Slot must be cleanly released after stream ends
    assert app.state.admission.active_count == 0


def test_stream_emits_validator_retry_and_repair_events_on_budget_violation():
    app = create_app(settings=Settings(environment="test", data_mode="fixture"))
    client = TestClient(app)

    # Low budget triggers BUDGET_EXCEEDED and repair round
    response = client.post("/api/v2/plans/stream", json=_plan_body(budget_vnd=1_000_000))
    assert response.status_code == 200

    events = _parse_sse(response.text)
    agent_events = [payload for name, payload in events if name == "agent_event"]

    validator_retries = [
        evt for evt in agent_events if evt["stage"] == "validator" and evt["status"] == "retry"
    ]
    repair_events = [evt for evt in agent_events if evt["stage"] == "repair"]

    assert validator_retries, "Expected validator retry event on budget violation"
    assert "BUDGET_EXCEEDED" in validator_retries[0]["metrics"].get("violations", [])
    assert repair_events, "Expected repair event when repair loop starts"
    assert repair_events[0]["status"] == "retry"
    assert repair_events[0]["from_agent"] == "PlanValidator"
    assert repair_events[0]["to_agent"] == "CoordinatorAgent"
    assert events[-1][0] == "plan_result"


def test_stream_respects_admission_control_429_immediately():
    admission = PlanAdmissionController(max_concurrent_plans=2, retry_after_seconds=5)
    app = create_app(
        settings=Settings(environment="test", data_mode="fixture"),
        admission_v2=admission,
    )
    client = TestClient(app)

    with admission.acquire_slot(), admission.acquire_slot():
        response = client.post("/api/v2/plans/stream", json=_plan_body())
        assert response.status_code == 429
        body = response.json()
        assert body["error"]["code"] == "REQUEST_LIMIT_REACHED"
        assert response.headers.get("Retry-After") == "5"

    assert admission.active_count == 0


def test_stream_emits_plan_error_for_api_error_without_stacktrace():
    class FailingApiBuilder:
        def plan(self, request, *, request_id: str, on_event=None):
            if on_event is not None:
                on_event(
                    {
                        "step_id": "evt-1",
                        "stage": "poi",
                        "from_agent": "CoordinatorAgent",
                        "to_agent": "POIAgent",
                        "status": "running",
                        "message": "Đang định vị địa danh...",
                        "metrics": {},
                        "elapsed_ms": 1,
                    }
                )
            raise ProviderUnavailable(retryable=True, retry_after=10)

    app = create_app(
        settings=Settings(environment="test", data_mode="fixture"),
        plan_builder_v2=FailingApiBuilder(),  # type: ignore[arg-type]
    )
    client = TestClient(app)

    response = client.post("/api/v2/plans/stream", json=_plan_body())
    assert response.status_code == 200
    events = _parse_sse(response.text)
    assert events[-1][0] == "plan_error"
    err = events[-1][1]
    assert err["status_code"] == 503
    assert err["error"]["code"] == "PROVIDER_UNAVAILABLE"
    assert err["error"]["retryable"] is True
    assert err["request_id"] == response.headers["X-Request-ID"]
    replay = client.post("/api/v2/plans/resume", params={"resume": err["request_id"]}, json=_plan_body())
    assert replay.status_code == 503
    assert replay.json()["error"]["code"] == err["error"]["code"]
    assert replay.headers["Retry-After"] == "10"
    assert app.state.admission.active_count == 0


def test_rest_resume_joins_the_same_worker_and_rejects_mismatched_or_expired_inputs():
    started, release = threading.Event(), threading.Event()
    executions = []

    class SlowBuilder:
        def plan(self, request, *, request_id: str, on_event=None):
            executions.append(request_id)
            started.set()
            assert release.wait(timeout=5)
            return CoordinatorPlanServiceV2(FixtureCatalog()).plan(request, request_id=request_id)

    app = create_app(
        settings=Settings(environment="test", data_mode="fixture"),
        plan_builder_v2=SlowBuilder(),
        admission_v2=PlanAdmissionController(max_concurrent_plans=1),
    )
    with TestClient(app) as client, ThreadPoolExecutor(max_workers=2) as pool:
        stream = pool.submit(client.post, "/api/v2/plans/stream", json=_plan_body())
        assert started.wait(timeout=5)
        params = {"resume": executions[0]}
        try:
            mismatch = client.post("/api/v2/plans/resume", params=params, json=_plan_body(travelers=9))
            assert mismatch.status_code == 409
            retry = pool.submit(client.post, "/api/v2/plans/resume", params=params, json=_plan_body())
            assert app.state.stream_results[executions[0]].resumed.wait(timeout=3)
            assert not retry.done()
        finally:
            release.set()
        result = stream.result(timeout=5)
        resumed = retry.result(timeout=5)
        assert resumed.status_code == 200
        assert resumed.json() == _parse_sse(result.text)[-1][1]
        assert client.post("/api/v2/plans/resume", params=params, json=_plan_body()).json() == resumed.json()
        missing = client.post("/api/v2/plans/resume?resume=unknown", json=_plan_body())
        assert missing.status_code == 409
        assert len(executions) == 1
        assert app.state.admission.active_count == 0


def test_detached_stream_pauses_before_another_provider_call_and_stays_cancelled():
    import pytest

    from app.api.v2 import _StreamRun
    from app.core.errors import ApiError

    run = _StreamRun(PlanRequestV2.model_validate(_plan_body()))
    run.charge_http("search")
    run.detached.set()
    with pytest.raises(ApiError, match="đã dừng"):
        run.charge_http("model")
    run.resumed.set()
    with pytest.raises(ApiError, match="đã dừng"):
        run.charge_http("route")
    assert run.external_http_calls == 1
    assert run.model_calls == 0


def test_stream_emits_safe_plan_error_for_unexpected_exception():
    class CrashingBuilder:
        def plan(self, request, *, request_id: str, on_event=None):
            raise RuntimeError("SENSITIVE_API_KEY_12345_INTERNAL_TRACE")

    app = create_app(
        settings=Settings(environment="test", data_mode="fixture"),
        plan_builder_v2=CrashingBuilder(),  # type: ignore[arg-type]
    )
    client = TestClient(app)

    response = client.post("/api/v2/plans/stream", json=_plan_body())
    assert response.status_code == 200
    assert "SENSITIVE_API_KEY_12345" not in response.text
    assert "Traceback" not in response.text

    events = _parse_sse(response.text)
    assert events[-1][0] == "plan_error"
    err = events[-1][1]
    assert err["status_code"] == 500
    assert err["error"]["code"] == "INTERNAL_ERROR"
    assert app.state.admission.active_count == 0


def test_stream_never_leaks_preference_note_in_agent_events_v04():
    app = create_app(settings=Settings(environment="test", data_mode="fixture"))
    client = TestClient(app)

    canary = "PRIVATE_CANARY_PREFERENCE_NOTE"
    response = client.post("/api/v2/plans/stream", json=_plan_body(preference_note=canary))
    assert response.status_code == 200

    events = _parse_sse(response.text)
    agent_events = [payload for name, payload in events if name == "agent_event"]
    assert agent_events
    serialized = json.dumps(agent_events, ensure_ascii=False)
    assert canary not in serialized


def test_coordinator_ignores_broken_on_event_callback_and_sync_endpoint_intact():
    service = CoordinatorPlanServiceV2(FixtureCatalog())
    req = PlanRequestV2.model_validate(_plan_body())

    def broken_callback(_event: dict) -> None:
        raise RuntimeError("listener crash")

    plan = service.plan(req, request_id="req-broken-cb", on_event=broken_callback)
    assert plan.feasibility == "feasible"

    # Existing synchronous endpoint remains completely unchanged
    client = TestClient(create_app(settings=Settings(environment="test", data_mode="fixture")))
    sync_res = client.post("/api/v2/plans", json=_plan_body())
    assert sync_res.status_code == 200
    assert sync_res.json()["feasibility"] == "feasible"
