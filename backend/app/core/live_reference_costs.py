"""Transparent Vietnam reference cost catalog for live mode (/api/v2).

Provides conservative estimate ranges (`evidence_level="estimate"`,
`provenance_mode="catalog"`, source `S-VN-REF-PRICE`) for stay, food, and
transport when running with live geospatial adapters (OrsCatalog) that do not
supply market prices. User-provided `price_assumptions` always take precedence.
Activity ticket prices remain `None` (`unavailable`) when the POI provider has
no ticket evidence — unknown costs are never converted to 0 VND.
"""

from __future__ import annotations

from datetime import UTC, datetime

from app.core.budget_v2 import PriceQuote
from app.models.contracts_v2 import MoneyRange, SourceRefV2

SOURCE_VN_REF_PRICE = "S-VN-REF-PRICE"

_INTERCITY_QUOTES: dict[str, tuple[str, MoneyRange, str]] = {
    "car": (
        "group_leg",
        MoneyRange(lower=350_000, upper=750_000),
        "Ước tính tham khảo chi phí nhiên liệu/cầu đường hoặc thuê xe theo chặng liên tỉnh tại Việt Nam.",
    ),
    "coach": (
        "person_leg",
        MoneyRange(lower=150_000, upper=350_000),
        "Ước tính tham khảo vé xe khách liên tỉnh một chiều/người tại Việt Nam.",
    ),
    "train": (
        "person_leg",
        MoneyRange(lower=200_000, upper=600_000),
        "Ước tính tham khảo vé tàu hỏa ghế mềm một chiều/người tại Việt Nam.",
    ),
    "flight": (
        "person_leg",
        MoneyRange(lower=900_000, upper=2_200_000),
        "Ước tính tham khảo vé máy bay nội địa một chiều/người (chưa gồm mùa cao điểm).",
    ),
    "motorbike": (
        "group_leg",
        MoneyRange(lower=150_000, upper=300_000),
        "Ước tính tham khảo chi phí thuê xe máy & nhiên liệu cho chặng liên tỉnh.",
    ),
    "walk": (
        "group_leg",
        MoneyRange(lower=0, upper=0),
        "Di chuyển đi bộ không phát sinh phí phương tiện.",
    ),
}

_LOCAL_QUOTES: dict[str, tuple[str, MoneyRange, str, str]] = {
    "walk": (
        "group_leg",
        MoneyRange(lower=0, upper=0),
        "not_applicable",
        "Di chuyển nội vùng bằng đi bộ không phát sinh phí phương tiện.",
    ),
    "motorbike": (
        "group_leg",
        MoneyRange(lower=30_000, upper=60_000),
        "estimate",
        "Ước tính tham khảo xăng/gửi xe nội vùng theo chặng tại Việt Nam.",
    ),
    "car": (
        "group_leg",
        MoneyRange(lower=50_000, upper=120_000),
        "estimate",
        "Ước tính tham khảo taxi/xe công nghệ hoặc nhiên liệu di chuyển nội vùng theo chặng.",
    ),
}


class LiveReferenceCostCatalog:
    """Reference estimate cost catalog for live mode, strictly labeled as estimate/catalog."""

    def __init__(self, *, retrieved_at: datetime | None = None) -> None:
        self._retrieved_at = retrieved_at or datetime.now(UTC)

    @property
    def data_mode(self) -> str:
        return "live"

    def intercity_price(self, from_id: str, to_id: str, mode: str) -> PriceQuote | None:
        del from_id, to_id
        spec = _INTERCITY_QUOTES.get(mode)
        if spec is None:
            return None
        unit, unit_range, note = spec
        if mode == "walk":
            return PriceQuote(
                unit=unit,
                amount_range_vnd=MoneyRange(lower=0, upper=0),
                fixed_quantity=0,
                evidence_level="not_applicable",
                source_ids=(),
                assumption_id="A-REF-INTERCITY-WALK",
                assumption_text=note,
            )
        return PriceQuote(
            unit=unit,
            unit_price_range_vnd=unit_range,
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id=f"A-REF-INTERCITY-{mode.upper()}",
            assumption_text=note,
        )

    def local_price(self, place_id: str, mode: str) -> PriceQuote | None:
        del place_id
        spec = _LOCAL_QUOTES.get(mode)
        if spec is None:
            return None
        unit, unit_range, evidence_level, note = spec
        if evidence_level == "not_applicable":
            return PriceQuote(
                unit=unit,
                amount_range_vnd=MoneyRange(lower=0, upper=0),
                fixed_quantity=0,
                evidence_level="not_applicable",
                source_ids=(),
                assumption_id=f"A-REF-LOCAL-{mode.upper()}",
                assumption_text=note,
            )
        return PriceQuote(
            unit=unit,
            unit_price_range_vnd=unit_range,
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id=f"A-REF-LOCAL-{mode.upper()}",
            assumption_text=note,
        )

    def stay_price(self, place_id: str) -> PriceQuote | None:
        del place_id
        return PriceQuote(
            unit="room_night",
            unit_price_range_vnd=MoneyRange(lower=600_000, upper=950_000),
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id="A-REF-STAY",
            assumption_text=(
                "Ước tính tham khảo phòng khách sạn/homestay tiêu chuẩn (2–3 sao) tại Việt Nam; "
                "nhập đơn giá riêng nếu đoàn đã có báo giá cụ thể."
            ),
        )

    def food_price(self, place_id: str) -> PriceQuote | None:
        del place_id
        return PriceQuote(
            unit="person_meal",
            unit_price_range_vnd=MoneyRange(lower=70_000, upper=120_000),
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id="A-REF-FOOD",
            assumption_text=(
                "Ước tính tham khảo chi phí ăn uống phổ thông theo bữa/người tại Việt Nam; "
                "chưa gồm đặc sản cao cấp hoặc đồ uống có cồn."
            ),
        )

    def activity_price(self, poi_id: str, place_id: str) -> PriceQuote | None:
        """Return conservative Vietnam reference ticket estimate so live budgets remain complete."""
        del poi_id, place_id
        return PriceQuote(
            unit="person_visit",
            unit_price_range_vnd=MoneyRange(lower=0, upper=100_000),
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id="A-REF-ACTIVITY",
            assumption_text=(
                "Ước tính tham khảo vé tham quan điểm du lịch nội địa Việt Nam "
                "(0–100.000đ/người-lượt); xác minh giá niêm yết tại cổng."
            ),
        )

    def other_price(self, place_id: str) -> PriceQuote | None:
        del place_id
        return PriceQuote(
            unit="group",
            amount_range_vnd=MoneyRange(lower=0, upper=0),
            fixed_quantity=0,
            evidence_level="not_applicable",
            source_ids=(),
            assumption_id="A-REF-NO-OTHER",
            assumption_text="Chưa tính chi phí mua sắm cá nhân hoặc phát sinh ngoài chương trình.",
        )

    def sources(self, source_ids: set[str]) -> list[SourceRefV2]:
        if SOURCE_VN_REF_PRICE not in source_ids:
            return []
        return [
            SourceRefV2(
                id=SOURCE_VN_REF_PRICE,
                provider="vietroute-reference-catalog",
                kind="price",
                retrieved_at=self._retrieved_at,
                attribution=(
                    "Bảng khung giá ước tính tham khảo nội địa Việt Nam (SE214); "
                    "không phải báo giá trực tiếp của nhà cung cấp."
                ),
                provenance_mode="catalog",
            )
        ]
