# Hợp đồng API và dữ liệu nội bộ v0

> **Bản nền `/api/v1`:** [Contract v1](api-contract-v1.md) xác định API đích `/api/v2` với timeline, cost manifest và tính khả thi tách biệt. Thiết kế v1 đã thống nhất ngày **07/10/2026**; backend hiện có vẫn là spike `/api/v1`, chưa triển khai v2. Không gán schema mới vào spike v0.

> Trạng thái: **đặc tả nền ngày 04/10/2026; đã có backend spike và test local nhưng chưa có frontend hoặc provider adapter live để xác thực luồng sản phẩm**. Tài liệu giữ hợp đồng v0 giữa các phần việc và lịch sử của spike; thiết kế đích dùng contract v1 đã thống nhất. Tên endpoint/trường có thể chỉnh bằng PR sau spike, nhưng mọi thay đổi phải đồng bộ frontend, backend, test và README. Dữ liệu trong ví dụ JSON là input minh họa, **không phải kết quả API live**.

## 1. Nguyên tắc chung

- Base path `/api/v1`; JSON UTF-8; thời gian theo ISO 8601 có múi giờ, giá trị tiền là VND nguyên không âm. ID trong một response chỉ có nghĩa trong response đó; không hứa lưu lịch trình server-side.
- Public demo dùng **live data** từ provider cho địa danh/POI/tuyến. Test dùng fake/fixture để tái lập và phải được gắn nhãn; không trả fixture trong môi trường public như dữ liệu live.
- Các agent trao đổi đối tượng Pydantic/domain, không trao trực tiếp JSON của HeiGIT. Mỗi trường có tính thực tế phải giữ `source_id` liên kết đến provenance.
- LLM/RAG chỉ tổng hợp có ràng buộc. Địa điểm, tuyến, giờ mở cửa, giá vé và lịch phương tiện không có nguồn phải để `null`/`unavailable`, không điền văn bản có vẻ chắc chắn.
- Một yêu cầu có tối đa **2 lượt lập lại nội bộ** khi vượt ngân sách hoặc vi phạm ràng buộc. Hết lượt thì trả kết quả `partial`/`no_data` với lý do; không lặp vô hạn.

## 2. Endpoints dự kiến

| Phương thức/đường dẫn | Mục đích | Trạng thái |
| --- | --- | --- |
| `GET /healthz` | Kiểm tra tiến trình API còn chạy; **không** khẳng định HeiGIT/Gemini còn quota. | `200 {"status":"ok"}` khi app sẵn sàng nhận request. |
| `GET /api/v1/places/search?q=...&limit=5` | Gợi ý địa danh Việt Nam để người dùng làm rõ tên; dữ liệu từ adapter geocoding. | `200` danh sách có provenance; `422` query không hợp lệ; `503/504` provider lỗi. |
| `POST /api/v1/plans` | Tạo lịch trình hoặc lập lại khi người dùng sửa điều kiện. Server không giữ session. | `200` với `complete`, `partial` hoặc `no_data`; lỗi có envelope chung bên dưới. |

`GET /api/v1/places/search` hỗ trợ UX nhưng không thay xác minh đầu vào trong `POST /api/v1/plans`: backend vẫn phải resolve và kiểm cả origin/destination ở Việt Nam. Nếu địa danh mơ hồ, trả mã `LOCATION_AMBIGUOUS` và gợi ý cách thêm tỉnh/quận, không tự chọn kết quả đầu tiên.

### `PlanRequest`

