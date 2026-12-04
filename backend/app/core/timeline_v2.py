"""Daily itinerary scheduler and independent timeline validator for /api/v2 (Issue #10).

Builds multi-day or single-day travel schedules from resolved places, POI candidates, and
route estimates. Enforces conservative clock progression (`departure + upper + buffer`),
locked POI visit duration ranges, mandatory trip anchors (`origin_anchor`,
`destination_anchor`, `stay_area_anchor`), daily breaks, adaptive POI trimming/reordering
for dense days, and missing route duration propagation per docs/srs/trip-domain-v1.md.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import timedelta
from itertools import pairwise
from typing import Literal

from app.core.catalog_v2 import SOURCE_ROUTE, CatalogPoi, PlaceCatalog
from app.models.contracts_v2 import (
    Assumption,
    Explanation,
    ItineraryDayV2,
    Leg,
    MinuteRange,
    ModeSelection,
    PlanRequestV2,
    ResolvedLocationsV2,
    ResolvedPlaceV2,
    SoftScore,
    Stop,
    TransportSelection,
    UnknownRequirement,
    ValidationReport,
    Violation,
    WarningV2,
)

MAX_POIS_PER_DAY = 3
DEFAULT_POI_VISIT_RANGE = MinuteRange(lower=30, upper=120)
MINUTES_PER_DAY = 24 * 60
_OPENING_HOURS_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$")


def parse_opening_hours(window: str | None) -> tuple[int, int] | None:
    """Parse 'HH:MM-HH:MM' into (open_minutes, close_minutes), or None if absent/unparseable."""
    if not window:
        return None
    match = _OPENING_HOURS_RE.fullmatch(window.strip())
    if not match:
        return None
    open_m = int(match.group(1)) * 60 + int(match.group(2))
    close_m = int(match.group(3)) * 60 + int(match.group(4))
    if open_m >= close_m:
        return None
    return open_m, close_m


def to_minutes(clock: str) -> int:
    """Convert HH:MM clock text to minutes from midnight."""
    hours, minutes = clock.split(":")
    return int(hours) * 60 + int(minutes)


def to_clock(minutes: int | None) -> str | None:
    """Convert minutes from midnight to HH:MM, or None if unknown/overflowing the day."""
    if minutes is None or minutes < 0 or minutes >= MINUTES_PER_DAY:
        return None
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


@dataclass
class TimelineScheduleResult:
    """Output of DayScheduler ready for Coordinator, BudgetCalculator, or PlanResponseV2."""

    origin: ResolvedPlaceV2
    destination: ResolvedPlaceV2
    same_place: bool
    transport: TransportSelection
    poi_registry: dict[str, MinuteRange]
    ranked_pois: list[CatalogPoi]
    scheduled_pois: list[CatalogPoi]
    dropped_poi_ids: list[str]
    days: list[ItineraryDayV2]
    travel_minutes_upper: int | None
    interest_match: float
    feasibility: Literal["feasible", "unverified", "infeasible"]
    status: Literal["complete", "partial", "no_data"]
    source_ids: set[str] = field(default_factory=set)
    assumptions: list[Assumption] = field(default_factory=list)
    warnings: list[WarningV2] = field(default_factory=list)
    violations: list[Violation] = field(default_factory=list)
    unknowns: list[UnknownRequirement] = field(default_factory=list)
    explanations: list[Explanation] = field(default_factory=list)


@dataclass(frozen=True)
class PlannedPoiSpec:
    """Explicit POI stop selection for materializing LLM-proposed day plans (SCRUM-28)."""

    poi_id: str
    catalog_poi: CatalogPoi | None = None
    visit_minutes: int | None = None
    opening_hours: str | None = None


@dataclass(frozen=True)
class RepairInvariantsResult:
    """Outcome of checking hard repair invariants (days, anchors, opening hours, dwell, overlap)."""

    passed: bool
    violated_codes: tuple[str, ...]
    violations: list[Violation]


@dataclass
class TimelineValidationResult:
    """Independent validation outcome for an itinerary timeline."""

    feasibility: Literal["feasible", "unverified", "infeasible"]
    violations: list[Violation]
    unknowns: list[UnknownRequirement]
    travel_minutes_upper: int | None


def select_intercity_mode(
    catalog: PlaceCatalog,
    request: PlanRequestV2,
    origin: ResolvedPlaceV2,
    destination: ResolvedPlaceV2,
) -> ModeSelection:
    """Resolve intercity transport preference without silently overriding concrete user choices."""
    requested = request.transport.intercity.preference
    same_place = origin.place_id == destination.place_id
    data_label = "dữ liệu mẫu" if catalog.data_mode == "fixture" else "dữ liệu tuyến OpenRouteService"
    if same_place:
        return ModeSelection(
            requested_mode=requested,
            selected_mode="car" if requested == "suggest" else requested,
            route_support="not_applicable",
            reason="Điểm đi và điểm đến cùng địa danh chuẩn; không có chặng liên vùng.",
        )
    orig_id, dest_id = origin.place_id, destination.place_id
    if requested == "suggest":
        for mode in ("car", "motorbike", "coach", "train", "flight"):
            if catalog.intercity_route(orig_id, dest_id, mode):
                return ModeSelection(
                    requested_mode=requested,
                    selected_mode=mode,
                    route_support="supported",
                    reason=f"Đề xuất '{mode}' vì {data_label} có thời gian tuyến cho mode này.",
                )
        return ModeSelection(
            requested_mode=requested,
            selected_mode="car",
            route_support="unavailable",
            reason=f"{data_label.capitalize()} không có tuyến liên vùng; tạm hiển thị ô tô, chưa xác minh.",
        )
    supported = catalog.intercity_route(orig_id, dest_id, requested) is not None
    return ModeSelection(
        requested_mode=requested,
        selected_mode=requested,
        route_support="supported" if supported else "unavailable",
        reason=(
            f"Phương tiện do người dùng chọn; thời gian là ước tính tuyến từ {data_label}."
            if supported
            else f"Phương tiện do người dùng chọn; {data_label} chưa có thời gian cho mode này."
        ),
    )


def select_local_mode(
    catalog: PlaceCatalog,
    request: PlanRequestV2,
    destination: ResolvedPlaceV2,
) -> ModeSelection:
    """Resolve local transport preference at the destination area."""
    requested = request.transport.local.preference
    area = destination.place_id
    data_label = "dữ liệu mẫu" if catalog.data_mode == "fixture" else "dữ liệu tuyến OpenRouteService"
    has_point_route = callable(getattr(catalog, "point_route", None))
    supported_point_modes: set[str] = set()
    if has_point_route:
        _, local_caps = catalog.capabilities()
        supported_point_modes = {m.mode for m in local_caps if m.capability == "supported"}

    def _local_supported(mode: str) -> bool:
        if has_point_route:
            return mode in supported_point_modes
        return catalog.local_route(area, mode) is not None

    if requested == "suggest":
        for mode in ("walk", "motorbike", "car"):
            if _local_supported(mode):
                return ModeSelection(
                    requested_mode=requested,
                    selected_mode=mode,
                    route_support="supported",
                    reason=(
                        f"Đề xuất '{mode}' vì dữ liệu mẫu có thời gian nội vùng."
                        if catalog.data_mode == "fixture"
                        else f"Đề xuất '{mode}' vì {data_label} hỗ trợ định tuyến nội vùng."
                    ),
                )
        return ModeSelection(
            requested_mode=requested,
            selected_mode="car",
            route_support="unavailable",
            reason=(
                "Dữ liệu mẫu không có thời gian nội vùng; tạm hiển thị ô tô, chưa xác minh."
                if catalog.data_mode == "fixture"
                else f"{data_label.capitalize()} chưa có thời gian nội vùng; tạm hiển thị ô tô, chưa xác minh."
            ),
        )
    supported = _local_supported(requested)
    if catalog.data_mode == "fixture":
        reason = (
            "Phương tiện tại chỗ do người dùng chọn; dùng thời gian nội vùng của dữ liệu mẫu."
            if supported
            else "Phương tiện tại chỗ do người dùng chọn; dữ liệu mẫu chưa có thời gian."
        )
    else:
        reason = (
            f"Phương tiện tại chỗ do người dùng chọn; dùng {data_label}."
            if supported
            else f"Phương tiện tại chỗ do người dùng chọn; {data_label} chưa hỗ trợ thời gian tuyến."
        )
    return ModeSelection(
        requested_mode=requested,
        selected_mode=requested,
        route_support="supported" if supported else "unavailable",
        reason=reason,
    )


def rank_and_lock_pois(
    pois: list[CatalogPoi],
    interests: list[str],
    *,
    max_candidates: int | None = None,
) -> tuple[list[CatalogPoi], dict[str, MinuteRange]]:
    """Rank POIs by user interest match and lock each POI's visit_minutes_range."""
    interest_set = set(interests)
    ranked = sorted(pois, key=lambda poi: -len(interest_set & set(poi.categories)))
    if max_candidates is not None:
        ranked = ranked[:max_candidates]
    registry: dict[str, MinuteRange] = {}
    for poi in pois:
        rng = poi.visit_minutes_range
        if rng.lower < 1 or rng.lower > rng.upper:
            rng = DEFAULT_POI_VISIT_RANGE
        registry[poi.poi_id] = MinuteRange(lower=rng.lower, upper=rng.upper)
    return ranked, registry


