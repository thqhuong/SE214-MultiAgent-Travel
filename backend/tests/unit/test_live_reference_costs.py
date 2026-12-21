"""Unit tests for LiveReferenceCostCatalog tiered activity pricing (SCRUM-61)."""

from __future__ import annotations

import pytest

from app.core.live_reference_costs import SOURCE_VN_REF_PRICE, LiveReferenceCostCatalog
from app.models.contracts_v2 import MoneyRange


@pytest.mark.parametrize(
    "poi_id",
    [
        "VN-GUIDE:chua-ong-can-tho",
        "VN-GUIDE:phat-hoc",
        "VN-GUIDE:chinh-toa-ct",
        "VN-GUIDE:ben-ninh-kieu",
        "VN-GUIDE:cau-di-bo",
        "VN-GUIDE:cho-co-can-tho",
        "VN-GUIDE:luu-huu-phuoc",
        "VN-GUIDE:hung-vuong",
        "VN-GUIDE:bien-my-khe",
        "VN-GUIDE:ho-hoan-kiem",
        "VN-GUIDE:cau-rong",
        "VN-GUIDE:cho-han",
        "VN-GUIDE:cho-con",
        "VN-GUIDE:van-hoa-trang-an",
        "VN-GUIDE:non-nuoc",
        "VN-GUIDE:ky-lan",
        "VN-GUIDE:canh-dieu",
    ],
)
def test_free_entry_curated_poi_ids_return_zero_with_clear_note(poi_id: str):
    catalog = LiveReferenceCostCatalog()
    quote = catalog.activity_price(poi_id, "PL-TEST")

    assert quote is not None
    assert quote.unit == "person_visit"
    assert quote.unit_price_range_vnd == MoneyRange(lower=0, upper=0)
    assert quote.evidence_level == "estimate"
    assert quote.source_ids == (SOURCE_VN_REF_PRICE,)
    assert quote.assumption_text is not None
    assert "Miễn phí vào cổng" in quote.assumption_text


@pytest.mark.parametrize(
    "poi_name",
    [
        "Chùa Ông",
        "Chùa Phật Học",
        "Nhà thờ Chánh tòa",
        "Bến Ninh Kiều",
        "Cầu đi bộ Ninh Kiều",
        "Chợ cổ Cần Thơ",
        "Công viên Lưu Hữu Phước",
        "Công viên Hùng Vương",
        "Bãi biển Mỹ Khê",
        "Phố cổ Hoa Lư",
        "Hồ Hoàn Kiếm",
        "Cầu Rồng",
        "Chợ Hàn",
        "Chợ Cồn",
        "Núi Kỳ Lân",
        "Núi Non Nước",
        "Núi Cánh Diều",
    ],
)
def test_free_entry_osm_pois_matched_by_name_return_zero(poi_name: str):
    catalog = LiveReferenceCostCatalog()
    quote = catalog.activity_price("OSM:999999", "PL-TEST", poi_name=poi_name)

    assert quote is not None
    assert quote.unit_price_range_vnd == MoneyRange(lower=0, upper=0)
    assert quote.evidence_level == "estimate"
    assert quote.source_ids == (SOURCE_VN_REF_PRICE,)
    assert quote.assumption_text == "Miễn phí vào cổng (chưa gồm gửi xe, thuyền hoặc mua sắm)."


def test_pho_co_hoa_lu_keeps_dedicated_tourism_source():
    catalog = LiveReferenceCostCatalog()
    quote = catalog.activity_price("VN-GUIDE:pho-co-hoa-lu", "PL-NB")

    assert quote is not None
    assert quote.unit_price_range_vnd == MoneyRange(lower=0, upper=0)
    assert quote.source_ids == ("S-HOA-LU-ENTRY",)
    assert quote.assumption_id == "A-HOA-LU-ENTRY"


@pytest.mark.parametrize(
    ("poi_id", "expected_range"),
    [
        ("VN-GUIDE:nha-co-binh-thuy", MoneyRange(lower=15_000, upper=20_000)),
        ("VN-GUIDE:lang-du-lich-my-khanh", MoneyRange(lower=100_000, upper=140_000)),
        ("VN-GUIDE:trang-an", MoneyRange(lower=250_000, upper=250_000)),
        ("VN-GUIDE:tam-coc", MoneyRange(lower=250_000, upper=250_000)),
        ("VN-GUIDE:hang-mua", MoneyRange(lower=100_000, upper=100_000)),
        ("VN-GUIDE:ngu-hanh-son", MoneyRange(lower=40_000, upper=55_000)),
        ("VN-GUIDE:bao-tang-cham", MoneyRange(lower=60_000, upper=60_000)),
        ("VN-GUIDE:dinh-doc-lap", MoneyRange(lower=40_000, upper=65_000)),
        ("VN-GUIDE:dai-noi-hue", MoneyRange(lower=200_000, upper=200_000)),
    ],
)
def test_curated_paid_landmarks_return_reference_ticket_ranges(
    poi_id: str, expected_range: MoneyRange
):
    catalog = LiveReferenceCostCatalog()
    quote = catalog.activity_price(poi_id, "PL-TEST")

    assert quote is not None
    assert quote.unit == "person_visit"
    assert quote.unit_price_range_vnd == expected_range
    assert quote.evidence_level == "estimate"
    assert quote.source_ids == (SOURCE_VN_REF_PRICE,)


def test_unknown_osm_poi_keeps_conservative_fallback_range():
    catalog = LiveReferenceCostCatalog()
    quote = catalog.activity_price("OSM:12345678", "PL-TEST", poi_name="Bảo tàng tư nhân ABC")

    assert quote is not None
    assert quote.unit_price_range_vnd == MoneyRange(lower=0, upper=50_000)
    assert quote.evidence_level == "estimate"
    assert quote.source_ids == (SOURCE_VN_REF_PRICE,)
    assert quote.assumption_text == "Vé tham quan ước tính tham khảo tại điểm du lịch nội địa Việt Nam."