| Trường | Kiểu/ràng buộc v0 | Ghi chú |
| --- | --- | --- |
| `origin`, `destination` | `PlaceQuery` bắt buộc | `query` 2–120 ký tự; `province` tùy chọn, dùng để phân giải địa danh trùng tên. Chỉ chấp nhận địa điểm trong Việt Nam sau geocoding. |
| `days` | số nguyên 1–5 | Đây là độ dài chuyến, không phải số đêm/đặt phòng. |
| `travelers` | số nguyên 1–10 | Ngân sách là **tổng cho cả nhóm**. Giới hạn trên bảo vệ quota, có thể điều chỉnh qua quyết định scope. |
| `budget_vnd` | số nguyên > 0 | Không chấp nhận tiền âm, số thực hoặc ký hiệu tiền khác. |
| `interests` | mảng 0–5 giá trị trong `nature`, `culture`, `food`, `family`, `relaxation`, `adventure` | Các tag có nhãn tiếng Việt ở UI; không cần trường sở thích tự do ở v0 để giảm PII/prompt injection. |
| `transport.preference` | một trong `suggest`, `car`, `motorbike`, `coach`, `train`, `flight`, `walk`, `other` | `other` cần `transport.label` 2–40 ký tự sau lọc PII. Chọn phương tiện không đồng nghĩa có API tuyến/lịch/giá tương ứng. |
| `constraints.day_start`, `day_end` | `HH:mm`, mặc định 08:00 và 18:00, `start < end` | Giờ địa phương Việt Nam; không khẳng định giờ mở cửa POI nếu provider không có. |
| `constraints.max_daily_travel_minutes` | số nguyên 30–720, mặc định 240 | Giới hạn đi lại/ngày của lịch, không phải cam kết tuyến tối ưu. |
| `start_date` | `YYYY-MM-DD` hoặc `null` | Không có ngày thì lịch dùng “Ngày 1..N”; có ngày vẫn không suy ra giá/giờ mở cửa thời gian thực. |

```json
{
  "origin": {"query": "Hà Nội", "province": "Hà Nội"},
  "destination": {"query": "Ninh Bình", "province": "Ninh Bình"},
  "days": 2,
  "travelers": 2,
  "budget_vnd": 3000000,
  "interests": ["nature", "food"],
  "transport": {"preference": "suggest"},
  "constraints": {
    "day_start": "08:00",
    "day_end": "18:00",
    "max_daily_travel_minutes": 240
  },
  "start_date": null
}
```

Khi sửa yêu cầu, frontend gửi lại toàn bộ `PlanRequest` với trường đã đổi tới cùng endpoint. Không cần `plan_id` cũ để server tìm state. UI nên giữ kết quả cũ đến khi lượt mới thành công hoặc trả lỗi.

### `PlanResponse`

| Trường | Kiểu/ý nghĩa | Quy tắc bắt buộc |
| --- | --- | --- |
| `request_id`, `generated_at` | ID truy vết một request; timestamp | Không chứa key, prompt thô hoặc PII. |
| `status` | `complete`, `partial`, `no_data` | `partial` khi thiếu một phần tuyến/POI/giá; `no_data` khi không thể lập lịch có chứng cứ; không che lỗi thành `complete`. |
| `data_mode` | `live` hoặc `fixture` | Môi trường demo public chỉ được `live`; fixture phải có nhãn dễ thấy. |
| `resolved_locations` | origin/destination có tên chuẩn, tỉnh, tọa độ `[longitude, latitude]`, `source_id` | Không đổi lat/lon; backend xác nhận thuộc Việt Nam. |
| `transport` | lựa chọn/gợi ý thực tế, lý do, `route_support` | Gợi ý phương tiện không thể hiện lịch/giá đã kiểm chứng nếu thiếu API. |
| `days` | mảng `ItineraryDay` từ 1 đến `days` nếu đủ dữ liệu | Mỗi ngày có `stops` và `legs`; `no_data` có thể trả mảng rỗng. Không lặp vô lý cùng POI. |
| `budget` | `BudgetSummary` | Tổng, mức khớp ngân sách và những phần chưa định giá phải nhất quán theo quy tắc dưới. |
| `sources`, `rag_citations` | danh sách provenance | Từng POI/tuyến/giá đã kiểm chứng tham chiếu ID nguồn; nguồn RAG tách khỏi nguồn dữ liệu live. |
| `warnings` | mảng `{code, message, affected_field?}` | Có giải thích tiếng Việt cho dữ liệu thiếu, mode không hỗ trợ, vượt ngân sách, quota/fallback. |

