"""Bounded, deterministic live route improvements. All changes require an independent verdict."""

from __future__ import annotations

from collections.abc import Callable
from itertools import pairwise, permutations
from math import dist
from typing import TYPE_CHECKING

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
    to_minutes,
)
from app.models.contracts_v2 import PlanRequestV2

if TYPE_CHECKING:
    from app.agents.coordinator_v2 import EvaluatedCandidate, POISelectionBundle, ResourceLedgerV2


def _window(poi: CatalogPoi, slot: str) -> bool:
    hours = parse_opening_hours(poi.opening_hours)
    if not hours:
        return False
    start, end = ACTIVITY_WINDOWS[slot]
    return min(hours[1], end) - max(hours[0], start) >= poi.visit_minutes_range.lower


def _spec(poi: CatalogPoi, slot: str, duration: int) -> PlannedPoiSpec:
    rng = poi.visit_minutes_range
    return PlannedPoiSpec(
        poi.poi_id,
        poi,
        min(rng.upper, max(rng.lower, duration)),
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


def improve_live(
    request: PlanRequestV2,
    bundle: POISelectionBundle,
    initial: EvaluatedCandidate,
    evaluate: Callable[[TimelineScheduleResult], EvaluatedCandidate],
    ledger: ResourceLedgerV2,
) -> EvaluatedCandidate:
    """Try insertions in priority order, always reverting to the last validated itinerary."""
    if initial.outcome.rejected_from_candidates or not bundle.catalog:
        return initial
    errors = {v.code for v in initial.outcome.report.violations}
    if errors - {"BUDGET_EXCEEDED", "DAY_WINDOW_EXCEEDED", "DAILY_TRAVEL_CAP_EXCEEDED"}:
        return initial
    base = initial.schedule_result
    by_id = {p.poi_id: p for p in bundle.ranked_pois}
    if len(base.days) != request.days or any(
        s.poi_id not in by_id for d in base.days for s in d.stops if s.kind == "poi"
    ):
        return initial
    days = [
        [_spec(by_id[s.poi_id], "visit", s.visit_minutes) for s in d.stops if s.kind == "poi"]
        for d in base.days
    ]
    if not all(days):
        return initial
    low, high = PACE_TARGETS[request.pace]
    scheduler = DayScheduler(bundle.catalog, max_pois_per_day=high, adaptive_trim=False)
    budget = current_budget()
    http_cap = min(ledger.limits.external_http_calls, budget.limits.external_http_calls)
    attempts = 0
    seen: set[tuple] = set()
    best = initial
    end = to_minutes(request.constraints.day_end)
    center = bundle.destination.coordinates

    def trial(proposed: list[list[PlannedPoiSpec]], *, shorter=False) -> bool:
        nonlocal attempts, best, days
        if (
            attempts >= 24
            or budget.remaining_seconds() < 6
            or ledger.total_http_calls() + 3 > http_cap
        ):
            return False
        key = tuple(tuple((s.poi_id, s.purpose, s.meal_slot) for s in d) for d in proposed)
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
        result.warnings.extend(w for w in base.warnings if w.code.startswith(("MODEL_", "LLM_")))
        candidate = evaluate(result)
        if (
            candidate.outcome.report.feasibility != "feasible"
            or candidate.outcome.rejected_from_candidates
            or candidate.outcome.status != "complete"
        ):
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

    def insert(i: int, slot: str, at: int, minutes: int) -> bool:
        summary = best.budget_result.budget
        total = summary.total_range_vnd
        local = next((q for q in summary.items if q.cost_id == "C-LOCAL"), None)
        if (
            total
            and local
            and local.unit == "group_leg"
            and local.unit_price_range_vnd
            and total.upper + local.unit_price_range_vnd.upper > request.budget_vnd
        ):
            return False
        specs = days[i]
        used = {s.poi_id for day in days for s in day}
        used.update(s.poi_id for j, s in pending.items() if j != i or slot != "evening")
        before = specs[at - 1].catalog_poi.coordinates if at else center
        after = specs[at].catalog_poi.coordinates if at < len(specs) else center
        pool = bundle.dining if slot not in ("visit", "evening") else bundle.ranked_pois
        options = [
            p
            for p in pool
            if p.poi_id not in used
            and (not p.dining or p.dining == ("cafe" if slot == "cafe" else "meal"))
            and p.preference_score >= 0
            and (slot == "visit" or _window(p, slot))
        ]
        if not options or not before or not after:
            return False

        def priority(p):
            return (
                slot == "evening" and i in pending and p.poi_id != pending[i].poi_id,
                -p.preference_score,
                int(_distance(p, before, after) * 100),
                -len(set(p.categories).intersection(request.interests)),
                p.poi_id not in base.preferred_extras,
                _distance(p, before, after),
            )

        for poi in sorted(options, key=priority)[:2]:
            revised = [*specs[:at], _spec(poi, slot, minutes), *specs[at:]]
            if trial([*days[:i], revised, *days[i + 1 :]]):
                return True
        return False

    try:
        # Reserve late-closing activities for the evening. Only accept the
        # rearrangement when it can retain all original sights in a valid itinerary.
        original_ids = {spec.poi_id for day in days for spec in day}
        pending = {}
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
                if len(core) == 1 and request.pace != "relaxed":
                    extra = next(
                        (
                            p
                            for p in bundle.ranked_pois
                            if p.poi_id not in original_ids and parse_opening_hours(p.opening_hours)
                        ),
                        None,
                    )
                    if extra:
                        core.append(_spec(extra, "visit", 90))
                        original_ids.add(extra.poi_id)
                days[index] = core

        # Keep a viable daytime core before reserving the evening and meals.
        if pending or errors or any(len(d) > high for d in days):
            core_days = [day[: 2 if errors else high] for day in days]
            # Keep a sight on every day and rerun all checks for a tighter budget.
            if not trial(core_days) and (not errors or not trial([day[:1] for day in days])):
                return initial

        # A single busy arrival day can exhaust the shared routing allowance.
        # Give the shortest full days a second stop first, without moving anchors.
        if request.days >= 3:
            def finish(index: int) -> str:
                return best.schedule_result.days[index].stops[-1].arrival_time or "23:59"

            for i in sorted(range(1, request.days - 1), key=finish):
                if len(days[i]) != 1 or i in pending or finish(i) >= "12:00":
                    continue
                if insert(i, "visit", 1, 90):
                    continue
                if (
                    request.cost_preferences.meals_per_person_per_day > 0
                    and to_minutes(request.constraints.day_start) <= 480
                ):
                    insert(i, "breakfast", 0, 40)

        for i in range(request.days):
            returning = i == request.days - 1 and request.trip_type == "round_trip"
            arrival = i == 0 and not base.same_place
            target = low if arrival or returning or request.pace == "relaxed" else high

            nearby = _cluster(days[i], center)
            if nearby != days[i]:
                trial([*days[:i], nearby, *days[i + 1 :]], shorter=True)

            def count(i=i):
                return sum(s.purpose in ("visit", "evening") for s in days[i])

            def available(i=i):
                finish = best.schedule_result.days[i].stops[-1].arrival_time
                return end - to_minutes(finish) if finish else 0

            def meal_room(i=i):
                return (
                    sum(bool(s.meal_slot) for s in days[i])
                    < request.cost_preferences.meals_per_person_per_day
                )

            # Pick a lunch boundary from the actual clock, keeping at least one morning sight.
            visits = [s for s in best.schedule_result.days[i].stops if s.kind == "poi"]
            boundary = next(
                (
                    j + 1
                    for j, s in enumerate(visits)
                    if s.departure_time and to_minutes(s.departure_time) >= 645
                ),
                len(visits),
            )
            if end >= 735 and meal_room():
                insert(i, "lunch", boundary, 75 if request.pace != "intensive" else 60)
            evening = (
                not returning
                and end >= 1140
                and count() < high
                and any(_window(p, "evening") for p in bundle.ranked_pois)
            )
            while count() < target - int(evening) and available() > 90:
                if not insert(i, "visit", len(days[i]), 90):
                    break
            if not returning and end >= 1110 and meal_room():
                insert(i, "dinner", len(days[i]), 60)
            if evening and available() > 90:
                insert(i, "evening", len(days[i]), 75)
            # Additional visits stay before dinner, never after a return anchor.
            if available() > 90 and count() < target:
                at = next(
                    (
                        j
                        for j, s in enumerate(days[i])
                        if s.meal_slot == "dinner" or s.purpose == "evening"
                    ),
                    len(days[i]),
                )
                insert(i, "visit", at, 75)
            long_wait = any(
                s.kind == "break" and s.visit_minutes > 90
                for s in best.schedule_result.days[i].stops
            )
            wants_cafe = "food" in request.interests or any(
                p.dining == "cafe" and p.preference_score > 0 for p in bundle.dining
            )
            if (available() > 90 or long_wait) and wants_cafe:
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
        # Optional route lookup failed or ran out of headroom. Never lose the baseline.
        pass
    if (
        not errors
        and pending
        and not original_ids.issubset({poi.poi_id for poi in best.schedule_result.scheduled_pois})
    ):
        return initial
    return best
