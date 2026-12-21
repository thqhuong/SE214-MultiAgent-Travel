"""HeiGIT openrouteservice (Free/Standard tier) adapter for the /api/v2 PlaceCatalog port.

Endpoints on the HeiGIT API gateway: Pelias geocoding (`/pelias/v1/search`), POIs
(`/openpoiservice/v0/pois`) and directions (`/openrouteservice/v2/directions/{profile}`).
The old `api.openrouteservice.org` host answers 410 Gone. The key is sent as the Authorization header, never in a URL.
Geocode and POI requests are "search" calls (≤6 per request, retries included); directions
count only toward the 32 HTTP calls. Results are memoised in the request budget so the
planner asking twice for the same pair does not spend quota twice.

Wire shapes below follow the public ORS docs; verify them on a real key (G-04) before a
public live demo.
"""

import math
import re
from datetime import UTC, datetime
from itertools import pairwise

from app.adapters.http import ProviderHttp, json_body
from app.adapters.trip_matrix import draw_days, load_pairs
from app.core.budget import current_budget
from app.core.catalog_v2 import (
    INTERCITY_MODES,
    LOCAL_MODES,
    CatalogPoi,
    RouteEstimate,
    normalize,
)
from app.core.errors import ApiError, LocationNeedsClarification
from app.core.vn_regional_pois import regional_highlights_for
from app.core.vn_transport_hubs import has_vietnamese_diacritics
from app.models.contracts_v2 import (
    Capability,
    MinuteRange,
    ModeCapability,
    PlaceQueryV2,
    ResolvedPlaceV2,
    SourceRefV2,
)

DEFAULT_BASE_URL = "https://api.heigit.org"
GEOCODE_PATH = "/pelias/v1/search"
POIS_PATH = "/openpoiservice/v0/pois"
DIRECTIONS_PATH = "/openrouteservice/v2/directions"
SOURCE_GEO = "S-ORS-GEO"
SOURCE_POI = "S-ORS-POI"
SOURCE_ROUTE = "S-ORS-ROUTE"
ATTRIBUTION = "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors"

# Only modes ORS really routes. Motorbike has road data but no motorbike profile.
PROFILES = {"car": "driving-car", "walk": "foot-walking"}
ROAD_REFERENCE_ONLY = {"motorbike"}

# ORS POI category groups → contract interest tags (matched by group *name* in responses).
POI_GROUPS = {
    "arts_and_culture": "culture",
    "historic": "culture",
    "tourism": "culture",
    "natural": "nature",
    "sustenance": "food",
    "leisure_and_entertainment": "relaxation",
}
# Group IDs from the live `{"request": "list"}` call on api.heigit.org (checked 2026-11-27).
# An unknown ID, or more than 5 IDs (openpoiservice `maximum_categories: 5`), makes the
# gateway answer 400. arts_and_culture (130) is left out of the filter: culture is still
# covered by historic + tourism, and POIs that also carry it are still classified.
MAX_POI_GROUPS = 5
POI_GROUP_IDS_BY_NAME = {
    "historic": 220,
    "leisure_and_entertainment": 260,
    "natural": 330,
    "sustenance": 560,
    "tourism": 620,
}
POI_GROUP_IDS = sorted(POI_GROUP_IDS_BY_NAME.values())
POI_BUFFER_METERS = 2000
POI_LIMIT = 100
# Policy estimate (api-contract-v1 §6) when the provider has no dwell evidence.
POLICY_VISIT_RANGE = MinuteRange(lower=30, upper=120)
POLICY_VISIT_NOTE = (
    "Nguồn POI không có thời lượng tham quan; dùng khoảng ước tính chính sách 30–120 phút."
)
GEO_SIZE = 10
_BORDER_AVOID_MAX_METERS = 95_000