`ItineraryDay` có `day_number`, `stops`, `legs` và `notes`. Một `stop` có `poi_id`, `name`, `coordinates?`, `suggested_visit_minutes`, `source_id` và `opening_hours` chỉ khi nguồn cung cấp. Một `leg` có `from_stop_id`, `to_stop_id`, `mode`, `distance_meters?`, `duration_minutes?`, `source_id?`, `availability` (`supported` hoặc `unavailable`). Không tự gán `distance_meters`/`duration_minutes` khi mode người dùng chọn không có tuyến tương ứng; có thể hiện quãng đường **tham khảo đường bộ** ở trường được gắn nhãn riêng, không dùng để ngầm xác nhận lịch xe/tàu/máy bay.

`SourceRef` gồm `id`, `provider`, `kind`, `url?`, `retrieved_at`, `license_or_attribution?`. `rag_citations` gồm tên tài liệu, URL/đường dẫn nguồn, giấy phép và đoạn tham chiếu ngắn nếu được phép; không đánh đồng đoạn RAG với dữ liệu POI live. UI hiển thị ghi công OpenStreetMap/HeiGIT theo điều khoản áp dụng.

### Quy tắc `BudgetSummary`

Mỗi `item` gồm `category` (`transport`, `stay`, `food`, `activity`, `other`), `amount_vnd: integer|null`, `evidence_level` (`verified`, `estimate`, `unavailable`), `source_id?`, `assumption?`. `verified` chỉ dùng khi có nguồn hợp lệ cho **dịch vụ và thời điểm phù hợp**. `estimate` phải nêu giả định; `unavailable` buộc `amount_vnd = null`.

`known_subtotal_vnd` cộng các item có số tiền. `estimated_total_vnd` chỉ có giá trị khi **mọi hạng mục mà lịch trình cần đều đã được định giá ít nhất ở mức ước tính**; nếu còn item `unavailable`, tổng là `null`. `within_budget` là `false` nếu ngay `known_subtotal_vnd` đã vượt ngân sách hoặc tổng đầy đủ vượt ngân sách; là `null` nếu còn khoản chưa định giá mà subtotal chưa vượt; chỉ là `true` khi tổng đã đủ và không vượt. UI không được gọi `known_subtotal_vnd` là tổng chi phí chuyến đi. Số tiền không âm và tổng được tính trong code, không tin vào phép cộng do LLM sinh. Giá `estimate` phải đến từ giả định/công thức được ghi rõ hoặc nguồn tham khảo phù hợp, không nhận một con số LLM tự đoán.

## 3. Lỗi và trạng thái thiếu dữ liệu

Envelope lỗi chung:

```json
{
  "error": {
    "code": "LOCATION_AMBIGUOUS",
    "message": "Tên điểm đến chưa đủ rõ. Hãy thêm tỉnh hoặc quận/huyện.",
    "retryable": false,
    "details": {"field": "destination"}
  },
  "request_id": "example-request-id"
}
```

| HTTP | `error.code` | Khi nào |
| --- | --- | --- |
| 422 | `INVALID_INPUT`, `OUTSIDE_VIETNAM`, `LOCATION_AMBIGUOUS` | Sai schema, địa điểm ngoài Việt Nam, hoặc geocode không đủ chắc chắn. |
| 429 | `REQUEST_LIMIT_REACHED` | Giới hạn request do ứng dụng đặt để bảo vệ quota. `Retry-After` nếu xác định được. |
| 503 | `PROVIDER_QUOTA_EXHAUSTED`, `PROVIDER_UNAVAILABLE`, `MODEL_UNAVAILABLE` | Provider không dùng được; chỉ trả `partial` nếu các phần còn lại đủ chứng cứ và đã có fallback được test. |
| 504 | `PROVIDER_TIMEOUT` | Timeout upstream; không thử vô hạn hoặc chuyển sang paid tier. |
| 500 | `INTERNAL_ERROR` | Lỗi nội bộ đã ghi log an toàn, không lộ secret/stack trace cho client. |