class DayScheduler:
    """Schedules daily stops, anchors, breaks, and legs with conservative clock rules.

    Parameters
    ----------
    catalog:
        PlaceCatalog providing resolved places, POIs, and route durations.
    max_pois_per_day:
        Upper bound on POIs considered per day (default 3).
    adaptive_trim:
        When True, if a day's assigned POIs exceed the day window or daily travel cap,
        the scheduler reorders or drops trailing POIs on that day so the schedule fits
        within the time budget—without ever setting a POI's visit_minutes to 0 or below
        its locked minimum, and without ever altering the requested day count or anchors.
        When False, keeps the fixed round-robin assignment for exact snapshot compatibility.
    """

    def __init__(
        self,
        catalog: PlaceCatalog,
        *,
        max_pois_per_day: int = MAX_POIS_PER_DAY,
        adaptive_trim: bool = False,
    ) -> None:
        self.catalog = catalog
        self.max_pois_per_day = max_pois_per_day
        self.adaptive_trim = adaptive_trim

    def schedule(
        self,
        request: PlanRequestV2,
        *,
        origin: ResolvedPlaceV2 | None = None,
        destination: ResolvedPlaceV2 | None = None,
        transport: TransportSelection | None = None,
        candidate_pois: list[CatalogPoi] | None = None,
    ) -> TimelineScheduleResult:
        """Build the daily itinerary and evaluate timeline constraints."""
        resolved_origin = origin or self.catalog.resolve(request.origin, field="origin")
        resolved_dest = destination or self.catalog.resolve(
            request.destination, field="destination"
        )
        same_place = resolved_origin.place_id == resolved_dest.place_id
        selected_transport = transport or TransportSelection(
            intercity=select_intercity_mode(self.catalog, request, resolved_origin, resolved_dest),
            local=select_local_mode(self.catalog, request, resolved_dest),
        )

        raw_pois = (
            candidate_pois
            if candidate_pois is not None
            else self.catalog.list_pois(resolved_dest.place_id)
        )
        ranked_pois, poi_registry = rank_and_lock_pois(
            raw_pois,
            list(request.interests),
            max_candidates=request.days * self.max_pois_per_day,
        )

        ctx = _ScheduleContext(
            catalog=self.catalog,
            request=request,
            origin=resolved_origin,
            destination=resolved_dest,
            same_place=same_place,
            transport=selected_transport,
            poi_registry=poi_registry,
            ranked_pois=ranked_pois,
            adaptive_trim=self.adaptive_trim,
        )
        return ctx.build()

    def schedule_day_plan(
        self,
        request: PlanRequestV2,
        *,
        origin: ResolvedPlaceV2,
        destination: ResolvedPlaceV2,
        transport: TransportSelection,
        ranked_pois: list[CatalogPoi],
        poi_registry: dict[str, MinuteRange],
        day_specs: list[list[PlannedPoiSpec]],
    ) -> TimelineScheduleResult:
        """Materialize an explicit per-day POI plan with conservative clocks and anchors.

        Used by LLMPlanningAgentV2 (SCRUM-28) so LLM proposals share the exact same anchor,
        break, route-lookup, and conservative clock (`departure + upper + buffer`) semantics as
        the heuristic scheduler, while preserving any out-of-context POI IDs or out-of-range
        dwell values so PlanValidatorV2 independently catches and rejects them.
        """
        same_place = origin.place_id == destination.place_id
        ctx = _ScheduleContext(
            catalog=self.catalog,
            request=request,
            origin=origin,
            destination=destination,
            same_place=same_place,
            transport=transport,
            poi_registry=poi_registry,
            ranked_pois=ranked_pois,
            adaptive_trim=self.adaptive_trim,
        )
        return ctx.build_from_day_specs(day_specs)


