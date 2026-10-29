# Ví dụ gửi/nhận `/api/v2` (issue #11)

> **Dữ liệu mẫu tự dựng (dev fixture), không phải kết quả tra cứu trực tiếp.** Lịch trình trong `plan_response*.json` là **kết quả tạm** do `DraftPlanService` dựng để ghép thử. Khi luồng Coordinator (issue #9) xong, kết quả sẽ do luồng đó tính, còn shape vẫn giữ theo [contract v1](../../../docs/architecture/api-contract-v1.md).

| File | Lệnh tạo | Ghi chú |
| --- | --- | --- |
| `capabilities_response.json` | `GET /api/v2/capabilities` | `supported` nghĩa là fixture có số liệu cho **một vài** cặp địa danh. coach/train/flight là `unavailable`. |
| `search_response.json` | `GET /api/v2/places/search?q=ninh binh` | Tìm không phân biệt dấu. |
| `plan_request.json` | — | Hà Nội → Ninh Bình, 2 ngày, ô tô + xe máy. |
| `plan_response.json` | `POST /api/v2/plans` với request trên | `partial` + `unverified`: thiếu giá, chưa có validator. |
| `plan_response_coach_missing_duration.json` | như trên, `intercity=coach` | Chặng liên tỉnh `unavailable`, giờ phụ thuộc là `null`. Thời gian ô tô chỉ nằm trong `explanations` (E-ROAD-REF). |
| `error_422_invalid_input.json` | `days=0`, `budget_vnd=-1` | `details.field_errors[]` có thông báo tiếng Việt. |
| `error_422_location_ambiguous.json` | `destination="Hòa Bình"` không có tỉnh | `details.suggestions[]` có cùng dạng với modal chọn địa danh ở frontend. |

`request_id`, `generated_at`, `retrieved_at` và `elapsed_ms` thay đổi ở mỗi lần gọi. Test `test_examples_match_current_api` kiểm tra các phần còn lại khớp với API hiện tại.

## Dữ liệu mẫu

File nằm ở [`app/data/dev_fixture/`](../../app/data/dev_fixture/). Nguồn trả về luôn có `provider="dev-fixture"` và `provenance_mode="snapshot"`.

- `places.json`: 10 địa danh. Có 2 chỗ trùng tên "Hòa Bình" để thử ca cần làm rõ, và danh sách địa danh ngoài Việt Nam để thử `OUTSIDE_VIETNAM`.
- `pois.json`: POI tổng hợp, tên có hậu tố "(fixture)", thời lượng tham quan dạng `{n,n}`. Hội An cố ý không có POI để thử ca `no_data`.
- `routes.json`: chặng liên tỉnh có hướng và khoảng thời gian nội vùng điển hình cho từng khu vực. Mode nào không có dòng dữ liệu nghĩa là **thiếu dữ liệu**, không bao giờ được lấy thời gian của mode khác thay vào.

## Cho từng người

- **An (frontend):** đặt `VITE_API_BASE_URL=http://localhost:8000`, rồi tắt mock trong `planService` (`setUseMock(false)`). Với v2, `INVALID_INPUT` có thêm `details.field_errors` bên cạnh `details.fields`.
- **Hướng (Coordinator):** truyền `create_app(plan_builder_v2=...)` với object có hàm `plan(request: PlanRequestV2, *, request_id) -> PlanResponseV2`. Route không cần đổi. Catalog nằm ở `app.state.catalog_v2` (`resolve`, `list_pois`, `intercity_route`, `local_route`).
- **Đức Huy (Planning):** có thể dùng `FixtureCatalog().list_pois(place_id)`, `intercity_route(...)`, `local_route(...)` làm dữ liệu vào. Đồng hồ trong bản tạm tính theo quy tắc `departure + upper + buffer`.
- **Hưng (Budget):** bản tạm chỉ dựng manifest (`C-OUT/C-RETURN/C-LOCAL/C-STAY/C-FOOD/C-ACTIVITY/C-OTHER`) cùng `quantity_basis`. Khoản nào không có giá thì để `unavailable`. Giá người dùng nhập (`price_assumptions`) được tính thành `estimate`. Việc tính chi phí thật thuộc phần của Hưng.
