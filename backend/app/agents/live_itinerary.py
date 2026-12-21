"""Bounded, deterministic live route improvements. All changes require an independent verdict."""

from __future__ import annotations

from collections.abc import Callable
from itertools import pairwise, permutations
from math import dist
from typing import TYPE_CHECKING

from app.agents.preference_interpreter import matches
from app.core.budget import current_budget
from app.core.catalog_v2 import CatalogPoi
from app.core.errors import ApiError
from app.core.timeline_v2 import (
    ACTIVITY_WINDOWS,
    PACE_TARGETS,
    DayScheduler,
    PlannedPoiSpec,
    TimelineScheduleResult,
    parse_opening_hours,
    recommended_live_visit_minutes,
    to_minutes,
)
from app.core.vn_transport_hubs import CAI_RANG_MARKET_ID, CAI_RANG_PEAK_END, CAI_RANG_PEAK_START
from app.models.contracts_v2 import PlanRequestV2, WarningV2

if TYPE_CHECKING:
    from app.agents.coordinator_v2 import EvaluatedCandidate, POISelectionBundle, ResourceLedgerV2


def _market_in_peak(schedule: TimelineScheduleResult) -> bool:
    return any(
        stop.poi_id == CAI_RANG_MARKET_ID and stop.arrival_time is not None
        and CAI_RANG_PEAK_START <= stop.arrival_time <= CAI_RANG_PEAK_END
        for day in schedule.days for stop in day.stops
    )


def _window(poi: CatalogPoi, slot: str) -> bool:
    hours = parse_opening_hours(poi.opening_hours)
    if not hours:
        return False
    start, end = ACTIVITY_WINDOWS[slot]
    return min(hours[1], end) - max(hours[0], start) >= poi.visit_minutes_range.lower


def _spec(poi: CatalogPoi, slot: str, duration: int) -> PlannedPoiSpec:
    rng = poi.visit_minutes_range
    resolved_duration = (
        recommended_live_visit_minutes(poi)
        if slot == "visit" and duration <= 0
        else min(rng.upper, max(rng.lower, duration))
    )
    return PlannedPoiSpec(
        poi.poi_id,
        poi,
        resolved_duration,
        purpose=poi.dining or slot,
        meal_slot=slot if poi.dining == "meal" else None,
    )


def _distance(poi, a, b):
    # Cheap proximity filter only. The actual schedule uses directed provider routes.
    return dist(a, poi.coordinates) + dist(poi.coordinates, b) - dist(a, b)


def _cluster(day: list[PlannedPoiSpec], center) -> list[PlannedPoiSpec]:
    """Try just the shortest geographic ordering of at most five daytime sights."""
    if not center or not 3 <= len(day) <= 5:
        return day

    def length(order):
        path = [center, *(s.catalog_poi.coordinates for s in order), center]
        return sum(dist(a, b) for a, b in pairwise(path))

    closest = min(permutations(day), key=length)
    return list(closest) if length(closest) < 0.9 * length(day) else day


def restore_day_specs(request: PlanRequestV2, bundle: POISelectionBundle):
    """Rebuild a requested edit using current facts, never client prices or coordinates."""
    assert request.extra_activity
    index = {p.poi_id: p for p in [*bundle.ranked_pois, *bundle.dining]}
    used = set()
    days = []
    for saved in request.extra_activity.baseline:
        day = []
        meals = set()
        for stop in saved:
            p = index.get(stop.poi_id)
            if (
                p is None or stop.poi_id in used
                or not p.visit_minutes_range.lower <= stop.visit_minutes <= p.visit_minutes_range.upper
                or (p.dining or "visit") != ("visit" if stop.purpose == "evening" else stop.purpose)
                or bool(stop.meal_slot) != (p.dining == "meal")
                or stop.meal_slot in meals
            ):
                raise ApiError(422, "INVALID_INPUT", "Lịch cũ không còn khớp với dữ liệu hiện tại.")
            if stop.meal_slot:
                meals.add(stop.meal_slot)
            used.add(p.poi_id)
            day.append(_spec(p, stop.meal_slot or stop.purpose, stop.visit_minutes))
        if len(meals) > request.cost_preferences.meals_per_person_per_day:
            raise ApiError(422, "INVALID_INPUT", "Số bữa trong ngày vượt mức đã chọn.")
        days.append(day)
    return days