class _ScheduleContext:
    def __init__(
        self,
        *,
        catalog: PlaceCatalog,
        request: PlanRequestV2,
        origin: ResolvedPlaceV2,
        destination: ResolvedPlaceV2,
        same_place: bool,
        transport: TransportSelection,
        poi_registry: dict[str, MinuteRange],
        ranked_pois: list[CatalogPoi],
        adaptive_trim: bool,
    ) -> None:
        self.catalog = catalog
        self.request = request
        self.origin = origin
        self.destination = destination
        self.same_place = same_place
        self.transport = transport
        self.poi_registry = poi_registry
        self.ranked_pois = ranked_pois
        self.adaptive_trim = adaptive_trim

        self.geo_source_ids = sorted({*origin.source_ids, *destination.source_ids})
        self.source_ids: set[str] = set(self.geo_source_ids)
        self.data_label = "dữ liệu mẫu" if catalog.data_mode == "fixture" else "nguồn tra cứu"
        self.assumptions: dict[str, Assumption] = {}
        self.warnings: list[WarningV2] = []
        self.violations: list[Violation] = []
        self.unknowns: list[UnknownRequirement] = []
        self.explanations: list[Explanation] = []
        self.scheduled_pois: list[CatalogPoi] = []
        self.dropped_poi_ids: list[str] = []
        self.travel_minutes_upper: int | None = None

    def _assume(self, assumption_id: str, kind: str, text: str, sources=()) -> str:
        self.source_ids.update(sources)
        self.assumptions.setdefault(
            assumption_id,
            Assumption(assumption_id=assumption_id, kind=kind, text=text, source_ids=list(sources)),
        )
        return assumption_id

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
            "stop_id": stop_id,
            "kind": kind,
            "place_id": place.place_id,
            "name": place.name,
            "coordinates": place.coordinates,
            "visit_minutes": 0,
            "source_ids": list(place.source_ids),
            "assumption_ids": assumption_ids,
            "_location": place.place_id,
        }

    def _poi_stop(self, stop_id: str, poi: CatalogPoi) -> dict:
        self.source_ids.update(poi.source_ids)
        locked_range = self.poi_registry.get(poi.poi_id, poi.visit_minutes_range)
        # Never allow 0-minute POI visits; always respect locked minimum.
        visit_minutes = max(1, locked_range.lower)
        dwell = self._assume(
            "A-DWELL",
            "timing",
            poi.visit_minutes_note
            or "Thời lượng tham quan lấy từ dữ liệu mẫu dạng {n,n}; không xác nhận thời lượng thực.",
            list(poi.source_ids),
        )
        assumption_ids = []
        if poi.opening_hours is None:
            access = self._assume(
                "A-ACCESS",
                "access",
                f"Giả định POI tiếp cận được trong giờ đặt lịch; {self.data_label} không có giờ mở "
                "cửa.",
                list(poi.source_ids),
            )
            assumption_ids.append(access)
        assumption_ids.append(dwell)
        return {
            "stop_id": stop_id,
            "kind": "poi",
            "poi_id": poi.poi_id,
            "name": poi.name,
            "coordinates": poi.coordinates,
            "visit_minutes": visit_minutes,
            "visit_minutes_range": locked_range,
            "opening_hours": poi.opening_hours,
            "source_ids": list(poi.source_ids),
            "assumption_ids": assumption_ids,
            "_location": poi.poi_id,
        }

    def _break_stop(self, stop_id: str, ref: dict) -> dict:
        minutes = self.request.constraints.min_break_minutes_per_day
        note = self._assume(
            "A-BREAK",
            "timing",
            f"Nghỉ/ăn uống {minutes} phút tại cùng khu vực điểm trước; không tự chọn quán cụ thể.",
        )
        return {
            "stop_id": stop_id,
            "kind": "break",
            "location_ref_stop_id": ref["stop_id"],
            "name": f"Nghỉ và ăn uống gần {ref['name']}",
            "visit_minutes": minutes,
            "assumption_ids": [note],
            "_coordinates": ref.get("coordinates"),
            "_location": ref["_location"],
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
                "scope": "local",
                "mode": local,
                "route_support": "supported",
                "distance_meters": 0,
                "duration": {"lower": 0, "upper": 0},
                "buffer_minutes": 0,
                "source_ids": [],
                "assumption_ids": [same],
            }
        places = {start["_location"], end["_location"]}
        intercity = not self.same_place and places == {
            self.origin.place_id,
            self.destination.place_id,
        }
        used_point_route = False
        if intercity:
            mode = self.transport.intercity.selected_mode
            route = self.catalog.intercity_route(start["_location"], end["_location"], mode)
        else:
            mode = local
            point_router = getattr(self.catalog, "point_route", None)
            start_coords = start.get("coordinates") or start.get("_coordinates")
            end_coords = end.get("coordinates") or end.get("_coordinates")
            if callable(point_router) and start_coords is not None and end_coords is not None:
                route = point_router(start_coords, end_coords, mode)
                used_point_route = True
            else:
                route = self.catalog.local_route(self.destination.place_id, mode)
        buffer = self.request.constraints.transfer_buffer_minutes
        assumption_ids = [
            self._assume(
                "A-BUFFER",
                "timing",
                f"Dành thêm {buffer} phút mỗi chặng có di chuyển; dùng cận trên thời gian tuyến.",
            )
        ]
        if (
            not intercity
            and not used_point_route
            and (route is not None or self.catalog.data_mode == "fixture")
        ):
            local_sources = list(route.source_ids) if route is not None else [SOURCE_ROUTE]
            assumption_ids.append(
                self._assume(
                    "A-LOCAL-AREA",
                    "timing",
                    "Mọi chặng nội vùng trong dữ liệu mẫu dùng cùng một khoảng thời gian điển "
                    "hình của khu vực; không phải tuyến thật.",
                    local_sources,
                )
            )
        leg |= {
            "scope": "intercity" if intercity else "local",
            "mode": mode,
            "buffer_minutes": buffer,
            "assumption_ids": assumption_ids,
        }
        if route is None:
            return leg | {
                "route_support": "unavailable",
                "distance_meters": None,
                "duration": None,
                "source_ids": [],
            }
        self.source_ids.update(route.source_ids)
        return leg | {
            "route_support": "supported",
            "distance_meters": route.distance_meters,
            "duration": route.duration_minutes.model_dump(),
            "source_ids": list(route.source_ids),
        }

    def _poi_stop_from_spec(self, stop_id: str, spec: PlannedPoiSpec) -> dict:
        if spec.catalog_poi is None:
            # Ungrounded / hallucinated POI ID preserved for independent PlanValidatorV2 rejection.
            visit_minutes = max(0, spec.visit_minutes if spec.visit_minutes is not None else 60)
            return {
                "stop_id": stop_id,
                "kind": "poi",
                "poi_id": spec.poi_id,
                "name": spec.poi_id,
                "coordinates": None,
                "visit_minutes": visit_minutes,
                "visit_minutes_range": None,
                "opening_hours": spec.opening_hours,
                "source_ids": [],
                "assumption_ids": [],
                "_location": spec.poi_id,
            }
        stop = self._poi_stop(stop_id, spec.catalog_poi)
        if spec.visit_minutes is not None:
            stop["visit_minutes"] = max(0, spec.visit_minutes)
        if spec.opening_hours is not None:
            stop["opening_hours"] = spec.opening_hours
        return stop

    def _day_stops_from_specs(
        self, day: int, total_days: int, day_specs: list[PlannedPoiSpec]
    ) -> list[dict]:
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

        for index, spec in enumerate(day_specs):
            add(self._poi_stop_from_spec, spec)
            if index == 0 and self.request.constraints.min_break_minutes_per_day > 0:
                add(self._break_stop, stops[-1])

        if day < total_days:
            add(self._anchor, "stay_area_anchor", self.destination)
        elif self.request.trip_type == "round_trip":
            if not self.same_place:
                add(self._anchor, "destination_anchor", self.destination)
            add(self._anchor, "origin_anchor", self.origin)
        else:
            add(self._anchor, "destination_anchor", self.destination)
        return stops

    def _simulate_day_stops(
        self, day: int, stops: list[dict], day_start: int
    ) -> tuple[list[dict], list[dict], int | None, int, bool, list[str]]:
        legs = [
            self._leg(f"D{day}-L{i + 1}", a, b) for i, (a, b) in enumerate(pairwise(stops))
        ]
        clock: int | None = day_start
        stops[0]["arrival_time"] = stops[0]["departure_time"] = clock
        travel = 0
        missing_duration = False
        day_missing_legs: list[str] = []
        for leg, stop in zip(legs, stops[1:]):
            leg["departure_time"] = clock
            if leg["duration"] is None:
                day_missing_legs.append(leg["leg_id"])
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
        return stops, legs, clock, travel, missing_duration, day_missing_legs

    def _insert_opening_wait_breaks(
        self, day: int, stops: list[dict], day_start: int
    ) -> list[dict]:
        """Represent waiting before a POI's opening_hours as a break stop so clocks stay consistent."""
        out: list[dict] = [dict(stops[0])]
        clock: int | None = day_start + out[0]["visit_minutes"]
        for raw_stop in stops[1:]:
            stop = dict(raw_stop)
            prev = out[-1]
            probe_leg = self._leg("D-PROBE", prev, stop)
            if probe_leg["duration"] is None or clock is None:
                clock = None
                out.append(stop)
                continue
            arr = clock + probe_leg["duration"]["upper"] + probe_leg["buffer_minutes"]
            if stop.get("kind") == "poi":
                opening = parse_opening_hours(stop.get("opening_hours"))
                if opening is not None and arr < opening[0]:
                    wait_min = opening[0] - arr
                    if prev.get("kind") == "break":
                        prev["visit_minutes"] += wait_min
                    else:
                        wait_note = self._assume(
                            "A-BREAK-WAIT",
                            "timing",
                            "Chèn khoảng nghỉ chờ điểm tham quan đến giờ mở cửa thực tế.",
                        )
                        out.append(
                            {
                                "stop_id": "TEMP",
                                "kind": "break",
                                "location_ref_stop_id": prev["stop_id"],
                                "name": f"Nghỉ chờ mở cửa {stop['name']}",
                                "visit_minutes": wait_min,
                                "assumption_ids": [wait_note],
                                "_coordinates": prev.get("coordinates") or prev.get("_coordinates"),
                                "_location": prev["_location"],
                            }
                        )
                    arr = opening[0]
            clock = arr + stop["visit_minutes"]
            out.append(stop)

        # Re-number stop IDs cleanly and update break references.
        for idx, item in enumerate(out):
            item["stop_id"] = f"D{day}-S{idx + 1}"
            if item.get("kind") == "break" and idx > 0:
                item["location_ref_stop_id"] = out[idx - 1]["stop_id"]
        return out

    def _simulate_day(
        self, day: int, day_pois: list[CatalogPoi], day_start: int
    ) -> tuple[list[dict], list[dict], int | None, int, bool, list[str]]:
        stops = self._day_stops(day, day_pois)
        stops = self._insert_opening_wait_breaks(day, stops, day_start)
        return self._simulate_day_stops(day, stops, day_start)

    def _fits_day_constraints(
        self, end_clock: int | None, travel: int, day_end: int
    ) -> bool:
        max_travel = self.request.constraints.max_daily_travel_minutes
        if travel > max_travel:
            return False
        return not (end_clock is not None and end_clock > day_end)

    def _select_day_pois_adaptively(
        self,
        day: int,
        initial_pois: list[CatalogPoi],
        day_start: int,
        day_end: int,
    ) -> tuple[list[CatalogPoi], list[str]]:
        """Reorder or drop trailing POIs when a day is too dense, without shrinking dwell to 0."""
        if not initial_pois or not self.adaptive_trim:
            return initial_pois, []

        _, _, end_clock, travel, _, _ = self._simulate_day(day, initial_pois, day_start)
        if self._fits_day_constraints(end_clock, travel, day_end):
            return initial_pois, []

        interests = set(self.request.interests)
        # Reorder candidates: keep highest interest match first, tie-break by shorter visit duration
        ordered = sorted(
            initial_pois,
            key=lambda p: (-len(interests & set(p.categories)), p.visit_minutes_range.lower),
        )

        # Try progressively smaller subsets from ordered list down to 1 POI
        for count in range(len(ordered), 0, -1):
            candidate = ordered[:count]
            _, _, cand_clock, cand_travel, _, _ = self._simulate_day(day, candidate, day_start)
            if self._fits_day_constraints(cand_clock, cand_travel, day_end):
                kept_ids = {p.poi_id for p in candidate}
                dropped = [p.poi_id for p in initial_pois if p.poi_id not in kept_ids]
                return candidate, dropped

        # Try each individual POI in case a shorter-dwell POI fits alone
        for poi in sorted(initial_pois, key=lambda p: p.visit_minutes_range.lower):
            candidate = [poi]
            _, _, cand_clock, cand_travel, _, _ = self._simulate_day(day, candidate, day_start)
            if self._fits_day_constraints(cand_clock, cand_travel, day_end):
                dropped = [p.poi_id for p in initial_pois if p.poi_id != poi.poi_id]
                return candidate, dropped

        # Even 1 POI cannot fit (e.g., mandatory intercity legs alone exceed day window).
        # Keep the top POI with its full locked visit duration (never 0) so violations are reported.
        best_single = [ordered[0]]
        dropped = [p.poi_id for p in initial_pois if p.poi_id != ordered[0].poi_id]
        return best_single, dropped

    def _check_day(self, day: int, end_clock: int | None, travel: int, day_end: int) -> None:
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

    def _report_gaps(
        self, missing_legs: list[str], empty_days: list[str], trimmed_pois: list[str]
    ) -> None:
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
        if trimmed_pois:
            self.warnings.append(
                WarningV2(
                    code="POI_TRIMMED_FOR_TIME",
                    message="Đã giảm bớt điểm tham quan để lịch nằm trong khung giờ hoạt động và "
                    "giới hạn di chuyển mà không ép thời gian tham quan về 0 phút.",
                    affected_refs=trimmed_pois,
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
        start = self.request.start_date
        return ItineraryDayV2(
            day_number=day,
            date=start + timedelta(days=day - 1) if start else None,
            stops=[
                Stop(
                    **{k: v for k, v in s.items() if not k.startswith("_") and "time" not in k},
                    arrival_time=to_clock(s["arrival_time"]),
                    departure_time=to_clock(s["departure_time"]),
                )
                for s in stops
            ],
            legs=[
                Leg(
                    **{k: v for k, v in leg.items() if k != "duration" and "time" not in k},
                    duration_minutes_range=leg["duration"],
                    departure_time=to_clock(leg["departure_time"]),
                    arrival_time=to_clock(leg["arrival_time"]),
                )
                for leg in legs
            ],
        )

    def build(self) -> TimelineScheduleResult:
        if not self.ranked_pois:
            self.warnings.append(
                WarningV2(
                    code="NO_POI_FOUND",
                    message="Không tìm thấy địa điểm có nguồn tại điểm đến trong dữ liệu mẫu.",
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
            return TimelineScheduleResult(
                origin=self.origin,
                destination=self.destination,
                same_place=self.same_place,
                transport=self.transport,
                poi_registry=self.poi_registry,
                ranked_pois=[],
                scheduled_pois=[],
                dropped_poi_ids=[],
                days=[],
                travel_minutes_upper=None,
                interest_match=1.0,
                feasibility="unverified",
                status="no_data",
                source_ids=self.source_ids,
                assumptions=list(self.assumptions.values()),
                warnings=self.warnings,
                violations=self.violations,
                unknowns=self.unknowns,
                explanations=self.explanations,
            )

        constraints = self.request.constraints
        day_start = to_minutes(constraints.day_start)
        day_end = to_minutes(constraints.day_end)
        days: list[ItineraryDayV2] = []
        missing_legs: list[str] = []
        empty_days: list[str] = []
        all_travel: list[int | None] = []

        for day in range(1, self.request.days + 1):
            initial_day_pois = self.ranked_pois[day - 1 :: self.request.days]
            day_pois, dropped = self._select_day_pois_adaptively(
                day, initial_day_pois, day_start, day_end
            )
            self.dropped_poi_ids.extend(dropped)
            self.scheduled_pois.extend(day_pois)
            if not day_pois:
                empty_days.append(f"D{day}")

            stops, legs, end_clock, travel, missing_duration, day_missing = self._simulate_day(
                day, day_pois, day_start
            )
            missing_legs.extend(day_missing)
            all_travel.append(None if missing_duration else travel)
            self._check_day(day, end_clock, travel, day_end)
            days.append(self._to_day(day, stops, legs))

        self.travel_minutes_upper = None if None in all_travel else sum(all_travel)
        self._report_gaps(missing_legs, empty_days, self.dropped_poi_ids)

        interests = set(self.request.interests)
        chosen = self.scheduled_pois if days else []
        interest_match = (
            1.0
            if not interests or not chosen
            else round(sum(1 for p in chosen if interests & set(p.categories)) / len(chosen), 3)
        )

        if self.violations:
            feasibility: Literal["feasible", "unverified", "infeasible"] = "infeasible"
        elif self.unknowns or missing_legs:
            feasibility = "unverified"
        else:
            feasibility = "feasible"

        status: Literal["complete", "partial", "no_data"] = (
            "partial" if missing_legs or empty_days else "complete"
        )

        return TimelineScheduleResult(
            origin=self.origin,
            destination=self.destination,
            same_place=self.same_place,
            transport=self.transport,
            poi_registry=self.poi_registry,
            ranked_pois=self.ranked_pois,
            scheduled_pois=self.scheduled_pois,
            dropped_poi_ids=self.dropped_poi_ids,
            days=days,
            travel_minutes_upper=self.travel_minutes_upper,
            interest_match=interest_match,
            feasibility=feasibility,
            status=status,
            source_ids=self.source_ids,
            assumptions=list(self.assumptions.values()),
            warnings=self.warnings,
            violations=self.violations,
            unknowns=self.unknowns,
            explanations=self.explanations,
        )

    def build_from_day_specs(
        self, day_specs: list[list[PlannedPoiSpec]]
    ) -> TimelineScheduleResult:
        """Build a TimelineScheduleResult directly from explicit per-day PlannedPoiSpec lists."""
        if not self.ranked_pois:
            return self.build()

        constraints = self.request.constraints
        day_start = to_minutes(constraints.day_start)
        day_end = to_minutes(constraints.day_end)
        total_days = min(5, max(1, len(day_specs))) if day_specs else self.request.days
        normalized_specs = day_specs[:5] if day_specs else [[] for _ in range(self.request.days)]

        days: list[ItineraryDayV2] = []
        missing_legs: list[str] = []
        empty_days: list[str] = []
        all_travel: list[int | None] = []
        scheduled_ids: set[str] = set()

        for day in range(1, total_days + 1):
            specs_for_day = normalized_specs[day - 1]
            if not specs_for_day:
                empty_days.append(f"D{day}")
            for spec in specs_for_day:
                if spec.catalog_poi is not None:
                    self.scheduled_pois.append(spec.catalog_poi)
                    scheduled_ids.add(spec.catalog_poi.poi_id)

            stops = self._day_stops_from_specs(day, total_days, specs_for_day)
            stops, legs, end_clock, travel, missing_duration, day_missing = (
                self._simulate_day_stops(day, stops, day_start)
            )
            missing_legs.extend(day_missing)
            all_travel.append(None if missing_duration else travel)
            self._check_day(day, end_clock, travel, day_end)
            days.append(self._to_day(day, stops, legs))

        self.dropped_poi_ids = [
            p.poi_id for p in self.ranked_pois if p.poi_id not in scheduled_ids
        ]
        self.travel_minutes_upper = None if None in all_travel else sum(all_travel)
        self._report_gaps(missing_legs, empty_days, [])

        interests = set(self.request.interests)
        chosen = self.scheduled_pois if days else []
        interest_match = (
            1.0
            if not interests or not chosen
            else round(sum(1 for p in chosen if interests & set(p.categories)) / len(chosen), 3)
        )

        if self.violations:
            feasibility: Literal["feasible", "unverified", "infeasible"] = "infeasible"
        elif self.unknowns or missing_legs:
            feasibility = "unverified"
        else:
            feasibility = "feasible"

        status: Literal["complete", "partial", "no_data"] = (
            "partial" if missing_legs or empty_days else "complete"
        )

        return TimelineScheduleResult(
            origin=self.origin,
            destination=self.destination,
            same_place=self.same_place,
            transport=self.transport,
            poi_registry=self.poi_registry,
            ranked_pois=self.ranked_pois,
            scheduled_pois=self.scheduled_pois,
            dropped_poi_ids=self.dropped_poi_ids,
            days=days,
            travel_minutes_upper=self.travel_minutes_upper,
            interest_match=interest_match,
            feasibility=feasibility,
            status=status,
            source_ids=self.source_ids,
            assumptions=list(self.assumptions.values()),
            warnings=self.warnings,
            violations=self.violations,
            unknowns=self.unknowns,
            explanations=self.explanations,
        )


class TimelineValidator:
    """Independent deterministic validator for itinerary timelines (docs/srs/trip-domain-v1.md)."""

    def validate(
        self,
        request: PlanRequestV2,
        resolved_locations: ResolvedLocationsV2,
        days: list[ItineraryDayV2],
        *,
        poi_registry: dict[str, MinuteRange] | None = None,
    ) -> TimelineValidationResult:
        """Check hard timeline invariants: anchors, locked dwell ranges, breaks, clocks, caps."""
        violations: list[Violation] = []
        unknowns: list[UnknownRequirement] = []

        if not days:
            unknowns.append(
                UnknownRequirement(
                    code="NO_POI_EVIDENCE",
                    affected_refs=[resolved_locations.destination.place_id],
                    requirement="Ít nhất một POI có nguồn tại điểm đến.",
                    message="Không có POI để lập lịch.",
                )
            )
            return TimelineValidationResult(
                feasibility="unverified",
                violations=violations,
                unknowns=unknowns,
                travel_minutes_upper=None,
            )

        if len(days) != request.days:
            violations.append(
                Violation(
                    code="DAY_COUNT_MISMATCH",
                    affected_refs=[f"D{d.day_number}" for d in days],
                    observed={"scheduled_days": len(days)},
                    limit={"requested_days": request.days},
                    message=f"Số ngày trong lịch ({len(days)}) khác số ngày yêu cầu "
                    f"({request.days}).",
                )
            )

        origin_id = resolved_locations.origin.place_id
        dest_id = resolved_locations.destination.place_id
        first_stop = days[0].stops[0] if days[0].stops else None
        if first_stop is None or first_stop.kind != "origin_anchor" or (
            first_stop.place_id != origin_id
        ):
            violations.append(
                Violation(
                    code="ORIGIN_ANCHOR_MISSING",
                    affected_refs=["D1"],
                    observed={"first_stop_kind": first_stop.kind if first_stop else None},
                    limit={"expected_place_id": origin_id},
                    message="Ngày 1 phải bắt đầu tại điểm xuất phát (origin_anchor).",
                )
            )

        last_day = days[-1]
        last_stop = last_day.stops[-1] if last_day.stops else None
        if request.trip_type == "round_trip":
            if last_stop is None or last_stop.kind != "origin_anchor" or (
                last_stop.place_id != origin_id
            ):
                violations.append(
                    Violation(
                        code="RETURN_ANCHOR_MISSING",
                        affected_refs=[f"D{last_day.day_number}"],
                        observed={"last_stop_kind": last_stop.kind if last_stop else None},
                        limit={"expected_place_id": origin_id, "trip_type": "round_trip"},
                        message="Chuyến khứ hồi phải có chặng về kết thúc tại điểm xuất phát.",
                    )
                )
        else:
            if last_stop is None or last_stop.kind != "destination_anchor" or (
                last_stop.place_id != dest_id
            ):
                violations.append(
                    Violation(
                        code="DESTINATION_ANCHOR_MISSING",
                        affected_refs=[f"D{last_day.day_number}"],
                        observed={"last_stop_kind": last_stop.kind if last_stop else None},
                        limit={"expected_place_id": dest_id, "trip_type": "one_way"},
                        message="Chuyến một chiều phải kết thúc tại khu vực điểm đến.",
                    )
                )

        # Check overnight stay_area_anchor continuity across consecutive days
        for prev_day, next_day in pairwise(days):
            prev_end = prev_day.stops[-1] if prev_day.stops else None
            next_start = next_day.stops[0] if next_day.stops else None
            if (
                prev_end is None
                or next_start is None
                or prev_end.kind != "stay_area_anchor"
                or next_start.kind != "stay_area_anchor"
                or prev_end.place_id != next_start.place_id
            ):
                violations.append(
                    Violation(
                        code="STAY_ANCHOR_DISCONTINUITY",
                        affected_refs=[f"D{prev_day.day_number}", f"D{next_day.day_number}"],
                        observed={
                            "prev_end_place": prev_end.place_id if prev_end else None,
                            "next_start_place": next_start.place_id if next_start else None,
                        },
                        limit={"require_matching_stay_area_anchor": True},
                        message=f"Điểm lưu trú cuối ngày {prev_day.day_number} và đầu ngày "
                        f"{next_day.day_number} không liên tục.",
                    )
                )

        seen_stop_ids: set[str] = set()
        day_start_min = to_minutes(request.constraints.day_start)
        day_end_min = to_minutes(request.constraints.day_end)
        max_travel = request.constraints.max_daily_travel_minutes
        min_break = request.constraints.min_break_minutes_per_day
        missing_legs: list[str] = []
        all_day_travel: list[int | None] = []

        for day in days:
            day_ref = f"D{day.day_number}"
            stop_map = {s.stop_id: s for s in day.stops}
            for s in day.stops:
                if s.stop_id in seen_stop_ids:
                    violations.append(
                        Violation(
                            code="STOP_ID_DUPLICATE",
                            affected_refs=[s.stop_id],
                            observed={"stop_id": s.stop_id},
                            limit={"unique": True},
                            message=f"Trùng mã điểm dừng {s.stop_id}.",
                        )
                    )
                seen_stop_ids.add(s.stop_id)

                if s.kind == "poi":
                    if poi_registry and s.poi_id in poi_registry:
                        locked = poi_registry[s.poi_id]
                        if s.visit_minutes_range != locked:
                            violations.append(
                                Violation(
                                    code="POI_VISIT_RANGE_CHANGED",
                                    affected_refs=[s.stop_id],
                                    observed={
                                        "range": s.visit_minutes_range.model_dump()
                                        if s.visit_minutes_range
                                        else None
                                    },
                                    limit={"locked_range": locked.model_dump()},
                                    message=f"Khoảng thời gian tham quan đã khóa của {s.stop_id} "
                                    "bị thay đổi.",
                                )
                            )
                    rng = s.visit_minutes_range
                    if rng is None or s.visit_minutes < 1 or not (
                        rng.lower <= s.visit_minutes <= rng.upper
                    ):
                        violations.append(
                            Violation(
                                code="POI_VISIT_DURATION_OUT_OF_RANGE",
                                affected_refs=[s.stop_id],
                                observed={"visit_minutes": s.visit_minutes},
                                limit=rng.model_dump() if rng else {"min": 1},
                                message=f"Thời lượng tham quan tại {s.stop_id} nằm ngoài khoảng "
                                "cho phép hoặc bị ép về 0.",
                            )
                        )

                if s.arrival_time is not None and s.departure_time is not None:
                    arr_m = to_minutes(s.arrival_time)
                    dep_m = to_minutes(s.departure_time)
                    if dep_m != arr_m + s.visit_minutes:
                        violations.append(
                            Violation(
                                code="CLOCK_OVERLAP_OR_GAP",
                                affected_refs=[s.stop_id],
                                observed={
                                    "arrival_time": s.arrival_time,
                                    "departure_time": s.departure_time,
                                    "visit_minutes": s.visit_minutes,
                                },
                                limit={"expected_departure": to_clock(arr_m + s.visit_minutes)},
                                message=f"Giờ đến và giờ rời của {s.stop_id} không khớp thời "
                                "lượng tham quan.",
                            )
                        )
                    if s.kind == "poi" and s.opening_hours:
                        opening = parse_opening_hours(s.opening_hours)
                        if opening is not None:
                            open_m, close_m = opening
                            if arr_m < open_m or dep_m > close_m:
                                violations.append(
                                    Violation(
                                        code="POI_OUTSIDE_OPENING_HOURS",
                                        affected_refs=[s.stop_id],
                                        observed={
                                            "arrival_time": s.arrival_time,
                                            "departure_time": s.departure_time,
                                        },
                                        limit={"opening_hours": s.opening_hours},
                                        message=(
                                            f"Điểm tham quan {s.stop_id} nằm ngoài giờ mở cửa "
                                            f"({s.opening_hours})."
                                        ),
                                    )
                                )

            # Check break references and minimum daily break
            has_pois = any(s.kind == "poi" for s in day.stops)
            break_total = sum(s.visit_minutes for s in day.stops if s.kind == "break")
            if has_pois and break_total < min_break:
                violations.append(
                    Violation(
                        code="DAILY_BREAK_MINIMUM_UNMET",
                        affected_refs=[day_ref],
                        observed={"break_minutes": break_total},
                        limit={"min_break_minutes_per_day": min_break},
                        message=f"Tổng thời gian nghỉ ngày {day.day_number} chưa đạt mức tối "
                        f"thiểu {min_break} phút.",
                    )
                )
            for idx, s in enumerate(day.stops):
                if s.kind == "break":
                    prev_stop = day.stops[idx - 1] if idx > 0 else None
                    if (
                        prev_stop is None
                        or prev_stop.kind == "break"
                        or s.location_ref_stop_id != prev_stop.stop_id
                    ):
                        violations.append(
                            Violation(
                                code="BREAK_REFERENCE_INVALID",
                                affected_refs=[s.stop_id],
                                observed={"location_ref_stop_id": s.location_ref_stop_id},
                                limit={
                                    "expected_ref": prev_stop.stop_id if prev_stop else None
                                },
                                message=f"Điểm nghỉ {s.stop_id} phải tham chiếu điểm dừng ngay "
                                "trước đó trong cùng ngày.",
                            )
                        )

            # Check leg sequence and conservative clock propagation
            expected_pairs = [(a.stop_id, b.stop_id) for a, b in pairwise(day.stops)]
            actual_pairs = [(leg.from_stop_id, leg.to_stop_id) for leg in day.legs]
            if actual_pairs != expected_pairs:
                violations.append(
                    Violation(
                        code="LEG_SEQUENCE_INVALID",
                        affected_refs=[day_ref],
                        observed={"leg_pairs": actual_pairs},
                        limit={"expected_pairs": expected_pairs},
                        message=f"Chuỗi chặng di chuyển của ngày {day.day_number} không khớp thứ "
                        "tự các điểm dừng.",
                    )
                )

            day_travel = 0
            day_missing = False
            expected_clock: int | None = day_start_min
            for leg in day.legs:
                to_stop = stop_map.get(leg.to_stop_id)
                if leg.route_support == "unavailable" or leg.duration_minutes_range is None:
                    missing_legs.append(leg.leg_id)
                    day_missing = True
                    expected_clock = None
                    if leg.arrival_time is not None or (
                        to_stop is not None and to_stop.arrival_time is not None
                    ):
                        violations.append(
                            Violation(
                                code="CLOCK_OVERLAP_OR_GAP",
                                affected_refs=[leg.leg_id],
                                observed={"arrival_time": leg.arrival_time},
                                limit={"expected": None},
                                message=f"Chặng {leg.leg_id} chưa có thời gian di chuyển nhưng "
                                "vẫn gán giờ đến cụ thể.",
                            )
                        )
                else:
                    step = leg.duration_minutes_range.upper + leg.buffer_minutes
                    day_travel += step
                    if expected_clock is not None:
                        if leg.departure_time != to_clock(expected_clock):
                            violations.append(
                                Violation(
                                    code="CLOCK_OVERLAP_OR_GAP",
                                    affected_refs=[leg.leg_id],
                                    observed={"departure_time": leg.departure_time},
                                    limit={"expected_departure": to_clock(expected_clock)},
                                    message=f"Giờ xuất phát của chặng {leg.leg_id} bị lệch.",
                                )
                            )
                        expected_clock += step
                        expected_arr = to_clock(expected_clock)
                        if leg.arrival_time != expected_arr or (
                            to_stop is not None and to_stop.arrival_time != expected_arr
                        ):
                            violations.append(
                                Violation(
                                    code="CLOCK_OVERLAP_OR_GAP",
                                    affected_refs=[leg.leg_id],
                                    observed={"arrival_time": leg.arrival_time},
                                    limit={"expected_arrival": expected_arr},
                                    message=f"Giờ đến của chặng {leg.leg_id} không tuân thủ "
                                    "quy tắc departure + upper + buffer.",
                                )
                            )
                        if to_stop is not None:
                            expected_clock += to_stop.visit_minutes

            if expected_clock is not None and expected_clock > day_end_min:
                violations.append(
                    Violation(
                        code="DAY_WINDOW_EXCEEDED",
                        affected_refs=[day_ref],
                        observed={"end_time_minutes": expected_clock},
                        limit={"day_end": request.constraints.day_end},
                        message=f"Ngày {day.day_number} kết thúc sau "
                        f"{request.constraints.day_end}.",
                    )
                )
            if day_travel > max_travel:
                violations.append(
                    Violation(
                        code="DAILY_TRAVEL_CAP_EXCEEDED",
                        affected_refs=[day_ref],
                        observed={"known_travel_minutes_upper": day_travel},
                        limit={"max_daily_travel_minutes": max_travel},
                        message=f"Các chặng đã có dữ liệu của ngày {day.day_number} vượt giới "
                        "hạn di chuyển theo cận trên.",
                    )
                )
            all_day_travel.append(None if day_missing else day_travel)

        if missing_legs:
            unknowns.append(
                UnknownRequirement(
                    code="ROUTE_DURATION_MISSING",
                    affected_refs=missing_legs,
                    requirement="Thời gian chặng theo đúng phương tiện đã chọn.",
                    message="Không lấy thời gian ô tô thay cho phương tiện khác.",
                )
            )

        travel_upper = None if None in all_day_travel else sum(all_day_travel)
        if violations:
            feasibility: Literal["feasible", "unverified", "infeasible"] = "infeasible"
        elif unknowns:
            feasibility = "unverified"
        else:
            feasibility = "feasible"

        return TimelineValidationResult(
            feasibility=feasibility,
            violations=violations,
            unknowns=unknowns,
            travel_minutes_upper=travel_upper,
        )

    def to_validation_report(
        self,
        candidate_id: str,
        validation_result: TimelineValidationResult,
        *,
        interest_match: float = 1.0,
        budget_upper_vnd: int | None = None,
    ) -> ValidationReport:
        """Convert TimelineValidationResult into the API v2 ValidationReport contract."""
        return ValidationReport(
            candidate_id=candidate_id,
            feasibility=validation_result.feasibility,
            violations=validation_result.violations,
            unknowns=validation_result.unknowns,
            soft_score=SoftScore(
                interest_match=round(interest_match, 3),
                travel_minutes_upper=validation_result.travel_minutes_upper,
                budget_upper_vnd=budget_upper_vnd,
            ),
        )


REPAIR_INVARIANT_CODES = frozenset(
    {
        "DAY_COUNT_MISMATCH",
        "ORIGIN_ANCHOR_MISSING",
        "RETURN_ANCHOR_MISSING",
        "DESTINATION_ANCHOR_MISSING",
        "STAY_ANCHOR_DISCONTINUITY",
        "STOP_ID_DUPLICATE",
        "POI_VISIT_RANGE_CHANGED",
        "POI_VISIT_DURATION_OUT_OF_RANGE",
        "POI_OUTSIDE_OPENING_HOURS",
        "CLOCK_OVERLAP_OR_GAP",
        "LEG_SEQUENCE_INVALID",
        "BREAK_REFERENCE_INVALID",
        "DAILY_BREAK_MINIMUM_UNMET",
    }
)


def check_repair_invariants(
    request: PlanRequestV2,
    resolved_locations: ResolvedLocationsV2,
    days: list[ItineraryDayV2],
    *,
    poi_registry: dict[str, MinuteRange] | None = None,
) -> RepairInvariantsResult:
    """Verify hard repair invariants (SCRUM-28):

    1. Preserves requested day count within 1..5.
    2. Preserves round-trip / one-way and overnight stay anchors.
    3. Respects POI opening hours when provided.
    4. Keeps every POI dwell strictly positive (`min_dwell_min > 0`) inside locked `poi_registry`.
    5. Produces zero timeline overlaps (`CLOCK_OVERLAP_OR_GAP`) or broken leg/break references.
    """
    validation = TimelineValidator().validate(
        request,
        resolved_locations,
        days,
        poi_registry=poi_registry,
    )
    invariant_violations = [
        v for v in validation.violations if v.code in REPAIR_INVARIANT_CODES
    ]
    codes = tuple(dict.fromkeys(v.code for v in invariant_violations))
    return RepairInvariantsResult(
        passed=not invariant_violations,
        violated_codes=codes,
        violations=invariant_violations,
    )
