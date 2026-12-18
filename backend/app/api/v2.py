"""/api/v2 routes (api-contract-v1.md): capabilities, place search and plans."""

import inspect
import json
import queue
import threading
from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Query, Request
from fastapi.responses import StreamingResponse

from app.core.budget import request_scope
from app.core.errors import ApiError
from app.models.contracts_v2 import (
    CapabilitiesResponse,
    PlanRequestV2,
    PlanResponseV2,
    PublicPlaceText,
    SearchResponseV2,
)

router = APIRouter(prefix="/api/v2", tags=["v2"])

# Vietnamese hints for INVALID_INPUT, keyed by the first field of the error location.
FIELD_HINTS = {
    "q": "Nhập tên địa danh công cộng, không nhập địa chỉ riêng hoặc thông tin liên hệ.",
    "origin": "Điểm xuất phát cần tên địa danh công cộng dài 2–120 ký tự.",
    "destination": "Điểm đến cần tên địa danh công cộng dài 2–120 ký tự.",
    "trip_type": "Loại chuyến phải là round_trip hoặc one_way.",
    "days": "Số ngày phải là số nguyên từ 1 đến 5.",
    "travelers": "Số người phải là số nguyên từ 1 đến 10.",
    "budget_vnd": "Ngân sách phải là số nguyên VND lớn hơn 0.",
    "preference_note": "Ghi chú tối đa 300 ký tự. Bỏ thông tin liên hệ, địa chỉ riêng và liên kết.",
    "interests": "Sở thích tối đa 5 mục, không trùng, thuộc danh sách hỗ trợ.",
    "transport": "Phương tiện không hợp lệ; 'other' cần nhãn 2–40 ký tự, không chứa liên hệ.",
    "constraints": "Khung giờ HH:mm (bắt đầu và giờ đi liên tỉnh trước kết thúc), "
    "giới hạn di chuyển 30–720 phút, buffer 0–60 phút, nghỉ 0–180 phút.",
    "cost_preferences": "Số người/phòng 1–4, số bữa/người/ngày 1–3.",
    "price_assumptions": "Giá giả định cần cận nguyên ≥ 0, lower ≤ upper và mô tả 2–200 ký tự.",
    "start_date": "Ngày bắt đầu phải theo dạng YYYY-MM-DD và ngày cuối chuyến không được "
    "vượt quá 9999-12-31.",
}


def field_errors(errors: list[dict]) -> list[dict[str, str]]:
    result = []
    for item in errors:
        loc = [str(part) for part in item["loc"] if part != "body"]
        field = ".".join(loc) or "body"
        hint = FIELD_HINTS.get(loc[0]) if loc else None
        result.append({"field": field, "message": hint or "Giá trị không hợp lệ."})
    return result


@router.get("/capabilities", response_model=CapabilitiesResponse)
def capabilities(request: Request) -> CapabilitiesResponse:
    catalog = request.app.state.catalog_v2
    intercity, local = catalog.capabilities()
    return CapabilitiesResponse(
        supports_pace=catalog.data_mode == "live",
        supports_preference_note=True,
        supports_gemini_preferences=getattr(request.app.state, "preference_interpreter", None) is not None,
        supports_extra_activity=catalog.data_mode == "live",
        data_mode=catalog.data_mode,
        checked_at=datetime.now(UTC),
        intercity_modes=intercity,
        local_modes=local,
        providers=getattr(request.app.state, "provider_statuses", []),
    )


@router.get("/places/search", response_model=SearchResponseV2)
def search_places(
    request: Request,
    q: Annotated[PublicPlaceText, Query()],
    limit: int = Query(default=5, ge=1, le=10),
) -> SearchResponseV2:
    catalog = request.app.state.catalog_v2
    with request_scope():
        places = catalog.search(q, limit=limit)
    source_ids = {source_id for place in places for source_id in place.source_ids}
    return SearchResponseV2(
        data_mode=catalog.data_mode, places=places, sources=catalog.sources(source_ids)
    )


@router.post("/plans", response_model=PlanResponseV2)
def create_plan(plan: PlanRequestV2, request: Request) -> PlanResponseV2:
    # Admission (<= 2 in flight -> else 429) then one budget for the whole plan, never reset.
    admission = getattr(request.app.state, "admission", None) or getattr(
        request.app.state, "admission_v2", None
    )
    if admission is not None:
        slot = admission.admit() if hasattr(admission, "admit") else admission.acquire_slot()
        with slot, request_scope():
            return request.app.state.plan_builder_v2.plan(
                plan, request_id=request.state.request_id
            )
    with request_scope():
        return request.app.state.plan_builder_v2.plan(plan, request_id=request.state.request_id)


def _format_sse(event: str, data: str) -> str:
    return f"event: {event}\ndata: {data}\n\n"


def _supports_on_event(plan_builder: Any) -> bool:
    try:
        params = inspect.signature(plan_builder.plan).parameters
    except (TypeError, ValueError):
        return False
    return "on_event" in params or any(
        p.kind == inspect.Parameter.VAR_KEYWORD for p in params.values()
    )


@router.post("/plans/stream")
def create_plan_stream(plan: PlanRequestV2, request: Request) -> StreamingResponse:
    """Stream real Multi-Agent orchestration events over SSE, then emit final plan_result."""
    admission = getattr(request.app.state, "admission", None) or getattr(
        request.app.state, "admission_v2", None
    )
    slot = None
    if admission is not None:
        slot = admission.admit() if hasattr(admission, "admit") else admission.acquire_slot()
        # Acquire synchronously before returning StreamingResponse so >2 concurrent plans return 429.
        slot.__enter__()

    request_id = request.state.request_id
    plan_builder = request.app.state.plan_builder_v2
    event_queue: queue.Queue[tuple[str, str] | None] = queue.Queue()

    def emit_agent_event(event_payload: dict[str, Any]) -> None:
        event_queue.put(("agent_event", json.dumps(event_payload, ensure_ascii=False)))

    def worker() -> None:
        try:
            with request_scope():
                if _supports_on_event(plan_builder):
                    response = plan_builder.plan(
                        plan, request_id=request_id, on_event=emit_agent_event
                    )
                else:
                    response = plan_builder.plan(plan, request_id=request_id)
            event_queue.put(("plan_result", response.model_dump_json()))
        except ApiError as err:
            error_payload = {
                "status_code": err.status_code,
                "error": {
                    "code": err.code,
                    "message": err.message,
                    "retryable": err.retryable,
                    "details": err.details,
                },
                "request_id": request_id,
            }
            event_queue.put(("plan_error", json.dumps(error_payload, ensure_ascii=False)))
        except Exception:  # noqa: BLE001
            error_payload = {
                "status_code": 500,
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "Đã xảy ra lỗi khi tạo lịch trình. Vui lòng thử lại.",
                    "retryable": True,
                    "details": {},
                },
                "request_id": request_id,
            }
            event_queue.put(("plan_error", json.dumps(error_payload, ensure_ascii=False)))
        finally:
            if slot is not None:
                slot.__exit__(None, None, None)
            event_queue.put(None)

    thread = threading.Thread(target=worker, daemon=True)
    try:
        thread.start()
    except Exception:
        if slot is not None:
            slot.__exit__(None, None, None)
        raise

    def event_stream() -> Iterator[str]:
        while True:
            item = event_queue.get()
            if item is None:
                break
            event_name, data_str = item
            yield _format_sse(event_name, data_str)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
