"""Temporary /api/v2 plan builder for integration (issue #11).

It only arranges catalog data into the contract shape so the frontend, Planning and Budget
owners can integrate. It is replaced by the team's Coordinator flow (issue #9) through the
PlanBuilderV2 port. It never reports `feasible`: there is no independent validator yet.
"""

import math
import time
from datetime import UTC, datetime, timedelta
from itertools import pairwise
from typing import Protocol

from app.core.budget import current_budget
from app.core.catalog_v2 import SOURCE_ROUTE, CatalogPoi, PlaceCatalog
from app.models.contracts_v2 import (
    Assumption,
    BudgetSummaryV2,
    CostItem,
    Explanation,
    ItineraryDayV2,
    Leg,
    ModeSelection,
    MoneyRange,
    PlanRequestV2,
    PlanResponseV2,
    QuantityBasis,
    ResolvedLocationsV2,
    ResolvedPlaceV2,
    ResourceUsage,
    SoftScore,
    SourceRefV2,
    Stop,
    TransportSelection,
    UnknownRequirement,
    ValidationReport,
    Violation,
    WarningV2,
)

MAX_POIS_PER_DAY = 3
SOURCE_USER_PRICE = "S-USER-PRICE"


class PlanBuilderV2(Protocol):
    """Port for POST /api/v2/plans; the Coordinator flow implements the same method."""

    def plan(self, request: PlanRequestV2, *, request_id: str) -> PlanResponseV2: ...


def _to_minutes(clock: str) -> int:
    hours, minutes = clock.split(":")
    return int(hours) * 60 + int(minutes)


def _to_clock(minutes: int) -> str:
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


class DraftPlanService:
    def __init__(self, catalog: PlaceCatalog) -> None:
        self.catalog = catalog

    def plan(self, request: PlanRequestV2, *, request_id: str) -> PlanResponseV2:
        started = time.perf_counter()
        draft = _DraftPlan(self.catalog, request)
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return draft.response(request_id, elapsed_ms)