Provider trả danh sách POI rỗng nhưng vẫn hoạt động là trạng thái nghiệp vụ `no_data` kèm warning `NO_POI_FOUND`, không giả danh lỗi mạng. Tuyến không hỗ trợ được ghi `partial` và `ROUTE_MODE_UNSUPPORTED`. Dữ liệu live có thể thiếu, nhưng phải luôn phân biệt với fixture.

## 4. Hợp đồng giữa các agent và provider

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant API as FastAPI
    participant C as Coordinator/LangGraph
    participant P as Places/Route adapter
    participant K as RAG + Gemini adapter
    participant A as POI Agent
    participant I as Planning Agent
    participant B as Budget Agent
    UI->>API: POST /api/v1/plans
    API->>C: PlanRequest đã validate
    C->>P: Resolve origin/destination + POI/route
    P-->>C: Dữ liệu chuẩn hóa + SourceRef
    C->>K: Chỉ dữ liệu công cộng + đoạn RAG hợp lệ
    K-->>C: Tóm tắt/citation có schema hoặc lỗi
    C->>A: Place context + POI
    A-->>C: POI shortlist có nguồn
    C->>I: Shortlist + constraints
    I-->>C: ItineraryDay[]
    C->>B: Itinerary + budget
    B-->>C: BudgetSummary + cảnh báo
    C-->>API: PlanResponse hoặc lỗi (tối đa 2 lượt lập lại)
    API-->>UI: JSON + trạng thái minh bạch
```

| Thành phần | Đầu vào | Đầu ra / bất biến |
| --- | --- | --- |
| Places/Route adapter | PlaceQuery, tọa độ đã resolve, mode hợp lệ | `ResolvedPlace`, `PoiCandidate[]`, `RouteEstimate?`, `SourceRef[]`; không trả raw schema provider vào domain. |
| POI/Local Experience Agent | điểm đến, POI thật, sở thích, đoạn RAG nếu có | shortlist POI; mọi POI giữ source; RAG chỉ bổ sung ngữ cảnh. |
| Itinerary Planning Agent | shortlist, số ngày, khung giờ, route estimates | lịch có ngày/stops/legs, không trùng vô lý, báo thiếu tuyến/giờ mở cửa. |
| Budget Estimation Agent | lịch, số người, ngân sách, nguồn giá nếu có | itemized cost, tổng/tính đủ hoặc null, cảnh báo vượt ngân sách; tự tính số học trong code. |
| Coordinator | request và mọi kết quả trên | state request-scoped, chuyển trạng thái hữu hạn, tối đa 2 lượt lập lại, không lưu server-side. |

## 5. Kiểm thử hợp đồng trước khi tích hợp

- Backend/Pydantic: input thiếu, số âm, `days=0/6`, tên mơ hồ/ngoài Việt Nam, `start >= end`, phương tiện `other` thiếu nhãn; mọi lỗi theo envelope.
- Adapter fake: geocode/POI/route thành công, POI rỗng, mode không hỗ trợ, 429, timeout; kiểm provenance và không rò raw provider schema.
- Budget: item thiếu giá khiến `estimated_total_vnd` là `null`; `within_budget` vẫn là `false` nếu subtotal đã vượt, ngược lại là `null`; tiền âm bị chặn; tổng khớp chi tiết.
- LangGraph: luồng thường, vượt ngân sách, giới hạn 2 lượt, model trả JSON sai, không có RAG citation; không có vòng lặp vô hạn.
- Frontend: `complete`/`partial`/`no_data` và từng loại lỗi; lưu ý Render cold start; không hiện fixture như live.
- Smoke test live tách khỏi CI deterministic, ghi ngày và vùng thử, che key/PII. Quota, độ phủ và latency chỉ được công bố sau khi đo trên tài khoản thật.

Liên quan: [phạm vi MVP](../scope/mvp-v0.md), [ADR-001](adr-001-zero-cost-portable.md), [README](../../README.md).
