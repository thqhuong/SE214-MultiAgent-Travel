"""Transparent Vietnam reference cost catalog for live mode (/api/v2).

Provides conservative estimate ranges (`evidence_level="estimate"`,
`provenance_mode="catalog"`, source `S-VN-REF-PRICE`) for stay, food, and
transport when running with live geospatial adapters (OrsCatalog) that do not
supply market prices. User-provided `price_assumptions` always take precedence.
Tickets use a reference range, with sourced exceptions for free entry.
Optional cafe stops use a separate conservative allowance.
"""

from __future__ import annotations

import unicodedata
from datetime import UTC, datetime

from app.core.budget_v2 import PriceQuote
from app.models.contracts_v2 import MoneyRange, SourceRefV2

SOURCE_VN_REF_PRICE = "S-VN-REF-PRICE"

_FREE_ENTRY_ASSUMPTION = "Miễn phí vào cổng (chưa gồm gửi xe, thuyền hoặc mua sắm)."

# Curated VN landmarks with well-known conservative reference ticket prices (VND/person).
# Kept strictly as `evidence_level="estimate"` with `source_ids=(SOURCE_VN_REF_PRICE,)`.
_REFERENCE_TICKET_PRICES: dict[str, tuple[MoneyRange, str]] = {
    "VN-GUIDE:nha-co-binh-thuy": (
        MoneyRange(lower=15_000, upper=20_000),
        "Vé tham khảo vào cổng Nhà cổ Bình Thủy (15.000–20.000đ/người); xác minh tại cổng.",
    ),
    "VN-GUIDE:lang-du-lich-my-khanh": (
        MoneyRange(lower=100_000, upper=140_000),
        "Vé tham khảo vào cổng Làng du lịch sinh thái Mỹ Khánh (100.000–140.000đ/người); xác minh tại cổng.",
    ),
    "VN-GUIDE:trang-an": (
        MoneyRange(lower=250_000, upper=250_000),
        "Vé tham khảo tuyến đò Khu du lịch sinh thái Tràng An (250.000đ/người lớn); xác minh tại bến.",
    ),
    "VN-GUIDE:tam-coc": (
        MoneyRange(lower=250_000, upper=250_000),
        "Vé tham khảo danh thắng và đò Tam Cốc – Bích Động (250.000đ/người lớn); xác minh tại bến.",
    ),
    "VN-GUIDE:hang-mua": (
        MoneyRange(lower=100_000, upper=100_000),
        "Vé tham khảo vào cổng Hang Múa (100.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:co-do-hoa-lu": (
        MoneyRange(lower=20_000, upper=20_000),
        "Vé tham khảo Khu di tích Cố đô Hoa Lư (20.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:ngu-hanh-son": (
        MoneyRange(lower=40_000, upper=55_000),
        "Vé tham khảo Danh thắng Ngũ Hành Sơn (40.000–55.000đ/người, tùy thang máy/động); xác minh tại cổng.",
    ),
    "VN-GUIDE:bao-tang-cham": (
        MoneyRange(lower=60_000, upper=60_000),
        "Vé tham khảo Bảo tàng Điêu khắc Chăm Đà Nẵng (60.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:dinh-doc-lap": (
        MoneyRange(lower=40_000, upper=65_000),
        "Vé tham khảo Dinh Độc Lập (40.000–65.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:bao-tang-chung-tich": (
        MoneyRange(lower=40_000, upper=40_000),
        "Vé tham khảo Bảo tàng Chứng tích Chiến tranh (40.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:dai-noi-hue": (
        MoneyRange(lower=200_000, upper=200_000),
        "Vé tham khảo Đại Nội Huế – Hoàng thành (200.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:lang-khai-dinh": (
        MoneyRange(lower=150_000, upper=150_000),
        "Vé tham khảo Lăng Khải Định (150.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:van-mieu": (
        MoneyRange(lower=70_000, upper=70_000),
        "Vé tham khảo Văn Miếu – Quốc Tử Giám (70.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:hoang-thanh-thang-long": (
        MoneyRange(lower=100_000, upper=100_000),
        "Vé tham khảo Hoàng thành Thăng Long (100.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:bao-tang-dan-toc-hoc": (
        MoneyRange(lower=40_000, upper=40_000),
        "Vé tham khảo Bảo tàng Dân tộc học Việt Nam (40.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:thap-ba-ponagar": (
        MoneyRange(lower=30_000, upper=30_000),
        "Vé tham khảo Tháp Bà Ponagar (30.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:vien-hai-duong-hoc": (
        MoneyRange(lower=40_000, upper=40_000),
        "Vé tham khảo Viện Hải dương học Nha Trang (40.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:vuon-hoa-da-lat": (
        MoneyRange(lower=100_000, upper=100_000),
        "Vé tham khảo Vườn hoa Thành phố Đà Lạt (100.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:dinh-bao-dai": (
        MoneyRange(lower=40_000, upper=50_000),
        "Vé tham khảo Dinh Bảo Đại (40.000–50.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:ban-cat-cat": (
        MoneyRange(lower=150_000, upper=150_000),
        "Vé tham khảo Bản Cát Cát (150.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:nui-ham-rong": (
        MoneyRange(lower=70_000, upper=70_000),
        "Vé tham khảo Khu du lịch Núi Hàm Rồng (70.000đ/người lớn); xác minh tại cổng.",
    ),
    "VN-GUIDE:bao-tang-quang-ninh": (
        MoneyRange(lower=40_000, upper=40_000),
        "Vé tham khảo Bảo tàng Quảng Ninh (40.000đ/người lớn); xác minh tại cổng.",
    ),
}

# Public spaces, religious sites, markets, parks, and beaches with free gate entry.
_FREE_ENTRY_POI_IDS: frozenset[str] = frozenset(
    {
        # Cần Thơ
        "VN-GUIDE:ben-ninh-kieu",
        "VN-GUIDE:cau-di-bo",
        "VN-GUIDE:chua-ong-can-tho",
        "VN-GUIDE:phat-hoc",
        "VN-GUIDE:chinh-toa-ct",
        "VN-GUIDE:cho-co-can-tho",
        "VN-GUIDE:cho-xuan-khanh",
        "VN-GUIDE:cho-tay-do",
        "VN-GUIDE:luu-huu-phuoc",
        "VN-GUIDE:hung-vuong",
        "VN-GUIDE:an-binh",
        "VN-GUIDE:dinh-tan-an",
        "VN-GUIDE:dinh-binh-thuy",
        "VN-GUIDE:nam-nha",
        "VN-GUIDE:munirensay",
        "VN-GUIDE:thien-vien-phuong-nam",
        "VN-GUIDE:hung-ct",
        # Đà Nẵng & Hội An
        "VN-GUIDE:bien-my-khe",
        "VN-GUIDE:bien-son-tra",
        "VN-GUIDE:bien-an-bang",
        "VN-GUIDE:cau-rong",
        "VN-GUIDE:cau-tinh-yeu",
        "VN-GUIDE:song-han",
        "VN-GUIDE:cho-han",
        "VN-GUIDE:cho-con",
        "VN-GUIDE:cho-son-tra",
        "VN-GUIDE:nha-tho-con-ga",
        "VN-GUIDE:chua-linh-ung",
        "VN-GUIDE:pho-da",
        "VN-GUIDE:phuoc-ninh",
        "VN-GUIDE:apec",
        "VN-GUIDE:bien-dong",
        "VN-GUIDE:ho-nghinh",
        # Hà Nội, TP.HCM, Huế, Đà Lạt, Sa Pa, Hạ Long, Nha Trang, Phú Quốc, Ninh Bình
        "VN-GUIDE:ho-hoan-kiem",
        "VN-GUIDE:buu-dien-trung-tam",
        "VN-GUIDE:ben-bach-dang",
        "VN-GUIDE:chua-thien-mu",
        "VN-GUIDE:cau-trang-tien",
        "VN-GUIDE:ho-xuan-huong",
        "VN-GUIDE:thien-vien-truc-lam",
        "VN-GUIDE:nha-tho-da-sapa",
        "VN-GUIDE:cong-vien-hoa-ha-long",
        "VN-GUIDE:chua-long-son",
        "VN-GUIDE:bai-bien-tran-phu",
        "VN-GUIDE:dinh-cau",
        "VN-GUIDE:chua-ho-quoc",
        "VN-GUIDE:bai-sao",
        "VN-GUIDE:phat-diem",
        "VN-GUIDE:thuy-son",
        "VN-GUIDE:nha-tho-nb",
        "VN-GUIDE:cho-nam-tang",
        "VN-GUIDE:van-hoa-trang-an",
        "VN-GUIDE:non-nuoc",
        "VN-GUIDE:ky-lan",
        "VN-GUIDE:canh-dieu",
    }
)

_FREE_ENTRY_NAME_KEYWORDS: tuple[str, ...] = (
    "chua ",
    "nha tho ",
    "thien vien ",
    "dinh than ",
    "ben ninh kieu",
    "cau di bo ninh kieu",
    "cho co can tho",
    "cho han",
    "cho con",
    "cho dem ",
    "cong vien ",
    "bai bien ",
    "pho co hoa lu",
    "ho hoan kiem",
    "cau rong",
    "cau tinh yeu",
    "cau trang tien",
    "ho xuan huong",
    "ben bach dang",
    "duong di bo ",
    "quang truong ",
    "nui ky lan",
    "nui non nuoc",
    "nui canh dieu",
)


def _normalize_vi(text: str) -> str:
    folded = text.replace("đ", "d").replace("Đ", "d")
    stripped = "".join(
        ch for ch in unicodedata.normalize("NFKD", folded) if not unicodedata.combining(ch)
    )
    return " ".join(stripped.lower().split())


def _is_free_entry_name(name: str | None) -> bool:
    if not name:
        return False
    norm = _normalize_vi(name)
    if norm.startswith("cho ") and not norm.startswith("cho noi"):
        return True
    return any(kw in norm for kw in _FREE_ENTRY_NAME_KEYWORDS)

_INTERCITY_QUOTES: dict[str, tuple[str, MoneyRange, str]] = {
    "car": (
        "group_leg",
        MoneyRange(lower=250_000, upper=450_000),
        "Ước tính tham khảo chi phí nhiên liệu/cầu đường hoặc xe liên tỉnh theo chặng tại Việt Nam.",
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
        MoneyRange(lower=25_000, upper=60_000),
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
            unit_price_range_vnd=MoneyRange(lower=500_000, upper=800_000),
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
            unit_price_range_vnd=MoneyRange(lower=60_000, upper=90_000),
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id="A-REF-FOOD",
            assumption_text=(
                "Ước tính tham khảo chi phí ăn uống phổ thông theo bữa/người tại Việt Nam; "
                "chưa gồm đặc sản cao cấp hoặc đồ uống có cồn."
            ),
        )

    def activity_price(
        self,
        poi_id: str,
        place_id: str,
        *,
        poi_name: str | None = None,
    ) -> PriceQuote | None:
        """Return tiered Vietnam reference ticket estimates (free / curated / OSM fallback)."""
        del place_id
        if poi_id == "VN-GUIDE:pho-co-hoa-lu":
            return PriceQuote(
                unit="person_visit",
                unit_price_range_vnd=MoneyRange(lower=0, upper=0),
                evidence_level="estimate",
                source_ids=("S-HOA-LU-ENTRY",),
                assumption_id="A-HOA-LU-ENTRY",
                assumption_text="Dạo phố cổ miễn phí theo Sở Du lịch Ninh Bình. Không gồm vé thuyền, mua sắm hay dịch vụ.",
            )
        ticket_spec = _REFERENCE_TICKET_PRICES.get(poi_id)
        if ticket_spec is not None:
            unit_range, note = ticket_spec
            slug = poi_id.split(":", 1)[-1].upper().replace("-", "_")
            return PriceQuote(
                unit="person_visit",
                unit_price_range_vnd=unit_range,
                evidence_level="estimate",
                source_ids=(SOURCE_VN_REF_PRICE,),
                assumption_id=f"A-REF-TICKET-{slug}",
                assumption_text=note,
            )
        if poi_id in _FREE_ENTRY_POI_IDS or (
            not poi_id.startswith("VN-GUIDE:") and _is_free_entry_name(poi_name)
        ):
            return PriceQuote(
                unit="person_visit",
                unit_price_range_vnd=MoneyRange(lower=0, upper=0),
                evidence_level="estimate",
                source_ids=(SOURCE_VN_REF_PRICE,),
                assumption_id="A-REF-ACTIVITY-FREE",
                assumption_text=_FREE_ENTRY_ASSUMPTION,
            )
        return PriceQuote(
            unit="person_visit",
            unit_price_range_vnd=MoneyRange(lower=0, upper=50_000),
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id="A-REF-ACTIVITY",
            assumption_text="Vé tham quan ước tính tham khảo tại điểm du lịch nội địa Việt Nam.",
        )

    def cafe_price(self, place_id: str, servings: int) -> PriceQuote:
        # Reserve the full reference food allowance per extra refreshment.
        allowance = self.food_price(place_id).unit_price_range_vnd
        return PriceQuote(
            unit="group_trip",
            unit_price_range_vnd=MoneyRange(
                lower=allowance.lower * servings, upper=allowance.upper * servings
            ),
            evidence_level="estimate",
            source_ids=(SOURCE_VN_REF_PRICE,),
            assumption_id="A-CAFE-ALLOWANCE",
            assumption_text=f"Dự phòng {servings} phần ăn nhẹ và nước theo định mức bữa phổ thông, ngoài bữa chính.",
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
        refs = []
        if "S-HOA-LU-ENTRY" in source_ids:
            refs.append(SourceRefV2(
                id="S-HOA-LU-ENTRY",
                provider="Sở Du lịch Ninh Bình",
                kind="price",
                retrieved_at=self._retrieved_at,
                url="https://sodulich.ninhbinh.gov.vn/vi/tin-tuc-su-kien/pho-co-hoa-lu-1436.html",
                attribution="Phố cổ Hoa Lư · giá vào cửa tham khảo, cần kiểm tra lại trước chuyến đi.",
                provenance_mode="catalog",
            ))
        if SOURCE_VN_REF_PRICE not in source_ids:
            return refs
        return refs + [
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