def restore_schedule(request: PlanRequestV2, bundle: POISelectionBundle) -> TimelineScheduleResult:
    return DayScheduler(bundle.catalog, adaptive_trim=False).schedule_day_plan(
        request, origin=bundle.origin, destination=bundle.destination, transport=bundle.transport,
        ranked_pois=[*bundle.ranked_pois, *bundle.dining], poi_registry=bundle.poi_registry,
        day_specs=restore_day_specs(request, bundle),
    )


def improve_live(
    request: PlanRequestV2,
    bundle: POISelectionBundle,
    initial: EvaluatedCandidate,
    evaluate: Callable[[TimelineScheduleResult], EvaluatedCandidate],
    ledger: ResourceLedgerV2,
) -> EvaluatedCandidate:
    """Try insertions in priority order, always reverting to the last validated itinerary."""
    if not bundle.catalog:
        return initial
    base = initial.schedule_result
    violations = initial.outcome.report.violations
    errors = {v.code for v in violations}
    # A late market visit can run past closing. Only attempt a new, independently
    # validated ordering when this specific visit is the sole rejected stop.
    market_ids = {s.stop_id for d in base.days for s in d.stops if s.poi_id == CAI_RANG_MARKET_ID}
    retry_market = errors == {"POI_OUTSIDE_OPENING_HOURS"} and all(
        v.affected_refs and set(v.affected_refs) <= market_ids for v in violations
    )
    if not retry_market and (
        initial.outcome.rejected_from_candidates
        or errors - {"BUDGET_EXCEEDED", "DAY_WINDOW_EXCEEDED", "DAILY_TRAVEL_CAP_EXCEEDED"}
    ):
        return initial
    by_id = {p.poi_id: p for p in bundle.ranked_pois}
    if request.extra_activity:
        by_id.update({p.poi_id: p for p in bundle.dining})
    if len(base.days) != request.days or any(
        s.poi_id not in by_id for d in base.days for s in d.stops if s.kind == "poi"
    ):
        return initial
    days = [
        [_spec(by_id[s.poi_id], "visit", s.visit_minutes) for s in d.stops if s.kind == "poi"]
        for d in base.days
    ]
    if request.extra_activity:
        days = restore_day_specs(request, bundle)
    if not all(days):
        return initial
    low, high = PACE_TARGETS[request.pace]
    scheduler = DayScheduler(bundle.catalog, max_pois_per_day=high, adaptive_trim=False)
    budget = current_budget()
    http_cap = min(ledger.limits.external_http_calls, budget.limits.external_http_calls)
    matrix = budget.cache.get("matrix_profile")
    intent = bundle.interpretation.intent
    extra = request.extra_activity
    attempts = 0
    seen: set[tuple] = set()
    best = initial
    end = to_minutes(request.constraints.day_end)
    center = bundle.destination.coordinates
    long_trip = request.days >= 3
    returning_idx = request.days - 1 if request.trip_type == "round_trip" else -1
    meal_cap = request.cost_preferences.meals_per_person_per_day
    limited = False

    def finish_plan() -> EvaluatedCandidate:
        if long_trip and limited and not request.extra_activity:
            short_days = [
                f"D{d.day_number}" for d in best.schedule_result.days
                if not any(s.meal_slot == "lunch" for s in d.stops)
                or (d.stops[-1].arrival_time or "23:59") < "15:00"
                or (d.day_number < request.days and end >= 1110
                    and request.cost_preferences.meals_per_person_per_day >= 2
                    and not any(s.meal_slot == "dinner" for s in d.stops))
            ]
            if short_days:
                best.warnings.append(WarningV2(
                    code="LIMITED_ROUTE_COVERAGE",
                    message="Chưa đủ dữ liệu đường đi để xếp thêm điểm hoặc bữa ăn cho một số ngày.",
                    affected_refs=short_days,
                ))
        return best

    def trial(
        proposed: list[list[PlannedPoiSpec]],
        *,
        shorter=False,
        require_peak=False,
        max_budget_vnd: int | None = None,
    ) -> bool:
        nonlocal attempts, best, days, limited
        if (
            attempts >= (80 if matrix else 24)
            or budget.remaining_seconds() < 6
            or ledger.total_http_calls() + (2 if long_trip else 3) > http_cap
        ):
            limited = True
            return False
        key = tuple(tuple((s.poi_id, s.purpose, s.meal_slot, s.visit_minutes) for s in d)
                    for d in proposed)
        if key in seen:
            return False
        seen.add(key)
        attempts += 1
        result = scheduler.schedule_day_plan(
            request,
            origin=bundle.origin,
            destination=bundle.destination,
            transport=base.transport,
            ranked_pois=[*bundle.ranked_pois, *bundle.dining],
            poi_registry=bundle.poi_registry,
            day_specs=proposed,
        )
        # A breakfast or a route reorder must not undo a good market arrival.
        if (require_peak or _market_in_peak(best.schedule_result)) and not _market_in_peak(result):
            return False
        result.warnings.extend(w for w in base.warnings if w.code.startswith(("MODEL_", "LLM_")))
        candidate = evaluate(result)
        if (
            candidate.outcome.report.feasibility != "feasible"
            or candidate.outcome.rejected_from_candidates
            or candidate.outcome.status != "complete"
        ):
            return False
        if max_budget_vnd is not None:
            cand_total = candidate.budget_result.budget.total_range_vnd
            if cand_total is not None and cand_total.upper > max_budget_vnd:
                return False
        if shorter:
            old = best.schedule_result.travel_minutes_upper
            if (
                old is None
                or result.travel_minutes_upper is None
                or result.travel_minutes_upper >= old
            ):
                return False
        days = proposed
        best = candidate
        return True

    def prefer_market_morning() -> None:
        """Use actual directed journey times, without overriding either departure setting."""
        market = by_id.get(CAI_RANG_MARKET_ID)
        if (
            not market or market.preference_score < 0 or _market_in_peak(best.schedule_result)
            or request.constraints.day_start >= CAI_RANG_PEAK_END
        ):
            return
        current = next(
            ((i, j) for i, day in enumerate(days) for j, s in enumerate(day)
             if s.poi_id == market.poi_id), None,
        )
        # Do not spend sparse routing calls on an unsolicited extra.
        if current is None and (
            not matrix or not set(market.categories).intersection(request.interests)
            or ("matrix", matrix, center, market.coordinates) not in budget.cache
            or ("matrix", matrix, market.coordinates, center) not in budget.cache
        ):
            return
        for i in range(0 if base.same_place else 1, len(days)):
            if intent and intent.on_day and matches(market, intent.activity) and i + 1 != intent.on_day:
                continue
            proposal = [day.copy() for day in days]
            if current is None:
                if len(proposal[i]) >= high:
                    continue
                proposal[i].insert(0, _spec(market, "visit", 0))
            else:
                old_day, old_index = current
                if (old_day, old_index) == (i, 0):
                    continue
                # Exchange stops rather than emptying a day or dropping a selected sight.
                proposal[i][0], proposal[old_day][old_index] = (
                    proposal[old_day][old_index], proposal[i][0],
                )
            if trial(proposal, require_peak=True):
                return

    def evening_reserve_vnd(day_idx: int, slot: str, leg_upper: int) -> int:
        """Reserve local transport budget for unscheduled dinners and evening walks."""
        if leg_upper <= 0 or slot not in ("visit", "cafe"):
            return 0
        if slot == "visit":
            stop_time = best.schedule_result.days[day_idx].stops[-1].arrival_time
            day_finish = to_minutes(stop_time) if stop_time else end
            day_sights = sum(s.purpose in ("visit", "evening") for s in days[day_idx])
            if long_trip and not (
                day_idx == returning_idx
                or day_finish >= 885
                or (day_sights >= 2 and day_finish >= 855)
            ):
                return 0
        has_dinner_venue = any(
            p.dining == "meal" and _window(p, "dinner") and p.preference_score >= 0
            for p in bundle.dining
        )
        missing_dinners = (
            sum(
                1
                for d in range(request.days)
                if d != returning_idx
                and end >= 1110
                and sum(bool(s.meal_slot) for s in days[d]) < meal_cap
                and not any(s.meal_slot == "dinner" for s in days[d])
            )
            if has_dinner_venue
            else 0
        )
        used_ids = {s.poi_id for day in days for s in day}
        has_evening_venue = any(
            _window(p, "evening")
            and (parse_opening_hours(p.opening_hours) or (0, 0))[1] >= 1200
            and p.preference_score >= 0
            and p.poi_id not in used_ids
            for p in bundle.ranked_pois
        )
        missing_evening = (
            1
            if (
                end >= 1140
                and has_evening_venue
                and any(
                    d != returning_idx and not any(s.purpose == "evening" for s in days[d])
                    for d in range(request.days)
                )
            )
            else 0
        )
        return (missing_dinners + missing_evening) * leg_upper

    def insert(
        i: int, slot: str, at: int, minutes: int, theme: str | None = None,
        *, batch: dict[int, list[PlannedPoiSpec]] | None = None,
    ) -> bool:
        summary = best.budget_result.budget
        total = summary.total_range_vnd
        local = next((q for q in summary.items if q.cost_id == "C-LOCAL"), None)
        leg_upper = (
            local.unit_price_range_vnd.upper
            if (local and local.unit == "group_leg" and local.unit_price_range_vnd)
            else 0
        )
        reserve = evening_reserve_vnd(i, slot, leg_upper)
        budget_cap = max(0, request.budget_vnd - reserve) if reserve > 0 else request.budget_vnd
        if total and leg_upper and total.upper + leg_upper > budget_cap:
            return False
        specs = days[i]
        used = {s.poi_id for day in days for s in day}
        if batch is not None:
            used.update(s.poi_id for day in batch.values() for s in day)
        used.update(s.poi_id for j, s in pending.items() if j != i or slot != "evening")
        before = specs[at - 1].catalog_poi.coordinates if at else center
        after = specs[at].catalog_poi.coordinates if at < len(specs) else center
        pool = bundle.dining if slot not in ("visit", "evening") else bundle.ranked_pois
        timed_wish = intent and intent.on_day and intent.activity != "none"
        options = [
            p
            for p in pool
            if p.poi_id not in used
            and (not p.dining or p.dining == ("cafe" if slot == "cafe" else "meal"))
            and p.preference_score >= 0
            and (not theme or matches(p, theme))
            and p.coordinates
            and (not timed_wish or i + 1 == intent.on_day or not matches(p, intent.activity))
            and (slot == "visit" or _window(p, slot))
            and (slot != "visit" or not p.opening_hours
                 or (parse_opening_hours(p.opening_hours) or (0, 0))[0] < 960)
        ]
        if not options or not before or not after:
            return False

        def priority(p):
            travel = 0
            covered = matrix and all(
                ("matrix", matrix, a, b) in budget.cache
                for a, b in ((before, p.coordinates), (p.coordinates, after))
            )
            if covered:
                travel = sum(budget.cache["matrix", matrix, a, b].duration_minutes.upper
                             for a, b in ((before, p.coordinates), (p.coordinates, after)))
            return (
                not covered,
                slot == "evening" and i in pending and p.poi_id != pending[i].poi_id,
                -p.preference_score,
                bool(slot == "visit" and _window(p, "evening") and matrix),
                travel,
                int(_distance(p, before, after) * 100),
                -len(set(p.categories).intersection(request.interests)),
                p.poi_id not in base.preferred_extras,
                _distance(p, before, after),
            )

        candidate_limit = 6 if matrix else (4 if reserve > 0 else 2)
        for poi in sorted(options, key=priority)[:candidate_limit]:
            revised = [*specs[:at], _spec(poi, slot, minutes), *specs[at:]]
            if batch is not None:
                batch[i] = revised
                return True
            if trial(
                [*days[:i], revised, *days[i + 1 :]],
                max_budget_vnd=(budget_cap if reserve > 0 else None),
            ):
                return True
        return False

    def share_stops() -> None:
        """Give each day a turn before spending the next round on optional extras."""
        returning = request.days - 1 if request.trip_type == "round_trip" else -1
        slow = bool(intent and intent.afternoon == "slow")
        meal_cap = request.cost_preferences.meals_per_person_per_day
        ret_min = 150
        if returning >= 0:
            ret_legs = [leg for leg in base.days[returning].legs if leg.scope == "intercity"]
            if ret_legs and ret_legs[-1].duration_minutes_range is not None:
                ret_min = (
                    ret_legs[-1].duration_minutes_range.upper + ret_legs[-1].buffer_minutes
                )
        return_target = (
            3
            if (
                not slow
                and request.pace != "relaxed"
                and end >= 1080
                and end - ret_min >= 780
            )
            else 2
        )

        def finish(i):
            time = best.schedule_result.days[i].stops[-1].arrival_time
            return to_minutes(time) if time else end

        def order():
            return sorted(range(request.days), key=finish)

        def sights(i):
            return sum(s.purpose in ("visit", "evening") for s in days[i])

        def meal_room(i):
            return sum(bool(s.meal_slot) for s in days[i]) < meal_cap

        def target(i):
            if i == returning:
                return return_target
            if slow or request.pace == "relaxed":
                return low
            return max(2, low - 1) if i == 0 and not base.same_place else high

        def try_insert_lunch(i: int, batch=None) -> bool:
            if (
                not meal_room(i)
                or any(s.meal_slot == "lunch" for s in days[i])
                or end < 735
            ):
                return False
            if i == returning and end - ret_min < 750:
                return False
            visits = [s for s in best.schedule_result.days[i].stops if s.kind == "poi"]
            boundary = next(
                (
                    n + 1
                    for n, s in enumerate(visits)
                    if s.departure_time and to_minutes(s.departure_time) >= 645
                ),
                len(visits),
            )
            positions: list[int] = []
            for pos in (boundary, max(0, boundary - 1), len(visits)):
                if pos not in positions:
                    positions.append(pos)
            durations = (75, 60) if request.pace != "intensive" else (60,)
            for pos in positions:
                for dur in durations:
                    if insert(i, "lunch", pos, dur, batch=batch):
                        return True
            return False

        # Try a day-specific wish before optional visits consume its time window.
        if intent and intent.on_day and intent.activity not in ("none", "coffee", "local_food"):
            i = intent.on_day - 1
            if (
                intent.period in ("morning", "any") and sights(i) < high
                and not any(matches(s.catalog_poi, intent.activity) for s in days[i])
            ):
                insert(i, "visit", 0, 0, theme=intent.activity)

        def add_sight(i: int, batch=None) -> bool:
            # Use idle time before a meal rather than stacking every new visit after it.
            stops = best.schedule_result.days[i].stops
            for prev, stop in pairwise(stops):
                if (stop.meal_slot == "lunch" and prev.kind == "break" and prev.visit_minutes >= 60
                        and days[i][-1].purpose == "visit"):
                    at = next(j for j, spec in enumerate(days[i]) if spec.meal_slot == "lunch")
                    if insert(i, "visit", at, 0, batch=batch):
                        return True
            return insert(i, "visit", len(days[i]), 0, batch=batch)

        def apply_batch(
            changes: dict[int, list[PlannedPoiSpec]], *, max_budget_vnd: int | None = None
        ) -> bool:
            # One Directions call for the round. On rejection reuse the cached legs
            # to check each day separately and keep every valid improvement.
            if not changes:
                return False
            if trial(
                [changes.get(i, day) for i, day in enumerate(days)],
                max_budget_vnd=max_budget_vnd,
            ):
                return True
            changed = False
            for i, revised in changes.items():
                if trial([*days[:i], revised, *days[i + 1:]], max_budget_vnd=max_budget_vnd):
                    changed = True
            return changed

        # Without a dense matrix each insertion may cost two Directions calls.
        # Protect lunch on the way home and on full days before adding extras.
        batched = budget.cache.get("directions_segments")
        if batched or not matrix or budget.cache.get("no_segments"):
            changes = {}
            for i in sorted(order(), key=lambda i: (i == 0, i != returning)):
                try_insert_lunch(i, changes if batched else None)
            apply_batch(changes)

        # Do not stretch a stay or invent a venue just to occupy free time.
        for i in order():
            if sights(i) < 2 and finish(i) + 90 <= (end - 30 if i == returning else end):
                at = next((j for j, s in enumerate(days[i]) if s.meal_slot == "lunch"), len(days[i]))
                insert(i, "visit", at, 0)
        for i in order():
            try_insert_lunch(i)
        for _ in range(high):
            changed = False
            changes = {}
            for i in order():
                limit = end - 30 if i == returning else end
                if finish(i) + 90 > limit or sights(i) >= target(i):
                    continue
                if slow and sights(i) >= 2:
                    continue
                if i != returning and finish(i) >= 1005:
                    continue
                if intent and intent.on_day == i + 1 and intent.period == "afternoon" and not any(
                    matches(s.catalog_poi, intent.activity) for s in days[i]
                ) and insert(i, "visit", len(days[i]), 0, theme=intent.activity):
                    changed = True
                    continue
                if add_sight(i, changes if batched else None):
                    changed = True
            if changes:
                local_item = next(
                    (q for q in best.budget_result.budget.items if q.cost_id == "C-LOCAL"), None
                )
                batch_leg_upper = (
                    local_item.unit_price_range_vnd.upper
                    if (
                        local_item
                        and local_item.unit == "group_leg"
                        and local_item.unit_price_range_vnd
                    )
                    else 0
                )
                batch_reserve = max(
                    (evening_reserve_vnd(day_i, "visit", batch_leg_upper) for day_i in changes),
                    default=0,
                )
                batch_cap = (
                    max(0, request.budget_vnd - batch_reserve) if batch_reserve > 0 else None
                )
                changed = apply_batch(changes, max_budget_vnd=batch_cap)
                for i, revised in changes.items():
                    if days[i] != revised and add_sight(i):
                        changed = True
            if not changed:
                break
        # Retry lunch for days whose morning visits only reached midday after filling sights.
        for i in order():
            try_insert_lunch(i)
        if returning >= 0 and not slow and sights(returning) < target(returning):
            while sights(returning) < target(returning) and finish(returning) + 90 <= end - 30:
                if not insert(returning, "visit", len(days[returning]), 0):
                    break
        if batched and end >= 1110:
            changes = {}
            for i in order():
                if i != returning and meal_room(i) and finish(i) >= 900:
                    insert(i, "dinner", len(days[i]), 60, batch=changes)
            apply_batch(changes)
        for i in order():
            if (
                i != returning and end >= 1110 and meal_room(i)
                and not any(s.meal_slot == "dinner" for s in days[i])
                and not insert(i, "dinner", len(days[i]), 60) and finish(i) > 1095
            ):
                # A short meal may still fit before the latest closing window.
                insert(i, "dinner", len(days[i]), 45)
        def promote_evening_sights() -> None:
            """Move an already-scheduled late-closing sight after dinner on overnight days."""
            if end < 1140:
                return
            for i in order():
                if i == returning or any(s.purpose == "evening" for s in days[i]):
                    continue
                dinner_idx = next(
                    (j for j, s in enumerate(days[i]) if s.meal_slot == "dinner"), None
                )
                visit_count = sum(s.purpose == "visit" for s in days[i])
                if dinner_idx is None or visit_count < 2:
                    continue
                late_idx = next(
                    (
                        j
                        for j in range(dinner_idx - 1, -1, -1)
                        if days[i][j].purpose == "visit"
                        and days[i][j].catalog_poi is not None
                        and _window(days[i][j].catalog_poi, "evening")
                        and (parse_opening_hours(days[i][j].catalog_poi.opening_hours) or (0, 0))[1]
                        >= 1200
                    ),
                    None,
                )
                if late_idx is None:
                    continue
                lunch_idx = next(
                    (j for j, s in enumerate(days[i]) if s.meal_slot == "lunch"), None
                )
                if lunch_idx is not None and late_idx < lunch_idx:
                    morning_visits = sum(
                        s.purpose == "visit" for s in days[i][:lunch_idx]
                    )
                    if morning_visits <= 3:
                        continue
                moved = days[i][late_idx]
                revised = [
                    s for idx, s in enumerate(days[i]) if idx != late_idx
                ] + [_spec(moved.catalog_poi, "evening", 60)]
                trial([*days[:i], revised, *days[i + 1 :]])

        promote_evening_sights()
        # The day may already end late because of a fixed dinner window, while
        # the afternoon is still empty. Fill that gap before adding evening stops.
        for i in order():
            scheduled = best.schedule_result.days[i].stops
            gap = next((
                a.visit_minutes for a, b in pairwise(scheduled)
                if a.kind == "break" and b.meal_slot == "dinner"
            ), 0)
            if gap <= 60 or slow or request.pace == "relaxed":
                continue
            at = next(j for j, s in enumerate(days[i]) if s.meal_slot == "dinner")
            if sights(i) < high and insert(i, "visit", at, 0):
                continue
            if "food" in request.interests or (intent and "coffee" in intent.prefer):
                insert(i, "cafe", at, 40)

        for i in order():
            if i != returning and end >= 1140 and finish(i) + 60 <= end and sights(i) < high:
                theme = (intent.activity if intent and intent.on_day == i + 1
                         and intent.period == "evening" and intent.activity != "none" else None)
                insert(i, "evening", len(days[i]), 60, theme=theme)
        for i in order():
            if i == 0 and not base.same_place:
                continue
            if days[i][0].poi_id == CAI_RANG_MARKET_ID:
                continue
            if meal_room(i) and finish(i) + 40 < end and request.constraints.day_start <= "08:00":
                insert(i, "breakfast", 0, 40)
        for i in order():
            if i == returning or finish(i) + 40 >= end:
                continue
            wants_cafe = "food" in request.interests or slow or (intent and "coffee" in intent.prefer)
            if wants_cafe and finish(i) < 1020:
                at = next(
                    (
                        j
                        for j, s in enumerate(days[i])
                        if s.meal_slot == "dinner" or s.purpose == "evening"
                    ),
                    len(days[i]),
                )
                insert(i, "cafe", at, 40)

    try:
        pending = {}
        if extra:
            if errors:
                return initial
            index = extra.day - 1
            duration = {"visit": 75, "cafe": 40, "evening": 60}[extra.kind]
            choices = range(len(days[index]), -1, -1) if extra.kind != "evening" else [len(days[index])]
            for position in choices:
                if insert(index, extra.kind, position, duration):
                    break
            return best
        prefer_market_morning()
        if retry_market and best is initial:
            return initial
        if best is not initial:
            errors.clear()
        if long_trip:
            if (
                (errors or any(len(day) > high for day in days))
                and not trial([d[:2] for d in days])
                and not trial([d[:1] for d in days])
            ):
                return initial
            share_stops()
            return finish_plan()
        # Reserve late-closing activities for the evening. Only accept the
        # rearrangement when it can retain all original sights in a valid itinerary.
        original_days = [day.copy() for day in days]
        original_ids = {spec.poi_id for day in days for spec in day}
        seen_ids = set(original_ids)
        stripped_days = [day.copy() for day in days]
        for index, day in enumerate(days):
            if (
                (index == request.days - 1 and request.trip_type == "round_trip")
                or len(day) < 2
                or end < 1140
            ):
                continue
            late = next(
                (
                    s
                    for s in reversed(day)
                    if _window(s.catalog_poi, "evening")
                    and parse_opening_hours(s.catalog_poi.opening_hours)[1] >= 1200
                ),
                None,
            )
            if late:
                pending[index] = late
                core = [s for s in day if s is not late]
                stripped_days[index] = core.copy()
                if len(core) == 1 and request.pace != "relaxed":
                    extra = next(
                        (
                            p
                            for p in bundle.ranked_pois
                            if p.poi_id not in seen_ids and parse_opening_hours(p.opening_hours)
                        ),
                        None,
                    )
                    if extra:
                        core.append(_spec(extra, "visit", 90))
                        seen_ids.add(extra.poi_id)
                days[index] = core

        # Keep a viable daytime core before reserving the evening and meals.
        if pending or errors or any(len(d) > high for d in days):
            core_days = [day[: 2 if errors else high] for day in days]
            stripped_core = [day[: 2 if errors else high] for day in stripped_days]
            # Keep a sight on every day and rerun all checks for a tighter budget.
            ok = trial(core_days)
            if not ok and pending and stripped_core != core_days:
                ok = trial(stripped_core)
            if not ok:
                if errors:
                    if not trial([day[:1] for day in days]):
                        return initial
                else:
                    days = original_days
                    pending.clear()

        for i in range(request.days):
            returning = i == request.days - 1 and request.trip_type == "round_trip"
            arrival = i == 0 and not base.same_place
            if returning:
                ret_legs = [leg for leg in base.days[i].legs if leg.scope == "intercity"]
                ret_min = (
                    (ret_legs[-1].duration_minutes_range.upper + ret_legs[-1].buffer_minutes)
                    if ret_legs and ret_legs[-1].duration_minutes_range is not None
                    else 150
                )
                target = (
                    3
                    if (request.pace != "relaxed" and end >= 1080 and end - ret_min >= 780)
                    else 2
                )
            elif arrival:
                target = max(2, low - 1)
            elif request.pace == "relaxed":
                target = low
            else:
                target = high

            nearby = _cluster(days[i], center)
            if nearby != days[i]:
                trial([*days[:i], nearby, *days[i + 1 :]], shorter=True)

            def count(i=i):
                return sum(s.purpose in ("visit", "evening") for s in days[i])

            def available(i=i, returning=returning):
                finish = best.schedule_result.days[i].stops[-1].arrival_time
                limit = end - 30 if returning else end
                return limit - to_minutes(finish) if finish else 0

            def meal_room(i=i):
                return (
                    sum(bool(s.meal_slot) for s in days[i])
                    < request.cost_preferences.meals_per_person_per_day
                )

            def try_lunch_non_matrix(i=i) -> bool:
                if not meal_room() or any(s.meal_slot == "lunch" for s in days[i]) or end < 735:
                    return False
                visits = [s for s in best.schedule_result.days[i].stops if s.kind == "poi"]
                boundary = next(
                    (
                        j + 1
                        for j, s in enumerate(visits)
                        if s.departure_time and to_minutes(s.departure_time) >= 645
                    ),
                    len(visits),
                )
                for pos in dict.fromkeys((boundary, max(0, boundary - 1), len(visits))):
                    for dur in ((75, 60) if request.pace != "intensive" else (60,)):
                        if insert(i, "lunch", pos, dur):
                            return True
                return False

            # Pick a lunch boundary from the actual clock, keeping at least one morning sight.
            try_lunch_non_matrix()
            evening = (
                not returning
                and end >= 1140
                and count() < high
                and any(_window(p, "evening") for p in bundle.ranked_pois)
            )
            while count() < target - int(evening) and available() > 90:
                if not insert(i, "visit", len(days[i]), 0):
                    break
            try_lunch_non_matrix()
            def try_dinner(i=i) -> bool:
                return insert(i, "dinner", len(days[i]), 60) or insert(i, "dinner", len(days[i]), 45)

            if not returning and end >= 1110 and meal_room() and not try_dinner():
                stop_time = best.schedule_result.days[i].stops[-1].arrival_time
                if stop_time and to_minutes(stop_time) < 900 and available() > 90:
                    if insert(i, "visit", len(days[i]), 0):
                        try_dinner()
                    stop_time = best.schedule_result.days[i].stops[-1].arrival_time
                    if (
                        not any(s.meal_slot == "dinner" for s in days[i])
                        and stop_time
                        and to_minutes(stop_time) < 900
                        and available() > 90
                        and insert(i, "cafe", len(days[i]), 40)
                    ):
                        try_dinner()
            if evening and available() > 90:
                insert(i, "evening", len(days[i]), 75)
            # Additional visits stay before dinner, never after a return anchor.
            dinner_gap = next(
                (
                    a.visit_minutes
                    for a, b in pairwise(best.schedule_result.days[i].stops)
                    if a.kind == "break" and b.meal_slot == "dinner"
                ),
                0,
            )
            if (available() > 90 and count() < target) or (
                dinner_gap > 60 and request.pace != "relaxed" and count() < high
            ):
                at = next(
                    (
                        j
                        for j, s in enumerate(days[i])
                        if s.meal_slot == "dinner" or s.purpose == "evening"
                    ),
                    len(days[i]),
                )
                insert(i, "visit", at, 0)
            long_wait = any(
                s.kind == "break" and s.visit_minutes > 90
                for s in best.schedule_result.days[i].stops
            )
            wants_cafe = "food" in request.interests or any(
                p.dining == "cafe" and p.preference_score > 0 for p in bundle.dining
            )
            if (available() > 90 or long_wait) and wants_cafe and not any(
                s.purpose == "cafe" for s in days[i]
            ):
                at = next(
                    (
                        j
                        for j, s in enumerate(days[i])
                        if s.meal_slot == "dinner" or s.purpose == "evening"
                    ),
                    len(days[i]),
                )
                insert(i, "cafe", at, 40)
            if (
                meal_room()
                and not any(s.meal_slot == "breakfast" for s in days[i])
                and available() > 90
                and to_minutes(request.constraints.day_start) <= 480
            ):
                insert(i, "breakfast", 0, 40)
    except ApiError:
        # Optional lookups must not discard previously accepted improvements.
        if extra or long_trip:
            limited = True
            return finish_plan()
    if (
        not errors
        and pending
        and not original_ids.issubset({poi.poi_id for poi in best.schedule_result.scheduled_pois})
    ):
        return initial
    return best
