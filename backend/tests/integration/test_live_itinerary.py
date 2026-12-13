"""Deterministic live pipeline regressions. No provider credentials or network needed."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.adapters.http import ProviderHttp
from app.adapters.ors import OrsCatalog
from app.config import Settings
from app.core.text_model import ModelResult
from app.main import create_app

REQUEST = {
    "origin": {"query": "Hà Nội", "province": "Hà Nội"},
    "destination": {"query": "Ninh Bình", "province": "Ninh Bình"},
    "trip_type": "round_trip",
    "travelers": 4,
    "days": 2,
    "budget_vnd": 6_000_000,
    "transport": {"intercity": {"preference": "car"}, "local": {"preference": "car"}},
    "interests": ["culture", "food", "nature"],
    "constraints": {
        "day_start": "07:00",
        "day_end": "21:00",
        "transfer_buffer_minutes": 15,
        "min_break_minutes_per_day": 60,
        "max_daily_travel_minutes": 360,
    },
    "cost_preferences": {"room_people": 2, "meals_per_person_per_day": 3},
}


class Proposal:
    name = "scripted"

    def __init__(self, dense=False, length=2):
        self.length = length
        self.dense = dense
        self.prompts = []

    def generate(self, prompt, **kwargs):
        self.prompts.append(prompt)
        ids = [["trang-an", "hang-mua"], ["tam-coc", "co-do-hoa-lu"]]
        if self.length == 1:
            ids = ids[:1]
        elif self.length > 2:
            ids = [
                [slug] for slug in ("trang-an", "tam-coc", "hang-mua", "co-do-hoa-lu", "bai-dinh")
            ][: self.length]
        if self.dense:
            ids[0].append("pho-co-hoa-lu")
            ids[1].append("bai-dinh")
        days = [
            {
                "day_number": i + 1,
                "stops": [
                    {"poi_id": "VN-GUIDE:" + slug, "visit_minutes": 120 if not j else 90}
                    for j, slug in enumerate(group)
                ],
            }
            for i, group in enumerate(ids)
        ]
        return ModelResult(
            json.dumps({"days": days, "optional_poi_ids": ["unlisted", "VN-GUIDE:pho-co-hoa-lu"]}),
            1200,
            320,
        )


def provider(hours="Mo-Su 07:00-22:00", fail_extra=False):
    def respond(request):
        if "pelias" in request.url.path:
            hanoi = request.url.params["text"].startswith("Hà Nội")
            name = "Hà Nội" if hanoi else "Ninh Bình"
            point = [105.83, 21.03] if hanoi else [105.975, 20.25389]
            return httpx.Response(
                200,
                json={
                    "features": [
                        {
                            "geometry": {"type": "Point", "coordinates": point},
                            "properties": {
                                "gid": "g:" + name,
                                "name": name,
                                "region": name,
                                "country_a": "VNM",
                            },
                        }
                    ]
                },
            )
        if "openpoiservice" in request.url.path:
            features = [
                {
                    "geometry": {"type": "Point", "coordinates": [105.971 + i / 1000, 20.26]},
                    "properties": {
                        "osm_id": i,
                        "osm_type": 1,
                        "osm_tags": {"name": f"Quán thử {i}", "opening_hours": hours},
                        "category_ids": {
                            "1": {
                                "category_group": "sustenance",
                                "category_name": "cafe" if i == 4 else "restaurant",
                            }
                        },
                    },
                }
                for i in range(5)
            ]
            return httpx.Response(200, json={"features": [*features, features[0]]})
        points = json.loads(request.content)["coordinates"]
        if fail_extra and any(y == 20.26 for x, y in points):
            return httpx.Response(429)
        intercity = any(y > 21 for x, y in points)
        return httpx.Response(
            200,
            json={
                "routes": [
                    {
                        "summary": {
                            "distance": 93000 if intercity else 4500,
                            "duration": 4200 if intercity else 720,
                        }
                    }
                ]
            },
        )

    return respond


def plan(*, dense=False, hours="Mo-Su 07:00-22:00", fail_extra=False, **overrides):
    model = Proposal(dense, overrides.get("days", 2))
    with httpx.Client(transport=httpx.MockTransport(provider(hours, fail_extra))) as client:
        catalog = OrsCatalog(
            ProviderHttp("openrouteservice", client), enable_regional_highlights=True
        )
        with TestClient(
            create_app(
                settings=Settings(environment="test", data_mode="live"),
                catalog_v2=catalog,
                text_model=model,
            )
        ) as api:
            response = api.post("/api/v2/plans", json=REQUEST | overrides)
            assert response.status_code == 200, response.text[:200]
            return response.json(), model


@pytest.mark.parametrize("dense", [False, True])
def test_day_one_adds_two_restaurants_and_evening_inside_group_cap(dense):
    result, model = plan(dense=dense)
    assert "dining_options" in model.prompts[0] and "balanced" in model.prompts[0]
    assert len(model.prompts) == 1
    assert result["feasibility"] == "feasible"
    assert result["status"] == "complete"
    assert result["validation"]["violations"] == []
    day, last = result["days"]
    assert day["stops"][-1]["kind"] == "stay_area_anchor"
    assert "19:00" <= day["stops"][-1]["arrival_time"] <= "21:00"
    assert last["stops"][-1]["kind"] == "origin_anchor"
    assert last["stops"][-1]["arrival_time"] <= "21:00"
    assert day["stops"][-1]["place_id"] == last["stops"][0]["place_id"]
    assert [s.get("purpose") for s in day["stops"] if s["kind"] == "poi"] == [
        "visit",
        "meal",
        "visit",
        "meal",
        "evening",
    ]
    items = {it["cost_id"]: it for it in result["budget"]["items"]}
    assert items["C-FOOD"]["quantity"] == 24
    meals = [s for s in day["stops"] if s.get("purpose") == "meal"]
    assert [s["meal_slot"] for s in meals] == ["lunch", "dinner"]
    assert items["C-FOOD"]["basis_refs"] == [s["stop_id"] for s in meals]
    assert not set(items["C-FOOD"]["basis_refs"]) & set(items["C-ACTIVITY"]["basis_refs"])
    assert items["C-ACTIVITY"]["quantity"] == 20
    assert "S-HOA-LU-ENTRY" in items["C-ACTIVITY"]["source_ids"]
    assert result["budget"]["total_range_vnd"]["upper"] <= 6_000_000
    assert result["resource_usage"]["external_http_calls"] <= 32
    ids = [s["poi_id"] for d in result["days"] for s in d["stops"] if s["kind"] == "poi"]
    assert len(set(ids)) == len(ids) and "unlisted" not in ids
    for d in result["days"]:
        assert len(d["legs"]) == len(d["stops"]) - 1
        assert sum(s["visit_minutes"] for s in d["stops"] if s["kind"] == "break") >= 60
        for prev, stop, leg in zip(d["stops"], d["stops"][1:], d["legs"]):
            assert prev["departure_time"] == leg["departure_time"]
            assert stop["arrival_time"] == leg["arrival_time"]
            if stop["kind"] == "break":
                assert stop["location_ref_stop_id"] == prev["stop_id"]
                assert prev["kind"] != "break"


@pytest.mark.parametrize("hours", [None, "Mo 07:00-22:00", "07:00-08:00", "closed"])
def test_unverified_restaurants_are_never_scheduled(hours):
    result, _ = plan(hours=hours)
    assert not any(s.get("purpose") == "meal" for d in result["days"] for s in d["stops"])
    assert result["feasibility"] == "feasible"
    assert result["days"][0]["free_time_reason"]


def test_optional_routing_failure_preserves_core_plan():
    result, _ = plan(fail_extra=True)
    assert result["feasibility"] == "feasible"
    assert not any(s.get("meal_slot") for d in result["days"] for s in d["stops"])
    assert result["days"][0]["free_time_reason"]


def test_one_meal_and_no_late_activity_for_short_custom_day():
    result, _ = plan(
        cost_preferences={"room_people": 2, "meals_per_person_per_day": 1},
        constraints=REQUEST["constraints"] | {"day_end": "17:00"},
    )
    for day in result["days"]:
        assert sum(s.get("purpose") == "meal" for s in day["stops"]) <= 1
        assert day["stops"][-1]["arrival_time"] <= "17:00"
        assert not any(s.get("purpose") == "evening" for s in day["stops"])


@pytest.mark.parametrize("pace", ["relaxed", "balanced", "intensive"])
def test_custom_pace_is_forwarded_and_cafe_stays_outside_meals(pace):
    result, model = plan(pace=pace, budget_vnd=12_000_000)
    assert result["pace"] == pace and pace in model.prompts[0]
    assert result["feasibility"] == "feasible"
    items = {it["cost_id"]: it for it in result["budget"]["items"]}
    cafes = [s for d in result["days"] for s in d["stops"] if s.get("purpose") == "cafe"]
    if pace == "balanced":
        assert cafes
    for cafe in cafes:
        assert cafe["stop_id"] in items["C-OTHER"]["basis_refs"]
        assert items["C-OTHER"]["amount_range_vnd"]["upper"] > 0
        assert cafe["stop_id"] not in items["C-FOOD"]["basis_refs"]


@pytest.mark.parametrize("length", [1, 3, 4, 5])
def test_live_horizon_preserves_anchors_and_resource_ceilings(length):
    result, _ = plan(days=length, budget_vnd=30_000_000)
    assert len(result["days"]) == length
    assert result["days"][0]["stops"][0]["kind"] == "origin_anchor"
    assert result["days"][-1]["stops"][-1]["kind"] == "origin_anchor"
    assert result["feasibility"] == "feasible"
    assert result["resource_usage"]["external_http_calls"] <= 32
    assert result["resource_usage"]["model_calls"] <= 5
    assert result["resource_usage"]["repair_rounds"] <= 2
    assert result["resource_usage"]["total_tokens"] <= 16_000
    for left, right in zip(result["days"], result["days"][1:]):
        assert left["stops"][-1]["place_id"] == right["stops"][0]["place_id"]


def test_tighter_budget_drops_optional_stops_but_never_hides_expenses():
    reduced, _ = plan(budget_vnd=5_800_000)
    assert reduced["feasibility"] == "feasible"
    assert reduced["budget"]["total_range_vnd"]["upper"] <= 5_800_000
    impossible, _ = plan(budget_vnd=3_000_000)
    assert impossible["feasibility"] == "infeasible"
    assert impossible["budget"]["quantity_basis"]["person_meals"] == 24
    assert any(v["code"] == "BUDGET_EXCEEDED" for v in impossible["validation"]["violations"])


def test_extra_venues_do_not_replace_user_meal_prices():
    result, _ = plan(
        price_assumptions={
            "food_per_person_meal_vnd": {
                "range_vnd": {"lower": 40000, "upper": 50000},
                "assumption": "Suất ăn đã đặt",
            }
        }
    )
    food = next(it for it in result["budget"]["items"] if it["cost_id"] == "C-FOOD")
    assert food["amount_range_vnd"] == {"lower": 960000, "upper": 1200000}
    assert food["basis_refs"]


def test_day_two_evening_is_not_inserted_after_a_return():
    result, _ = plan(budget_vnd=12_000_000)
    last = result["days"][-1]
    assert last["stops"][-1]["kind"] == "origin_anchor"
    assert all(s.get("purpose") != "evening" for s in last["stops"])


def test_one_way_does_not_create_return_or_repeat_selected_ids():
    result, _ = plan(trip_type="one_way", budget_vnd=10_000_000)
    assert result["feasibility"] == "feasible"
    assert result["days"][-1]["stops"][-1]["kind"] == "destination_anchor"
    ids = [s["poi_id"] for d in result["days"] for s in d["stops"] if s["kind"] == "poi"]
    assert len(ids) == len(set(ids))


def test_richer_pace_increases_sights_when_data_and_cost_allow():
    def count(pace):
        result, _ = plan(pace=pace, budget_vnd=12_000_000)
        return sum(
            s.get("purpose") in ("visit", "evening") for d in result["days"] for s in d["stops"]
        )

    assert count("relaxed") < count("balanced")