# Interior exclusion polygons strictly inside Laos and Cambodia with clearance from VN border roads
# so valid border destinations (Dien Bien, Tay Ninh, Chau Doc, Ha Tien, Phu Quoc) are not flagged.
_LAOS_INTERIOR_POLY: tuple[tuple[float, float], ...] = (
    (100.1, 20.5),
    (102.0, 21.8),
    (102.6, 20.8),
    (103.8, 20.1),
    (104.0, 19.1),
    (104.85, 18.2),
    (105.3, 17.4),
    (106.1, 16.5),
    (106.8, 15.8),
    (107.1, 14.7),
    (105.8, 14.2),
    (100.1, 16.0),
)
_CAMBODIA_INTERIOR_POLY: tuple[tuple[float, float], ...] = (
    (102.5, 14.2),
    (107.1, 14.6),
    (107.2, 13.5),
    (107.2, 12.4),
    (106.3, 12.15),
    (105.75, 11.8),
    (105.85, 11.05),
    (105.1, 10.95),
    (104.8, 10.78),
    (104.3, 10.58),
    (102.5, 10.58),
)
# Ordered North -> South along the QL1A coastal/domestic corridor.
_VN_CORRIDOR_WAYPOINTS: tuple[tuple[float, float], ...] = (
    (105.6923, 18.6796),  # Vinh
    (106.6223, 17.4689),  # Dong Hoi
    (108.2022, 16.0544),  # Da Nang
    (109.1460, 13.8050),  # Quy Nhon / Tuy Phuoc QL1A
    (109.0990, 12.2610),  # Nha Trang / Dien Khanh QL1A
    (108.0830, 10.9460),  # Phan Thiet QL1A
)


def _decode_polyline(encoded: str) -> list[tuple[float, float]]:
    """Decode an ORS/Google encoded polyline (1e-5) into (lon, lat) pairs."""
    if not encoded or len(encoded) > 500_000:
        return []
    points: list[tuple[float, float]] = []
    idx = 0
    length = len(encoded)
    lat = 0
    lon = 0
    while idx < length:
        for is_lon in (False, True):
            result = 0
            shift = 0
            while True:
                if idx >= length or shift > 30:
                    return []
                byte = ord(encoded[idx]) - 63
                idx += 1
                if byte < 0 or byte > 63:
                    return []
                result |= (byte & 0x1F) << shift
                shift += 5
                if byte < 0x20:
                    break
            delta = ~(result >> 1) if (result & 1) else (result >> 1)
            if is_lon:
                lon += delta
            else:
                lat += delta
        lat_f = lat / 1e5
        lon_f = lon / 1e5
        if abs(lat_f) > 90 or abs(lon_f) > 180:
            return []
        points.append((lon_f, lat_f))
    return points


def _point_in_polygon(
    lon: float, lat: float, polygon: tuple[tuple[float, float], ...]
) -> bool:
    inside = False
    n = len(polygon)
    j = n - 1
    for i in range(n):
        xi, yi = polygon[i]
        xj, yj = polygon[j]
        if (yi > lat) != (yj > lat):
            intersect_x = (xj - xi) * (lat - yi) / (yj - yi) + xi
            if lon < intersect_x:
                inside = not inside
        j = i
    return inside