class _DraftPlan:
    def __init__(self, catalog: PlaceCatalog, request: PlanRequestV2) -> None:
        self.catalog = catalog
        self.request = request
        self.origin = catalog.resolve(request.origin, field="origin")
        self.destination = catalog.resolve(request.destination, field="destination")
        self.same_place = self.origin.place_id == self.destination.place_id
        self.geo_source_ids = sorted({*self.origin.source_ids, *self.destination.source_ids})
        self.source_ids: set[str] = set(self.geo_source_ids)
        self.extra_sources: list[SourceRefV2] = []
        self.assumptions: dict[str, Assumption] = {}
        # Wording for the data origin; the fixture texts stay exactly as before.
        self.fixture = catalog.data_mode == "fixture"
        self.data_label = "dữ liệu mẫu" if self.fixture else "nguồn tra cứu"
        self.warnings: list[WarningV2] = []
        if self.fixture:
            self.warnings.append(
                WarningV2(
                    code="FIXTURE_DATA",
                    message="Kết quả dùng dữ liệu mẫu tự dựng để phát triển; không phải tra cứu "
                    "trực tiếp.",
                )
            )
        self.warnings.append(
            WarningV2(
                code="DRAFT_PLANNER",
                message="Lịch trình là kết quả tạm do API dựng để ghép thử; chưa qua luồng "
                "Coordinator/validator của nhóm.",
            )
        )
        self.unknowns: list[UnknownRequirement] = [
            UnknownRequirement(
                code="DRAFT_NOT_VALIDATED",
                affected_refs=[],
                requirement="Validator độc lập kiểm ràng buộc cứng.",
                message="Chưa có validator nên không kết luận lịch khả thi.",
            )
        ]
        self.violations: list[Violation] = []
        self.explanations: list[Explanation] = []
        self.transport = TransportSelection(
            intercity=self._select_intercity(), local=self._select_local()
        )
        self.pois = self._rank_pois(catalog.list_pois(self.destination.place_id))
        self.days = self._build_days() if self.pois else []
        self.budget = self._build_budget()

    # ---------- helpers ----------

    def _assume(self, assumption_id: str, kind: str, text: str, sources=()) -> str:
        self.source_ids.update(sources)
        self.assumptions.setdefault(
            assumption_id,
            Assumption(assumption_id=assumption_id, kind=kind, text=text, source_ids=list(sources)),
        )
        return assumption_id

    # ---------- transport ----------

    def _select_intercity(self) -> ModeSelection:
        requested = self.request.transport.intercity.preference
        if self.same_place:
            return ModeSelection(
                requested_mode=requested,
                selected_mode="car" if requested == "suggest" else requested,
                route_support="not_applicable",
                reason="Điểm đi và điểm đến cùng địa danh chuẩn; không có chặng liên vùng.",
            )
        origin, destination = self.origin.place_id, self.destination.place_id
        if requested == "suggest":
            for mode in ("car", "motorbike", "coach", "train", "flight"):
                if self.catalog.intercity_route(origin, destination, mode):
                    return ModeSelection(
                        requested_mode=requested,
                        selected_mode=mode,
                        route_support="supported",
                        reason=f"Đề xuất '{mode}' vì {self.data_label} có thời gian tuyến cho mode "
                        "này.",
                    )
            return ModeSelection(
                requested_mode=requested,
                selected_mode="car",
                route_support="unavailable",
                reason="Dữ liệu mẫu không có tuyến liên vùng; tạm hiển thị ô tô, chưa xác minh.",
            )
        supported = self.catalog.intercity_route(origin, destination, requested) is not None
        return ModeSelection(
            requested_mode=requested,
            selected_mode=requested,
            route_support="supported" if supported else "unavailable",
            reason=(
                f"Phương tiện do người dùng chọn; thời gian là ước tính tuyến từ {self.data_label}."
                if supported
                else f"Phương tiện do người dùng chọn; {self.data_label} chưa có thời gian cho mode này."
            ),
        )

    def _select_local(self) -> ModeSelection:
        requested = self.request.transport.local.preference
        area = self.destination.place_id
        if requested == "suggest":
            for mode in ("walk", "motorbike", "car"):
                if self.catalog.local_route(area, mode):
                    return ModeSelection(
                        requested_mode=requested,
                        selected_mode=mode,
                        route_support="supported",
                        reason=f"Đề xuất '{mode}' vì {self.data_label} có thời gian nội vùng.",
                    )
            return ModeSelection(
                requested_mode=requested,
                selected_mode="car",
                route_support="unavailable",
                reason="Dữ liệu mẫu không có thời gian nội vùng; tạm hiển thị ô tô, chưa xác minh.",
            )
        supported = self.catalog.local_route(area, requested) is not None
        return ModeSelection(
            requested_mode=requested,
            selected_mode=requested,
            route_support="supported" if supported else "unavailable",
            reason=(
                f"Phương tiện tại chỗ do người dùng chọn; dùng thời gian nội vùng của {self.data_label}."
                if supported
                else f"Phương tiện tại chỗ do người dùng chọn; {self.data_label} chưa có thời gian."
            ),
        )

    # ---------- POIs and timeline ----------

    def _rank_pois(self, pois: list[CatalogPoi]) -> list[CatalogPoi]:
        interests = set(self.request.interests)
        ranked = sorted(pois, key=lambda poi: -len(interests & set(poi.categories)))
        return ranked[: self.request.days * MAX_POIS_PER_DAY]

    def _anchor(self, stop_id: str, kind: str, place: ResolvedPlaceV2) -> dict:
        assumption_ids = []
        if kind == "stay_area_anchor":
            assumption_ids.append(
                self._assume(
                    "A-STAY-AREA",
                    "stay_area",
                    f"Khu vực lưu trú dùng tọa độ đại diện của {place.name}; chưa chọn chỗ nghỉ "
                    "thực.",
                    list(place.source_ids),
                )
            )
        return {
            "stop_id": stop_id, "kind": kind, "place_id": place.place_id, "name": place.name,
            "coordinates": place.coordinates, "visit_minutes": 0,
            "source_ids": list(place.source_ids), "assumption_ids": assumption_ids,
            "_location": place.place_id,
        }

    def _poi_stop(self, stop_id: str, poi: CatalogPoi) -> dict:
        self.source_ids.update(poi.source_ids)
        dwell = self._assume(
            "A-DWELL",
            "timing",
            poi.visit_minutes_note
            or "Thời lượng tham quan lấy từ dữ liệu mẫu dạng {n,n}; không xác nhận thời lượng thực.",
            list(poi.source_ids),
        )
        access = self._assume(
            "A-ACCESS",
            "access",
            f"Giả định POI tiếp cận được trong giờ đặt lịch; {self.data_label} không có giờ mở "
            "cửa.",
            list(poi.source_ids),
        )
        return {
            "stop_id": stop_id, "kind": "poi", "poi_id": poi.poi_id, "name": poi.name,
            "coordinates": poi.coordinates, "visit_minutes": poi.visit_minutes_range.lower,
            "visit_minutes_range": poi.visit_minutes_range, "source_ids": list(poi.source_ids),
            "assumption_ids": [access, dwell], "_location": poi.poi_id,
        }

    def _break_stop(self, stop_id: str, ref: dict) -> dict:
        minutes = self.request.constraints.min_break_minutes_per_day
        note = self._assume(
            "A-BREAK",
            "timing",
            f"Nghỉ/ăn uống {minutes} phút tại cùng khu vực điểm trước; không tự chọn quán cụ thể.",
        )
        return {
            "stop_id": stop_id, "kind": "break", "location_ref_stop_id": ref["stop_id"],
            "name": f"Nghỉ và ăn uống gần {ref['name']}", "visit_minutes": minutes,
            "assumption_ids": [note], "_location": ref["_location"],
        }

    def _day_stops(self, day: int, day_pois: list[CatalogPoi]) -> list[dict]:
        prefix = f"D{day}-S"
        stops: list[dict] = []

        def add(builder, *args):
            stops.append(builder(f"{prefix}{len(stops) + 1}", *args))

        if day == 1:
            add(self._anchor, "origin_anchor", self.origin)
            if not self.same_place:
                add(self._anchor, "destination_anchor", self.destination)
        else:
            add(self._anchor, "stay_area_anchor", self.destination)
        for index, poi in enumerate(day_pois):
            add(self._poi_stop, poi)
            if index == 0 and self.request.constraints.min_break_minutes_per_day > 0:
                add(self._break_stop, stops[-1])
        if day < self.request.days:
            add(self._anchor, "stay_area_anchor", self.destination)
        elif self.request.trip_type == "round_trip":
            if not self.same_place:
                add(self._anchor, "destination_anchor", self.destination)
            add(self._anchor, "origin_anchor", self.origin)
        else:
            add(self._anchor, "destination_anchor", self.destination)
        return stops

    def _leg(self, leg_id: str, start: dict, end: dict) -> dict:
        local = self.transport.local.selected_mode
        leg = {"leg_id": leg_id, "from_stop_id": start["stop_id"], "to_stop_id": end["stop_id"]}
        if start["_location"] == end["_location"]:
            same = self._assume(
                "A-SAME-LOCATION",
                "timing",
                "Hai điểm liên tiếp cùng vị trí; không phát sinh di chuyển (same_location).",
            )
            return leg | {
                "scope": "local", "mode": local, "route_support": "supported",
                "distance_meters": 0, "duration": {"lower": 0, "upper": 0}, "buffer_minutes": 0,
                "source_ids": [], "assumption_ids": [same],
            }
        places = {start["_location"], end["_location"]}
        intercity = not self.same_place and places == {
            self.origin.place_id,
            self.destination.place_id,
        }
        if intercity:
            mode = self.transport.intercity.selected_mode
            route = self.catalog.intercity_route(start["_location"], end["_location"], mode)
        else:
            mode = local
            route = self.catalog.local_route(self.destination.place_id, mode)
        buffer = self.request.constraints.transfer_buffer_minutes
        assumption_ids = [
            self._assume(
                "A-BUFFER",
                "timing",
                f"Dành thêm {buffer} phút mỗi chặng có di chuyển; dùng cận trên thời gian tuyến.",
            )
        ]
        if not intercity:
            assumption_ids.append(
                self._assume(
                    "A-LOCAL-AREA",
                    "timing",
                    "Mọi chặng nội vùng trong dữ liệu mẫu dùng cùng một khoảng thời gian điển "
                    "hình của khu vực; không phải tuyến thật.",
                    [SOURCE_ROUTE],
                )
            )
        leg |= {
            "scope": "intercity" if intercity else "local", "mode": mode,
            "buffer_minutes": buffer, "assumption_ids": assumption_ids,
        }
        if route is None:
            return leg | {
                "route_support": "unavailable", "distance_meters": None, "duration": None,
                "source_ids": [],
            }
        self.source_ids.update(route.source_ids)
        return leg | {
            "route_support": "supported", "distance_meters": route.distance_meters,
            "duration": route.duration_minutes.model_dump(), "source_ids": list(route.source_ids),
        }

    def _build_days(self) -> list[ItineraryDayV2]:
        request = self.request
        constraints = request.constraints
        day_start, day_end = _to_minutes(constraints.day_start), _to_minutes(constraints.day_end)
        days, missing_legs, empty_days, all_travel = [], [], [], []
        for day in range(1, request.days + 1):
            day_pois = self.pois[day - 1 :: request.days]
            if not day_pois:
                empty_days.append(f"D{day}")
            stops = self._day_stops(day, day_pois)
            legs = [
                self._leg(f"D{day}-L{i + 1}", a, b) for i, (a, b) in enumerate(pairwise(stops))
            ]
            # Conservative clock: leg arrival = departure + upper duration + buffer.
            clock: int | None = day_start
            stops[0]["arrival_time"] = stops[0]["departure_time"] = clock
            travel = 0
            missing_duration = False
            for leg, stop in zip(legs, stops[1:]):
                leg["departure_time"] = clock
                if leg["duration"] is None:
                    missing_legs.append(leg["leg_id"])
                    clock = None
                    missing_duration = True
                else:
                    leg_minutes = leg["duration"]["upper"] + leg["buffer_minutes"]
                    travel += leg_minutes
                    if clock is not None:
                        clock += leg_minutes
                leg["arrival_time"] = stop["arrival_time"] = clock
                if clock is not None:
                    clock += stop["visit_minutes"]
                stop["departure_time"] = clock
            all_travel.append(None if missing_duration else travel)
            self._check_day(day, clock, travel, day_end)
            days.append(self._to_day(day, stops, legs))
        self.travel_minutes_upper = None if None in all_travel else sum(all_travel)
        self._report_gaps(missing_legs, empty_days)
        return days

    def _check_day(self, day: int, end_clock: int | None, travel: int, day_end: int):
        constraints = self.request.constraints
        if end_clock is not None and end_clock > day_end:
            self.violations.append(
                Violation(
                    code="DAY_WINDOW_EXCEEDED",
                    affected_refs=[f"D{day}"],
                    observed={"end_time_minutes": end_clock},
                    limit={"day_end": constraints.day_end},
                    message=f"Ngày {day} kết thúc sau {constraints.day_end}.",
                )
            )
        if travel > constraints.max_daily_travel_minutes:
            self.violations.append(
                Violation(
                    code="DAILY_TRAVEL_CAP_EXCEEDED",
                    affected_refs=[f"D{day}"],
                    observed={"known_travel_minutes_upper": travel},
                    limit={"max_daily_travel_minutes": constraints.max_daily_travel_minutes},
                    message=f"Các chặng đã có dữ liệu của ngày {day} vượt giới hạn di chuyển "
                    "theo cận trên.",
                )
            )

    def _report_gaps(self, missing_legs: list[str], empty_days: list[str]) -> None:
        if missing_legs:
            self.warnings.append(
                WarningV2(
                    code="ROUTE_MODE_UNSUPPORTED",
                    message="Chưa có thời gian di chuyển cho phương tiện đã chọn ở một số chặng; "
                    "giờ phụ thuộc các chặng này để trống.",
                    affected_refs=missing_legs,
                )
            )
            self.unknowns.append(
                UnknownRequirement(
                    code="ROUTE_DURATION_MISSING",
                    affected_refs=missing_legs,
                    requirement="Thời gian chặng theo đúng phương tiện đã chọn.",
                    message="Không lấy thời gian ô tô thay cho phương tiện khác.",
                )
            )
            self._road_reference()
        if empty_days:
            self.warnings.append(
                WarningV2(
                    code="INSUFFICIENT_POI",
                    message="Chưa đủ địa điểm có nguồn để lấp đầy tất cả các ngày.",
                    affected_refs=empty_days,
                )
            )

    def _road_reference(self) -> None:
        mode = self.transport.intercity.selected_mode
        if self.same_place or mode == "car" or self.transport.intercity.route_support != (
            "unavailable"
        ):
            return
        car = self.catalog.intercity_route(self.origin.place_id, self.destination.place_id, "car")
        if car is None:
            return
        self.source_ids.update(car.source_ids)
        self.explanations.append(
            Explanation(
                explanation_id="E-ROAD-REF",
                text=(
                    f"Tham khảo đường bộ bằng ô tô: khoảng {car.distance_meters // 1000} km, "
                    f"{car.duration_minutes.lower}–{car.duration_minutes.upper} phút. Số liệu "
                    f"này không dùng làm thời gian của '{mode}'."
                ),
                source_ids=list(car.source_ids),
            )
        )

    def _to_day(self, day: int, stops: list[dict], legs: list[dict]) -> ItineraryDayV2:
        def clock(value):
            return None if value is None or value >= 24 * 60 else _to_clock(value)

        start = self.request.start_date
        return ItineraryDayV2(
            day_number=day,
            date=start + timedelta(days=day - 1) if start else None,
            stops=[
                Stop(
                    **{k: v for k, v in s.items() if not k.startswith("_") and "time" not in k},
                    arrival_time=clock(s["arrival_time"]),
                    departure_time=clock(s["departure_time"]),
                )
                for s in stops
            ],
            legs=[
                Leg(
                    **{k: v for k, v in leg.items() if k != "duration" and "time" not in k},
                    duration_minutes_range=leg["duration"],
                    departure_time=clock(leg["departure_time"]),
                    arrival_time=clock(leg["arrival_time"]),
                )
                for leg in legs
            ],
        )

    # ---------- budget ----------

    def _priced(self, cost_id, category, unit, quantity, basis_refs, price, assumption_id):
        if price is None:
            return CostItem(
                cost_id=cost_id, category=category, basis_refs=basis_refs, quantity=quantity,
                unit=unit, evidence_level="unavailable",
            )
        self.source_ids.add(SOURCE_USER_PRICE)
        note = self._assume(assumption_id, "price", price.assumption, [SOURCE_USER_PRICE])
        rng = price.range_vnd
        return CostItem(
            cost_id=cost_id, category=category, basis_refs=basis_refs, quantity=quantity,
            unit=unit, unit_price_range_vnd=rng,
            amount_range_vnd=MoneyRange(
                lower=math.ceil(quantity * rng.lower), upper=math.ceil(quantity * rng.upper)
            ),
            evidence_level="estimate", source_ids=[SOURCE_USER_PRICE], assumption_ids=[note],
        )

    def _not_applicable(self, cost_id, category, unit, basis_refs, assumption_id, text):
        note = self._assume(assumption_id, "not_applicable", text)
        return CostItem(
            cost_id=cost_id, category=category, basis_refs=basis_refs, quantity=0, unit=unit,
            amount_range_vnd=MoneyRange(lower=0, upper=0), evidence_level="not_applicable",
            assumption_ids=[note],
        )

    def _build_budget(self) -> BudgetSummaryV2:
        request = self.request
        prefs = request.cost_preferences
        prices = request.price_assumptions
        nights = request.days - 1
        room_count = math.ceil(request.travelers / prefs.room_people)
        person_meals = request.travelers * request.days * prefs.meals_per_person_per_day
        legs = [leg for day in self.days for leg in day.legs]
        intercity_legs = [leg.leg_id for leg in legs if leg.scope == "intercity"]
        local_legs = [leg.leg_id for leg in legs if leg.scope == "local"]
        poi_stops = [s.stop_id for day in self.days for s in day.stops if s.kind == "poi"]

        items: list[CostItem] = []
        for index, cost_id in enumerate(("C-OUT", "C-RETURN")):
            if self.same_place:
                items.append(self._not_applicable(
                    cost_id, "transport", "group_leg", [], "A-NO-INTERCITY",
                    "Điểm đi và điểm đến cùng địa danh chuẩn; không có chi phí liên vùng.",
                ))
            elif cost_id == "C-RETURN" and request.trip_type == "one_way":
                items.append(self._not_applicable(
                    cost_id, "transport", "group_leg", [], "A-ONE-WAY",
                    "Chuyến một chiều không có chặng trở về; không phát sinh chi phí chiều về.",
                ))
            else:
                refs = intercity_legs[index : index + 1] if self.days else []
                items.append(self._priced(cost_id, "transport", "group_leg", 1, refs, None, ""))
        if self.transport.local.selected_mode == "walk":
            items.append(self._not_applicable(
                "C-LOCAL", "transport", "group_trip", local_legs, "A-WALK",
                "Đi bộ không có chi phí vận tải trực tiếp.",
            ))
        else:
            items.append(
                self._priced("C-LOCAL", "transport", "group_trip", 1, local_legs, None, "")
            )
        if nights == 0:
            items.append(self._not_applicable(
                "C-STAY", "stay", "room_night", [], "A-NO-NIGHT", "Chuyến 1 ngày có 0 đêm lưu trú.",
            ))
        else:
            self._assume(
                "A-ROOMS",
                "quantity",
                f"Số phòng = ceil({request.travelers}/{prefs.room_people}) = {room_count}; là công "
                "thức giả định, không phải phòng đã đặt.",
            )
            items.append(self._priced(
                "C-STAY", "stay", "room_night", room_count * nights, [],
                prices.stay_per_room_night_vnd if prices else None, "A-USER-STAY",
            ))
        items.append(self._priced(
            "C-FOOD", "food", "person_meal", person_meals, [],
            prices.food_per_person_meal_vnd if prices else None, "A-USER-FOOD",
        ))
        items.append(self._priced(
            "C-ACTIVITY", "activity", "person_visit",
            request.travelers * len(poi_stops) if self.days else None, poi_stops, None, "",
        ))
        items.append(self._priced("C-OTHER", "other", "group_trip", None, [], None, ""))

        missing = [item.cost_id for item in items if item.evidence_level == "unavailable"]
        priced = [item.amount_range_vnd for item in items if item.amount_range_vnd]
        subtotal = MoneyRange(
            lower=sum(r.lower for r in priced), upper=sum(r.upper for r in priced)
        )
        complete = not missing
        if subtotal.lower > request.budget_vnd:
            within = False
        elif complete:
            within = subtotal.upper <= request.budget_vnd
        else:
            within = None
        if missing:
            self.warnings.append(
                WarningV2(
                    code="PRICE_DATA_UNAVAILABLE",
                    message="Chưa có dữ liệu giá cho một số khoản; chưa kết luận tổng chi phí.",
                    affected_refs=missing,
                )
            )
        if within is False:
            self.violations.append(
                Violation(
                    code="BUDGET_EXCEEDED",
                    affected_refs=["budget"],
                    observed={"known_subtotal_lower_vnd": subtotal.lower} if not complete
                    else {"total_upper_vnd": subtotal.upper},
                    limit={"budget_vnd": request.budget_vnd},
                    message="Dự toán không đạt ngân sách theo cận trên.",
                )
            )
        return BudgetSummaryV2(
            items=items,
            quantity_basis=QuantityBasis(
                room_count=room_count, nights=nights, person_meals=person_meals
            ),
            manifest_complete=complete,
            missing_cost_ids=missing,
            known_subtotal_range_vnd=subtotal,
            total_range_vnd=subtotal if complete else None,
            within_budget=within,
        )

    # ---------- response ----------

    def _sources(self) -> list[SourceRefV2]:
        sources = self.catalog.sources(self.source_ids)
        if SOURCE_USER_PRICE in self.source_ids:
            sources.append(
                SourceRefV2(
                    id=SOURCE_USER_PRICE,
                    provider="user",
                    kind="price",
                    retrieved_at=datetime.now(UTC),
                    attribution="Giá do người dùng nhập; là ước tính, không phải giá đã xác minh.",
                    provenance_mode="user",
                )
            )
        return sources

    def response(self, request_id: str, elapsed_ms: int) -> PlanResponseV2:
        if not self.pois:
            self.warnings.append(
                WarningV2(
                    code="NO_POI_FOUND",
                    message=f"Không tìm thấy địa điểm có nguồn tại điểm đến trong {self.data_label}.",
                    affected_refs=[self.destination.place_id],
                )
            )
            self.unknowns.append(
                UnknownRequirement(
                    code="NO_POI_EVIDENCE",
                    affected_refs=[self.destination.place_id],
                    requirement="Ít nhất một POI có nguồn tại điểm đến.",
                    message="Không có POI để lập lịch.",
                )
            )
            self.travel_minutes_upper = None
        feasibility = "infeasible" if self.violations else "unverified"
        legs = [leg for day in self.days for leg in day.legs]
        missing_routes = any(leg.route_support == "unavailable" for leg in legs)
        if not self.days:
            status = "no_data"
        elif self.budget.manifest_complete and not missing_routes:
            status = "complete"
        else:
            status = "partial"
        interests = set(self.request.interests)
        chosen = self.pois if self.days else []
        interest_match = (
            1.0
            if not interests or not chosen
            else sum(1 for p in chosen if interests & set(p.categories)) / len(chosen)
        )
        total = self.budget.total_range_vnd
        self.explanations.insert(
            0,
            Explanation(
                explanation_id="E-SUMMARY",
                text=(
                    f"Lịch tạm {self.request.days} ngày từ {self.origin.name} đến "
                    f"{self.destination.name} với {len(chosen)} điểm tham quan mẫu; "
                    + (
                        f"dự toán {total.lower:,}–{total.upper:,} VND."
                        if total
                        else "chưa đủ dữ liệu giá để kết luận tổng chi phí."
                    )
                ),
                source_ids=self.geo_source_ids,
            ),
        )
        validation = ValidationReport(
            candidate_id="DRAFT-1",
            feasibility=feasibility,
            violations=self.violations,
            unknowns=self.unknowns,
            soft_score=SoftScore(
                interest_match=round(interest_match, 3),
                travel_minutes_upper=self.travel_minutes_upper,
                budget_upper_vnd=total.upper if total else None,
            ),
        )
        origin, destination = self.origin, self.destination
        budget = current_budget()
        return PlanResponseV2(
            request_id=request_id,
            generated_at=datetime.now(UTC),
            status=status,
            feasibility=feasibility,
            data_mode=self.catalog.data_mode,
            resolved_locations=ResolvedLocationsV2(
                origin=origin,
                destination=destination,
                relation="same_province"
                if origin.province == destination.province
                else "cross_province",
            ),
            transport=self.transport,
            days=self.days,
            budget=self.budget,
            sources=self._sources(),
            assumptions=list(self.assumptions.values()),
            explanations=self.explanations,
            validation=validation,
            warnings=self.warnings,
            resource_usage=ResourceUsage(
                external_http_calls=budget.external_http_calls,
                model_calls=budget.model_calls,
                total_tokens=budget.total_tokens,
                elapsed_ms=elapsed_ms,
                termination_reason="accepted" if self.days else "no_data",
            ),
        )