def _route_leaves_vietnam(encoded: str | None) -> bool:
    """Return True if a decoded polyline enters neighboring Laos, Cambodia, or north of VN."""
    if not encoded:
        return False
    points = _decode_polyline(encoded)
    if len(points) < 2:
        return False
    step = max(1, len(points) // 120)
    indices = list(range(0, len(points), step))
    if indices[-1] != len(points) - 1:
        indices.append(len(points) - 1)
    for i in indices:
        lon, lat = points[i]
        if (
            lat > 23.5
            or _point_in_polygon(lon, lat, _LAOS_INTERIOR_POLY)
            or _point_in_polygon(lon, lat, _CAMBODIA_INTERIOR_POLY)
        ):
            return True
    return False


def _vn_corridor_waypoints(
    start: tuple[float, float], end: tuple[float, float]
) -> list[tuple[float, float]]:
    """Return domestic QL1A corridor waypoints ordered along the travel direction."""
    low_lat = min(start[1], end[1]) + 0.6
    high_lat = max(start[1], end[1]) - 0.6
    pts = [wp for wp in _VN_CORRIDOR_WAYPOINTS if low_lat < wp[1] < high_lat]
    if pts:
        return list(reversed(pts)) if start[1] < end[1] else pts
    mid_lat = (start[1] + end[1]) / 2
    mid_lon = (start[0] + end[0]) / 2
    nearest = min(_VN_CORRIDOR_WAYPOINTS, key=lambda wp: abs(wp[1] - mid_lat))
    if abs(nearest[1] - mid_lat) <= 1.5 and abs(nearest[0] - mid_lon) <= 3.0:
        return [nearest]
    return []


def _parse_route_response(response) -> RouteEstimate | None:
    if not response.is_success:
        return None
    routes = json_body(response).get("routes") or []
    summary = routes[0].get("summary", {}) if routes else {}
    if "duration" not in summary or "distance" not in summary:
        return None
    seconds = float(summary["duration"])
    # Reuse the encoded geometry from this directed, request-scoped estimate.
    # A malformed optional path must never invalidate time and cost evidence.
    path = routes[0].get("geometry")
    if not isinstance(path, str) or not 4 <= len(path) <= 500_000:
        path = None
    return RouteEstimate(
        distance_meters=round(float(summary["distance"])),
        duration_minutes=MinuteRange(
            lower=math.floor(seconds / 60), upper=math.ceil(seconds / 60)
        ),
        source_ids=(SOURCE_ROUTE,),
        route_polyline=path,
    )

_ADMIN_PREFIXES = (
    "thanh pho ",
    "tp ",
    "tinh ",
    "thi xa ",
    "huyen ",
    "quan ",
    "thi tran ",
)
_ADMIN_SUFFIXES = (" city", " province", " district", " town")
_PLACE_ALIASES = {
    "tphcm": "hochiminh",
    "tphochiminh": "hochiminh",
    "hcm": "hochiminh",
    "saigon": "hochiminh",
    "hn": "hanoi",
}
_LAYER_PRIORITY = {
    "locality": 0,
    "localadmin": 1,
    "county": 2,
    "region": 3,
    "macrocounty": 4,
    "neighbourhood": 5,
}
_NOISE_CATEGORIES = frozenset(
    {
        "pitch",
        "track",
        "playground",
        "swimming_pool",
        "sports_centre",
        "stadium",
        "fitness_station",
        "water",
        "drain",
        "ditch",
        "parking",
        "bench",
        "toilets",
        "drinking_water",
        "nightclub",
        "bar",
        "pub",
        "biergarten",
        "casino",
        "hotel",
        "guest_house",
        "hostel",
        "motel",
        "apartment",
        "resort",
        "chalet",
        "camp_site",
        "caravan_site",
        "bridge",
        "wayside_cross",
        "wayside_shrine",
        "information",
        "atm",
        "bank",
        "fuel",
        "charging_station",
        "pharmacy",
        "hospital",
        "clinic",
        "doctors",
        "dentist",
        "school",
        "kindergarten",
        "university",
        "college",
        "office",
        "convenience",
        "supermarket",
        "mall",
        "fast_food",
        "post_office",
        "police",
        "fire_station",
        "townhall",
        "courthouse",
        "embassy",
        "cemetery",
        "grave_yard",
        "club",
        "stripclub",
        "adult_gaming_centre",
        "canteen",
        "food_court",
        "ice_cream",
        "juice_bar",
        "bakery",
        "pastry",
        "beverage",
        "souvenir",
        "gift",
        "department_store",
        "mini_market",
        "kiosk",
    }
)
_JUNK_POI_EXACT = frozenset(
    {
        "bruecke",
        "brucke",
        "bridge",
        "unnamed",
        "no name",
        "unknown",
        "cong vien",
        "nha hang",
        "quan an",
        "pho",
        "bun",
        "com",
        "cho",
        "bia co",
        "bai dau xe",
        "bai do xe",
        "bai giu xe",
    }
)
_JUNK_SUBSTRINGS = (
    "can tin",
    "cantin",
    "canteen",
    "bai dau xe",
    "bai do xe",
    "bai giu xe",
    "free ship",
    "souvenir",
    "minimart",
    "sieu thi",
    "mi cay",
    "kem xoi",
    "karaoke",
    "billiards",
    "coffee house",
    "khuon vien",
    "dai hoc",
    "hoc vien",
    "truong ",
    "ky tuc xa",
    "vuon bang",
    "san van dong",
    "nha thi dau",
    "uy ban",
    "tru so",
    "benh vien",
    "tram y te",
    "nghia trang",
    "nha van hoa",
    "nha thieu nhi",
)
_PRIMARY_VN_TOURIST_PROVINCE = {
    "hanoi": "hanoi",
    "hochiminh": "hochiminh",
    "danang": "danang",
    "hoian": "quangnam",
    "cantho": "cantho",
    "ninhbinh": "ninhbinh",
    "hue": "thuathienhue",
    "dalat": "lamdong",
    "nhatrang": "khanhhoa",
    "halong": "quangninh",
    "sapa": "laocai",
    "phuquoc": "kiengiang",
    "vungtau": "bariavungtau",
    "quynhon": "binhdinh",
    "haiphong": "haiphong",
}
_JUNK_TOKENS = frozenset({"club", "lounge", "karaoke", "plaza", "pub", "bar", "gym", "fitness"})
_FAMOUS_BRIDGES = frozenset(
    {
        "cau rong",
        "cau vang",
        "chua cau",
        "cau nhat ban",
        "cau trang tien",
        "cau truong tien",
        "cau long bien",
        "cau the huc",
        "cau anh sao",
        "cau can tho",
        "cau song han",
        "cau bai chay",
        "cau tinh yeu",
        "cau my thuan",
        "cau thuan phuoc",
        "cau tran thi ly",
    }
)
_LANDMARK_PREFIXES = (
    "chua ",
    "den ",
    "bao tang ",
    "cong vien ",
    "ho ",
    "nui ",
    "hang ",
    "dong ",
    "pho co",
    "quang truong ",
    "vuon ",
    "khu du lich ",
    "thap ",
    "lang ",
    "dinh ",
    "nha tho ",
    "bai bien ",
    "bien ",
    "thac ",
    "cho ",
    "ben ",
    "mieu ",
    "phu ",
    "van mieu",
    "kinh thanh",
    "hoang thanh",
)
_PRIORITY_CATEGORIES = frozenset(
    {
        "attraction",
        "museum",
        "monument",
        "memorial",
        "temple",
        "pagoda",
        "viewpoint",
        "park",
        "garden",
        "theme_park",
        "zoo",
        "artwork",
        "gallery",
        "castle",
        "ruins",
        "archaeological_site",
        "beach",
        "peak",
        "cave_entrance",
        "waterfall",
        "historic",
        "marketplace",
    }
)
_OSM_HOURS_RE = re.compile(r"(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})")


def _capability(mode: str) -> Capability:
    if mode in PROFILES:
        return "supported"
    return "road_reference_only" if mode in ROAD_REFERENCE_ONLY else "unavailable"


def _canonical_place(text: str) -> str:
    """Normalize Vietnamese/English admin names so 'Thành phố Hồ Chí Minh' matches 'Ho Chi Minh City'."""
    normed = normalize(re.sub(r"[.\-_,/]+", " ", text))
    for prefix in _ADMIN_PREFIXES:
        if normed.startswith(prefix):
            normed = normed[len(prefix) :].strip()
            break
    for suffix in _ADMIN_SUFFIXES:
        if normed.endswith(suffix):
            normed = normed[: -len(suffix)].strip()
            break
    compact = normed.replace(" ", "")
    return _PLACE_ALIASES.get(compact, compact)


def _parse_osm_opening_hours(raw: str | None) -> str | None:
    """Extract normalized 'HH:MM-HH:MM' window from OSM opening_hours when available."""
    if not raw or not isinstance(raw, str):
        return None
    cleaned = raw.strip()
    if cleaned == "24/7":
        return "00:00-23:59"
    match = _OSM_HOURS_RE.search(cleaned)
    if not match:
        return None
    oh, om, ch, cm = (int(g) for g in match.groups())
    if ch == 24 and cm == 0:
        ch, cm = 23, 59
    if not (0 <= oh <= 23 and 0 <= om <= 59 and 0 <= ch <= 23 and 0 <= cm <= 59):
        return None
    if oh * 60 + om >= ch * 60 + cm:
        return None
    return f"{oh:02d}:{om:02d}-{ch:02d}:{cm:02d}"


def _is_low_quality_poi_name(name: str) -> bool:
    """Filter out obvious foreign stubs, unnamed markers, numeric codes, eateries/clubs & bridges."""
    normed = normalize(re.sub(r"[.\-_,/]+", " ", name))
    if len(normed) < 3 or normed.isdigit() or normed in _JUNK_POI_EXACT:
        return True
    if any(sub in normed for sub in _JUNK_SUBSTRINGS):
        return True
    if set(normed.split()) & _JUNK_TOKENS:
        return True
    return normed.startswith("cau ") and normed not in _FAMOUS_BRIDGES


def _loose(text: str) -> str:
    """Pelias spells provinces unaccented and sometimes joined ("Hanoi"); compare without spaces."""
    return _canonical_place(text)


class OrsCatalog:
    data_mode = "live"

    def __init__(
        self,
        http: ProviderHttp,
        *,
        base_url: str = DEFAULT_BASE_URL,
        enable_regional_highlights: bool = False,
        enable_trip_matrix: bool = False,
    ) -> None:
        self.http = http
        self.base_url = base_url.rstrip("/")
        self.enable_regional_highlights = enable_regional_highlights
        self.enable_trip_matrix = enable_trip_matrix

    # --- capabilities ---

    def capabilities(self) -> tuple[list[ModeCapability], list[ModeCapability]]:
        return (
            [ModeCapability(mode=m, capability=_capability(m)) for m in INTERCITY_MODES],
            [ModeCapability(mode=m, capability=_capability(m)) for m in LOCAL_MODES],
        )

    # --- places ---

    def _geocode(self, text: str, size: int) -> list[ResolvedPlaceV2]:
        response = self.http.request(
            "search",
            "GET",
            f"{self.base_url}{GEOCODE_PATH}",
            params={"text": text, "boundary.country": "VN", "size": size},
        )
        by_key: dict[tuple[str, str], tuple[int, int, ResolvedPlaceV2]] = {}
        cache = current_budget().cache
        for idx, feature in enumerate(json_body(response).get("features", [])):
            props = feature.get("properties", {})
            coords = feature.get("geometry", {}).get("coordinates")
            # The HeiGIT gateway sends only `country_a` ("VNM"); older Pelias also sent country_code.
            country = (props.get("country_code") or props.get("country_a") or "").upper()
            if country not in ("VN", "VNM") or not coords:
                continue
            name = props.get("name")
            province = props.get("region") or props.get("macroregion") or name
            layer = str(props.get("layer") or "").lower()
            if not name or layer == "address":
                continue
            key = (_canonical_place(name), _canonical_place(province))
            prio = _LAYER_PRIORITY.get(layer, 10)
            place = ResolvedPlaceV2(
                place_id=f"ORS:{props.get('gid') or props.get('id') or name}",
                name=name,
                province=province,
                coordinates=(float(coords[0]), float(coords[1])),
                source_ids=[SOURCE_GEO],
            )
            existing = by_key.get(key)
            if existing is None or (prio, idx) < (existing[0], existing[1]):
                by_key[key] = (prio, idx, place)
        ordered = [item[2] for item in sorted(by_key.values(), key=lambda x: (x[0], x[1]))]
        for place in ordered:
            cache[("place", place.place_id)] = place
        return ordered

    def search(self, query: str, *, limit: int) -> list[ResolvedPlaceV2]:
        places = self._geocode(query, limit)
        plain = normalize(query)
        budget = current_budget()
        if (
            places
            and plain != query.casefold()
            and budget.search_calls < budget.limits.search_calls
            and not any(_loose(p.name) == _loose(query) for p in places)
        ):
            # Some Pelias localities are indexed only under accent-free spellings.
            extra = self._geocode(plain, GEO_SIZE)
            matches = [p for p in extra if _loose(p.name) == _loose(query)]
            return (matches + places)[:limit]
        return places

    def resolve(self, query: PlaceQueryV2, *, field: str) -> ResolvedPlaceV2:
        text = f"{query.query}, {query.province}" if query.province else query.query
        places = self._geocode(text, GEO_SIZE)
        needle = _loose(query.query)
        exact = [p for p in places if _loose(p.name) == needle]
        if query.province:
            province = _loose(query.province)
            exact = [p for p in exact if _loose(p.province) == province]
        budget = current_budget()
        plain = normalize(query.query)
        # Pelias can return only the province for a qualified locality query.
        # Reserve a search for POIs and never accept a fuzzy result from the retry.
        if (
            not exact
            and plain != text.casefold()
            and budget.search_calls + 1 < budget.limits.search_calls
        ):
            alternate = self._geocode(plain, GEO_SIZE)
            matches = [p for p in alternate if _loose(p.name) == needle]
            if matches:
                places = matches
                exact = [
                    p for p in matches
                    if not query.province or _loose(p.province) == _loose(query.province)
                ]
        if len(exact) == 1:
            return exact[0]
        if self.enable_regional_highlights and not query.province and len(exact) > 1:
            expected_prov = _PRIMARY_VN_TOURIST_PROVINCE.get(needle)
            if expected_prov:
                preferred = [p for p in exact if _loose(p.province) == expected_prov]
                if len(preferred) == 1:
                    return preferred[0]
        # boundary.country=VN means "no hit" may also be a foreign place; either way the user
        # must clarify. Never auto-pick the first fuzzy hit.
        suggestions = [
            {"query": p.name, "province": p.province, "label": f"{p.name}, {p.province}"}
            for p in (exact or places)[:5]
        ]
        raise LocationNeedsClarification(field, query.query, suggestions)

    # --- POIs and routes ---

    def _coordinates(self, place_id: str) -> tuple[float, float] | None:
        place = current_budget().cache.get(("place", place_id))
        return place.coordinates if place else None

    def list_pois(self, place_id: str) -> list[CatalogPoi]:
        center = self._coordinates(place_id)
        if center is None:
            return []
        pois = self._nearby(center)
        if not self.enable_regional_highlights:
            return pois
        merged = self._merge_with_regional_highlights(place_id, pois)
        budget = current_budget()
        if (
            sum(p.dining == "meal" and bool(p.opening_hours) for p in merged) < 2
            and budget.search_calls < budget.limits.search_calls
            and budget.remaining_seconds() > 40
        ):
            cluster = next((p for p in merged if not p.dining and p.coordinates != center), None)
            if cluster:
                try:
                    more = self._nearby(cluster.coordinates)
                except ApiError:
                    return merged
                merged = self._merge_with_regional_highlights(place_id, [*pois, *more])
        return merged

    def discover(self, place_id: str, days: int) -> list[CatalogPoi]:
        """Use geographically distinct clusters only for longer live requests."""
        if days < 3 or not self.enable_trip_matrix or not self.enable_regional_highlights:
            return self.list_pois(place_id)
        budget = current_budget()
        place = budget.cache.get(("place", place_id))
        if not place or not place.coordinates:
            return []
        centers = [place.coordinates]
        results = self._nearby(place.coordinates)
        merged = self._merge_with_regional_highlights(place_id, results, extended=True)
        candidates = [p.coordinates for p in merged if not p.dining and p.coordinates]
        # Keep the route budget for longer trips when the first cluster and the
        # regional catalog already cover four sights and two meal choices per day.
        if (len(candidates) >= 4 * days
                and sum(p.dining == "meal" and bool(p.opening_hours) for p in merged) >= 2 * days):
            return merged
        while (len(centers) < min(3, days) and budget.search_calls < budget.limits.search_calls
               and budget.remaining_seconds() > 40 and candidates):
            def separation(point):
                return min(math.dist(point, c) for c in centers)

            point = max(candidates, key=separation)
            if separation(point) < 0.025:
                break
            centers.append(point)
            try:
                results.extend(self._nearby(point))
            except ApiError:
                break
        return self._merge_with_regional_highlights(place_id, results, extended=True)

    def prime_matrix(self, center, mode, ranked, dining) -> None:
        if self.enable_trip_matrix and mode in PROFILES:
            stops = [*ranked[:26], *[p for p in dining if p.opening_hours][:21]]
            locations = list(dict.fromkeys([center, *(p.coordinates for p in stops if p.coordinates)]))
            load_pairs(self.http, self.base_url, PROFILES[mode], locations, SOURCE_ROUTE)

    def prime_day_routes(self, mode: str, paths: list[list[tuple[float, float]]]) -> None:
        """Batch missing directed legs. Never apportion a whole-route summary by distance."""
        budget = current_budget()
        cache = budget.cache
        profile = PROFILES.get(mode)
        if (not self.enable_trip_matrix or not profile or cache.get("no_segments")
                or budget.remaining_seconds() < 7
                or budget.external_http_calls + 2 > budget.limits.external_http_calls):
            return
        points = []
        missing = set()
        for path in paths:
            for a, b in pairwise(path):
                if (a == b or ("matrix", profile, a, b) in cache
                        or ("route", profile, a, b) in cache or (a, b) in missing):
                    continue
                if not points or points[-1] != a:
                    points.append(a)
                points.append(b)
                missing.add((a, b))
        if len(missing) < 2 or len(points) > 48:
            return
        try:
            res = self.http.request(
                "route", "POST", f"{self.base_url}{DIRECTIONS_PATH}/{profile}",
                json={"coordinates": points, "geometry": False, "instructions": True},
            )
            segments = json_body(res)["routes"][0]["segments"]
            if len(segments) != len(points) - 1:
                raise ValueError("missing route segments")
            estimates = {}
            for a, b, segment in zip(points, points[1:], segments):
                if (a, b) not in missing:
                    continue
                seconds, meters = segment["duration"], segment["distance"]
                if not all(type(x) in (float, int) and math.isfinite(x) and x > 0
                           for x in (seconds, meters)):
                    raise ValueError("invalid segment")
                estimates["route", profile, a, b] = RouteEstimate(
                    distance_meters=round(meters),
                    duration_minutes=MinuteRange(
                        lower=math.floor(seconds / 60), upper=math.ceil(seconds / 60)
                    ),
                    source_ids=(SOURCE_ROUTE,),
                )
            cache.update(estimates)
            cache["matrix_profile"] = profile  # draw_accepted_days may now request geometry
            cache["directions_segments"] = True
        except ApiError as error:
            if error.code != "PROVIDER_UNAVAILABLE":
                raise
            cache["no_segments"] = True
        except (KeyError, IndexError, TypeError, ValueError, OverflowError):
            cache["no_segments"] = True

    def draw_accepted_days(self, days) -> None:
        if self.enable_trip_matrix:
            draw_days(self.http, self.base_url, days)

    def _nearby(self, center: tuple[float, float]) -> list[CatalogPoi]:
        response = self.http.request(
            "search",
            "POST",
            f"{self.base_url}{POIS_PATH}",
            json={
                "request": "pois",
                "geometry": {
                    "geojson": {"type": "Point", "coordinates": list(center)},
                    "buffer": POI_BUFFER_METERS,
                },
                "filters": {"category_group_ids": POI_GROUP_IDS},
                "limit": POI_LIMIT,
            },
        )
        body = json_body(response)
        collections = body if isinstance(body, list) else [body]
        filtered: list[tuple[tuple[int, int, int, int, int], CatalogPoi]] = []
        fallback: list[CatalogPoi] = []
        seen: set[tuple[str, float, float]] = set()
        for idx, feature in enumerate(
            f for col in collections if isinstance(col, dict) for f in col.get("features", [])
        ):
            poi = self._to_poi(feature)
            if not poi:
                continue
            norm_name = normalize(poi.name)
            identity = (norm_name, *(round(x, 3) for x in poi.coordinates))
            if identity in seen:
                continue
            seen.add(identity)
            fallback.append(poi)
            if not poi.dining and _is_low_quality_poi_name(poi.name):
                continue
            props = feature.get("properties", {})
            cat_names = {
                str(c.get("category_name") or "").lower()
                for c in (props.get("category_ids") or {}).values()
            }
            if cat_names and cat_names <= _NOISE_CATEGORIES:
                continue
            is_sustenance_only = 1 if poi.categories == ("food",) else 0
            is_landmark = bool(cat_names & _PRIORITY_CATEGORIES) or any(
                norm_name.startswith(prefix) for prefix in _LANDMARK_PREFIXES
            )
            is_priority = 0 if is_landmark else 1
            diacritic_rank = 0 if has_vietnamese_diacritics(poi.name) else 1
            has_hours = 0 if poi.opening_hours else 1
            filtered.append(((is_sustenance_only, is_priority, diacritic_rank, has_hours, idx), poi))
        ors_pois = [poi for _, poi in sorted(filtered, key=lambda item: item[0])] if filtered else fallback
        return ors_pois

    def _merge_with_regional_highlights(
        self, place_id: str, ors_pois: list[CatalogPoi], *, extended: bool = False
    ) -> list[CatalogPoi]:
        place = current_budget().cache.get(("place", place_id))
        if place is None:
            return ors_pois
        regional = (regional_highlights_for(place.name, place.province, extended=True)
                    if extended else regional_highlights_for(place.name, place.province))
        dining = [p for p in ors_pois if p.dining or p.categories == ("food",)]
        base_ors = [p for p in ors_pois if p not in dining]
        if len(regional) >= 4:
            base_ors = [
                p
                for p in base_ors
                if has_vietnamese_diacritics(p.name)
                and not normalize(p.name).startswith(("tuong ", "tuong dai ", "cong vien "))
                and normalize(p.name) != "to quoc ghi cong"
            ]
        merged: list[CatalogPoi] = []
        seen_ids: set[str] = set()
        # Prioritize curated iconic regional highlights ahead of supplementary live ORS POIs
        for pool in (regional, base_ors, dining):
            for poi in pool:
                key = normalize(poi.name)
                if poi.poi_id in seen_ids or any(
                    normalize(p.name) == key
                    and max(abs(a-b) for a,b in zip(p.coordinates, poi.coordinates)) < 0.002
                    for p in merged
                ):
                    continue
                seen_ids.add(poi.poi_id)
                merged.append(poi)
        return merged

    @staticmethod
    def _to_poi(feature: dict) -> CatalogPoi | None:
        props = feature.get("properties", {})
        tags = props.get("osm_tags") or {}
        name = tags.get("name")
        coords = feature.get("geometry", {}).get("coordinates")
        if not name or not coords:
            return None
        groups = {c.get("category_group") for c in (props.get("category_ids") or {}).values()}
        cat_set = {POI_GROUPS[g] for g in groups if g in POI_GROUPS}
        cat_names = {
            str(c.get("category_name") or "").lower()
            for c in (props.get("category_ids") or {}).values()
        }
        if cat_names & {"park", "garden", "viewpoint"}:
            cat_set.add("nature")
        if cat_names & {"sauna", "fitness_centre", "gym", "pitch", "swimming_pool",
                        "parking", "nightclub", "karaoke_box", "sports_centre", "massage"}:
            return None
        dining = None
        raw_hours = tags.get("opening_hours")
        if "food" in cat_set:
            norm = normalize(name)
            if (norm.isdigit() or "karaoke" in norm or len(norm) < 3
                    or norm in {"pho", "cafe", "banh mi", "restaurant", "ca phe"}
                    or "bat dong san" in norm):
                return None
            if "cafe" in cat_names or norm.startswith(("cafe ", "coffee ", "ca phe ")):
                dining = "cafe"
            elif cat_names & {"restaurant", "fast_food", "food_court"}:
                dining = "meal"
            elif cat_names:
                return None
            # A partial weekly schedule is not evidence of daily availability.
            if raw_hours and not re.fullmatch(
                r"(?:Mo-Su +)?[0-9]{1,2}:[0-9]{2} *- *[0-9]{1,2}:[0-9]{2}|24/7", raw_hours.strip()
            ):
                raw_hours = None
        categories = tuple(sorted(cat_set))
        return CatalogPoi(
            poi_id=f"ORS-POI:{props.get('osm_type', 'n')}{props.get('osm_id', name)}",
            name=name,
            coordinates=(float(coords[0]), float(coords[1])),
            categories=categories,
            visit_minutes_range=POLICY_VISIT_RANGE,
            source_ids=(SOURCE_POI,),
            visit_minutes_note=POLICY_VISIT_NOTE,
            opening_hours=_parse_osm_opening_hours(raw_hours),
            dining=dining,
        )

    def _route(self, start: tuple[float, float], end: tuple[float, float], mode: str):
        profile = PROFILES.get(mode)
        if profile is None:
            return None
        budget = current_budget()
        cache = budget.cache
        key = ("route", profile, start, end)  # directed: A→B is not assumed equal to B→A
        if key in cache:
            return cache[key]
        url = f"{self.base_url}{DIRECTIONS_PATH}/{profile}"
        response = self.http.request(
            "route",
            "POST",
            url,
            json={"coordinates": [list(start), list(end)]},
            # 404/400 = no routable path between the points (e.g. island without ferry data).
            accept_status=frozenset({400, 404}),
        )
        estimate = _parse_route_response(response)
        if (
            estimate is not None
            and profile == "driving-car"
            and _route_leaves_vietnam(estimate.route_polyline)
            and budget.external_http_calls < budget.limits.external_http_calls
            and budget.remaining_seconds() > 2.0
        ):
            retry_payload: dict | None = None
            if estimate.distance_meters <= _BORDER_AVOID_MAX_METERS:
                retry_payload = {
                    "coordinates": [list(start), list(end)],
                    "options": {"avoid_borders": "all"},
                }
            else:
                waypoints = _vn_corridor_waypoints(start, end)
                if waypoints:
                    retry_payload = {
                        "coordinates": [list(start), *[list(w) for w in waypoints], list(end)]
                    }
            if retry_payload is not None:
                try:
                    retry_response = self.http.request(
                        "route",
                        "POST",
                        url,
                        json=retry_payload,
                        accept_status=frozenset({400, 404}),
                    )
                    retry_estimate = _parse_route_response(retry_response)
                except ApiError:
                    retry_estimate = None
                if retry_estimate is not None and not _route_leaves_vietnam(
                    retry_estimate.route_polyline
                ):
                    estimate = retry_estimate
        cache[key] = estimate
        return estimate

    def intercity_route(self, from_id: str, to_id: str, mode: str) -> RouteEstimate | None:
        start, end = self._coordinates(from_id), self._coordinates(to_id)
        if start is None or end is None:
            return None
        return self._route(start, end, mode)

    def local_route(self, place_id: str, mode: str) -> RouteEstimate | None:
        # The planner asks for one "typical" in-area leg without coordinates; ORS only routes
        # concrete pairs via point_route(), so report unavailable for area-wide lookups.
        return None

    def point_route(
        self, start: tuple[float, float], end: tuple[float, float], mode: str
    ) -> RouteEstimate | None:
        """Route a concrete coordinate pair using OpenRouteService directions."""
        pair = current_budget().cache.get(("matrix", PROFILES.get(mode), start, end))
        return pair or self._route(start, end, mode)

    def sources(self, source_ids: set[str]) -> list[SourceRefV2]:
        kinds = {SOURCE_GEO: "geocoding", SOURCE_POI: "poi", SOURCE_ROUTE: "route"}
        now = datetime.now(UTC)
        return [
            SourceRefV2(
                id=source_id,
                provider="openrouteservice",
                kind=kinds[source_id],
                url="https://openrouteservice.org",
                retrieved_at=now,
                attribution=ATTRIBUTION,
                provenance_mode="live",
            )
            for source_id in sorted(source_ids)
            if source_id in kinds
        ]
