# Báo cáo bàn giao Frontend Sprint 1 — Nguyễn Ngọc Thu An (Task P0-03)

> **Môn:** SE214 — Công nghệ phần mềm chuyên sâu  
> **Học kỳ:** HK5 (2026–2027)  
> **Người thực hiện:** Nguyễn Ngọc Thu An (MSSV: 24520063) — Vai trò: Frontend  
> **Mã task:** P0-03 (Bản bàn giao hoàn thiện Sprint 1: 13–20/10/2026)  
> **Người nhận bàn giao:** Phạm Viết Quang Huy (P1-06) và Trần Hữu Quốc Hướng (Trưởng nhóm)  
> **Nguồn đối chiếu:** [MVP v1](../scope/mvp-v1.md), [Domain v1](../srs/trip-domain-v1.md), [API Contract v1](../architecture/api-contract-v1.md), [Brief Thu An](../clarifying_md/Thu_An_Sprint1.md).

---

## 1. Tổng quan gói bàn giao

Theo đúng brief yêu cầu trong Sprint 1, gói bàn giao của Thu An bao gồm 4 sản phẩm chính:
1. **Sơ đồ luồng sử dụng (User Flow & State Flow)**: Chi tiết hóa hành trình từ lúc nhập form, kiểm tra lỗi, chờ xử lý đa tác nhân, xem kết quả, sửa điều kiện và xử lý sự cố.
2. **Bảng quy tắc nhập liệu (Validation Rules Matrix)**: Đối chiếu 100% các trường trong `PlanRequest` theo chuẩn API contract v1 đích (`/api/v2`).
3. **Bảng ma trận trạng thái giao diện (UI State Matrix)**: Phân định rạch ròi 2 trục `status` (`complete`, `partial`, `no_data`) và `feasibility` (`feasible`, `unverified`, `infeasible`), kèm bảng xử lý mã lỗi HTTP 422, 429, 503, 504.
4. **Bộ dữ liệu mẫu JSON Fixtures (v1)**: 2 request mẫu (khứ hồi, một chiều) và 4 kịch bản response mock, cùng các gói lỗi chuẩn envelope.

Toàn bộ code và file JSON đã được đặt tại: [`project/frontend/src/fixtures/`](../../frontend/src/fixtures/).

---

## 2. Sơ đồ luồng sử dụng (User Flow & State Machine)

### 2.1. Sơ đồ trạng thái người dùng tổng thể

```mermaid
flowchart TD
    Start([Bắt đầu]) --> FormInput[Màn hình nhập thông tin chuyến đi]
    FormInput --> ValidateInput{Kiểm tra tính hợp lệ<br/>tại Frontend?}
    
    ValidateInput -- Không hợp lệ --> ShowClientError[Báo lỗi đỏ trực tiếp tại trường sai]
    ShowClientError --> FormInput
    
    ValidateInput -- Hợp lệ --> SubmitPlan[Gửi POST /api/v2/plans]
    SubmitPlan --> PlanningLoading[Màn hình chờ: Multi-Agent đang lập kế hoạch]
    
    PlanningLoading --> ResponseCheck{Kiểm tra phản hồi API}
    
    %% Nhánh 422 Ambiguous
    ResponseCheck -- 422 LOCATION_AMBIGUOUS --> DisambiguationModal[Modal: Yêu cầu làm rõ địa danh]
    DisambiguationModal -- Người dùng chọn địa danh chuẩn --> FormInput
    
    %% Nhánh Lỗi API khác
    ResponseCheck -- Lỗi API 422/429/503/504 --> ShowErrorView{Đã có kết quả cũ<br/>lần trước chưa?}
    ShowErrorView -- Đã có --> KeepPreviousPlan[Hiển thị kết quả cũ có nhãn cảnh báo + Báo lỗi lượt mới]
    ShowErrorView -- Chưa có --> FullErrorPage[Hiển thị màn hình lỗi chi tiết và nút thử lại]
    FullErrorPage --> FormInput
    KeepPreviousPlan --> ReplanAction[Người dùng sửa điều kiện chuyến đi]
    
    %% Nhánh Thành công 200 OK
    ResponseCheck -- 200 OK: PlanResponse --> ShowResult[Màn hình xem kết quả kế hoạch]
    
    ShowResult --> AssessResult{Đánh giá 2 trục trạng thái}
    AssessResult -- complete & feasible --> ShowCompletePlan[Lịch trình chuẩn + Chi phí đủ trong ngân sách]
    AssessResult -- partial & unverified --> ShowPartialPlan[Lịch trình có phần thiếu + Cảnh báo chưa xác minh]
    AssessResult -- infeasible --> ShowInfeasiblePlan[Lịch trình vi phạm ngân sách / thời gian]
    AssessResult -- no_data --> ShowNoDataPlan[Thông báo không tìm thấy POI phù hợp]
    
    ShowCompletePlan --> ReplanAction
    ShowPartialPlan --> ReplanAction
    ShowInfeasiblePlan --> ReplanAction
    ShowNoDataPlan --> ReplanAction
    
    ReplanAction --> FormInput
```

### 2.2. Các quy tắc nghiệp vụ sống còn trong luồng (Business Invariants)

1. **Làm rõ địa danh mơ hồ**: Khi người dùng nhập tên địa phương có nhiều địa danh trùng lặp (ví dụ: "Hòa Bình", "Châu Thành"), hệ thống không tự đoán mà kích hoạt modal làm rõ để người dùng chọn đúng đơn vị hành chính.
2. **Quy tắc gửi lại toàn bộ (Full Request on Replan)**: Khi sửa bất kỳ thông tin nào (ví dụ: tăng ngân sách từ 6 triệu lên 8 triệu, đổi phương tiện), frontend gửi lại **toàn bộ object `PlanRequest` mới**, không gửi partial patch.
3. **Giữ kết quả cũ khi tính lại (Keep Previous Plan on Recalculation / Error)**:
   - Trong suốt thời gian đang tính lại (trạng thái `recalculating`), màn hình vẫn giữ giao diện kết quả cũ và hiển thị banner trạng thái mờ/loading phía trên.
   - Nếu lượt tính mới bị lỗi (timeout 504, quota 503), màn hình giữ nguyên kết quả cũ và hiển thị toast/alert: *"Lần tính toán mới thất bại, hệ thống đang giữ kết quả của lần gửi trước"*.
   - Chỉ khi chưa từng có kết quả thành công nào, màn hình lỗi mới hiển thị toàn trang (Full Error View).

---

## 3. Bảng quy tắc nhập liệu (Validation Rules Matrix)

Đối chiếu đầy đủ cấu trúc `PlanRequest` trong contract v1:

| Tên trường UI | Field API v2 | Kiểu dữ liệu | Ràng buộc & Giới hạn | Giá trị mặc định | Thông báo lỗi (Validation Message) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Điểm xuất phát** | `origin.query` | `string` | Bắt buộc; trim 2–120 ký tự; thuộc lãnh thổ Việt Nam; không chứa PII. | Không có | *"Vui lòng nhập điểm xuất phát (2–120 ký tự)."* |
| **Tỉnh/TP xuất phát** | `origin.province` | `string \| null` | Tùy chọn; tên tỉnh/thành chuẩn để tăng độ chính xác geocoding. | `null` | *"Tên tỉnh/thành phố không hợp lệ."* |
| **Điểm đến** | `destination.query` | `string` | Bắt buộc; trim 2–120 ký tự; thuộc lãnh thổ Việt Nam. | Không có | *"Vui lòng nhập điểm đến du lịch tại Việt Nam."* |
| **Tỉnh/TP điểm đến** | `destination.province`| `string \| null` | Tùy chọn; phục vụ disambiguation. | `null` | *"Tên tỉnh/thành phố không hợp lệ."* |
| **Loại chuyến đi** | `trip_type` | `enum` | `'round_trip'` \| `'one_way'` | `'round_trip'` | *"Vui lòng chọn loại chuyến đi (khứ hồi hoặc một chiều)."* |
| **Số ngày** | `days` | `integer` | Số nguyên trong khoảng **1 đến 5** (tính cả ngày đi và ngày về). | `2` | *"Số ngày chuyến đi phải từ 1 đến 5 ngày theo phạm vi MVP v1."* |
| **Số người tham gia** | `travelers` | `integer` | Số nguyên trong khoảng **1 đến 10** người. | `4` | *"Số người tham gia phải từ 1 đến 10 người."* |
| **Tổng ngân sách** | `budget_vnd` | `integer` | Số nguyên VND **> 0**; đây là ngân sách của **toàn bộ nhóm**. | `6000000` | *"Tổng ngân sách phải là số tiền dương hợp lệ (VND)."* |
| **Sở thích** | `interests` | `array` | Tối đa 5 tag không trùng: `nature`, `culture`, `food`, `family`, `relaxation`, `adventure`. | `[]` | *"Tối đa chọn 5 sở thích phù hợp."* |
| **Phương tiện liên tỉnh**| `transport.intercity`| `object` | `preference`: `suggest\|car\|motorbike\|coach\|train\|flight\|walk\|other`. `label` chỉ có khi là `other`. | `preference: "car", label: null` | *"Vui lòng chọn phương tiện di chuyển liên tỉnh."* |
| **Phương tiện nội vùng**| `transport.local` | `object` | `preference`: `suggest\|car\|motorbike\|walk\|other`. `label` chỉ có khi là `other`. | `preference: "car", label: null` | *"Vui lòng chọn phương tiện di chuyển nội vùng."* |
| **Giờ bắt đầu ngày** | `constraints.day_start` | `string (HH:mm)`| Giờ 24h; phải nhỏ hơn `day_end`; trong cùng ngày. | `"08:00"` | *"Giờ bắt đầu phải sớm hơn giờ kết thúc."* |
| **Giờ kết thúc ngày** | `constraints.day_end` | `string (HH:mm)`| Giờ 24h; phải lớn hơn `day_start`. | `"18:00"` | *"Giờ kết thúc phải muộn hơn giờ bắt đầu."* |
| **Thời gian di chuyển tối đa/ngày** | `constraints.max_daily_travel_minutes` | `integer` | 30 đến 720 phút (kiểm soát cận trên thời gian tuyến + buffer). | `240` | *"Thời gian di chuyển tối đa trong ngày từ 30 đến 720 phút."* |
| **Đệm chuyển chặng** | `constraints.transfer_buffer_minutes` | `integer` | 0 đến 60 phút cho mỗi leg có di chuyển. | `15` | *"Đệm chuyển chặng từ 0 đến 60 phút."* |
| **Nghỉ tối thiểu/ngày**| `constraints.min_break_minutes_per_day`| `integer` | 0 đến 180 phút. | `60` | *"Thời gian nghỉ ngơi tối thiểu từ 0 đến 180 phút."* |
| **Tỷ lệ người/phòng** | `cost_preferences.room_people` | `integer` | 1 đến 4 người/phòng (dùng tính số phòng: `ceil(travelers/room_people)`). | `2` | *"Số người mỗi phòng từ 1 đến 4."* |
| **Số bữa ăn/người/ngày**| `cost_preferences.meals_per_person_per_day` | `integer` | 1 đến 3 bữa. | `3` | *"Số bữa ăn mỗi người trong ngày từ 1 đến 3."* |

---

## 4. Bảng ma trận trạng thái giao diện (UI State Matrix)

### 4.1. Hai trục trạng thái độc lập (`status` và `feasibility`)

> [!IMPORTANT]
> `status` phản ánh mức độ đầy đủ dữ liệu từ nguồn trích dẫn; `feasibility` phản ánh tính khả thi theo ràng buộc cứng (ngân sách, thời gian di chuyển, thời lượng tham quan). Cả hai đều có thể trả về HTTP 200!

| Trạng thái `status` | Trạng thái `feasibility` | Ý nghĩa nghiệp vụ | Cách giao diện thể hiện |
| :--- | :--- | :--- | :--- |
| `complete` | `feasible` | **Lý tưởng**: Dữ liệu nguồn đầy đủ, lịch trình khả thi trong ngân sách và thời gian. | Badge Xanh lá: `Khả thi (Feasible)` & `Dữ liệu đầy đủ (Complete)`. Hiển thị timeline chi tiết, bảng chi phí nhóm, trích dẫn nguồn. |
| `complete` | `infeasible` | Dữ liệu đầy đủ nhưng **vi phạm ràng buộc cứng** (ví dụ vượt ngân sách). | Badge Đỏ: `Không khả thi (Infeasible)`. Hiển thị lịch trình kèm khối cảnh báo vi phạm cụ thể (vượt bao nhiêu tiền) và nút "Sửa điều kiện". |
| `partial` | `unverified` | **Thiếu một phần dữ liệu** (ví dụ: thiếu giá vé 1 điểm dừng, chưa xác minh giờ mở cửa). | Badge Vàng: `Chưa xác minh (Unverified)` & `Dữ liệu thiếu (Partial)`. Tổng chi phí để `null`, chỉ hiển thị phần phụ đã biết. Cảnh báo rõ khoản còn thiếu. |
| `no_data` | `unverified` | Không tìm thấy POI hoặc tuyến đường có căn cứ. | Badge Xám: `Không có dữ liệu (No Data)`. Không vẽ timeline giả, hiện thông báo giải thích và gợi ý đổi địa danh lân cận. |

### 4.2. Bảng xử lý mã lỗi HTTP

| Mã HTTP | Mã lỗi Error Code | Tình huống phát sinh | Cách giao diện xử lý | Người dùng làm gì tiếp theo |
| :---: | :--- | :--- | :--- | :--- |
| **422** | `INVALID_INPUT` | Sai validation trường dữ liệu đầu vào. | Highlight viền đỏ tại trường sai, hiển thị thông báo lỗi cụ thể bên dưới field. | Sửa lại giá trị trường tương ứng và bấm gửi lại. |
| **422** | `LOCATION_AMBIGUOUS` | Tên địa phương có từ 2 đơn vị hành chính trùng tên. | Mở modal chọn địa danh chuẩn (kèm mô tả tỉnh/thành phố và tọa độ). | Bấm chọn địa danh chính xác để hệ thống tiếp tục. |
| **429** | `REQUEST_LIMIT_REACHED` | Hệ thống vượt trần 2 plan xử lý đồng thời. | Hiện banner thông báo quá tải tạm thời kèm đồng hồ đếm ngược `Retry-After` (30s). | Chờ hết đếm ngược rồi bấm nút "Thử lại". |
| **503** | `PROVIDER_QUOTA_EXHAUSTED` | OpenRouteService hoặc Gemini Free tier hết quota ngày. | Alert màu cam: Giải thích rõ nhà cung cấp dịch vụ đã hết hạn ngạch ngày. Tuyệt đối không giả mạo dữ liệu. | Chờ ngày hôm sau hoặc liên hệ quản trị viên cập nhật token. |
| **504** | `REQUEST_DEADLINE_EXCEEDED` | Xử lý vượt warm deadline 90 giây. | Alert cảnh báo hết thời gian chờ kèm nút "Gửi lại yêu cầu". | Bấm gửi lại yêu cầu (hệ thống sẽ cấp admission mới). |

---

## 5. Danh mục các file JSON mẫu (Mock Fixtures v1)

| File | Tên kịch bản | Mô tả chi tiết |
| :--- | :--- | :--- |
| [`request_round_trip.json`](../../frontend/src/fixtures/request_round_trip.json) | Request khứ hồi | Hà Nội ➔ Ninh Bình, 2 ngày 1 đêm, 4 người, 6.000.000đ, ô tô. Khớp với thiết kế Figma. |
| [`request_one_way.json`](../../frontend/src/fixtures/request_one_way.json) | Request một chiều | Đà Nẵng ➔ Hội An, 1 ngày, 2 người, 1.500.000đ, xe máy. |
| [`response_complete_feasible.json`](../../frontend/src/fixtures/response_complete_feasible.json) | Kết quả mẫu đầy đủ | Khớp 100% Figma Screen `104:17673`. Đầy đủ 2 ngày, bảng chi phí nhóm 4.72M - 5.60M, trích dẫn ORS/OSM/Wikipedia. |
| [`response_partial_unverified.json`](../../frontend/src/fixtures/response_partial_unverified.json) | Dữ liệu thiếu & chưa xác minh | Thiếu giá vé tham quan Làng gốm, `total_range_vnd` là `null`, `within_budget` là `null`. |
| [`response_infeasible_budget.json`](../../frontend/src/fixtures/response_infeasible_budget.json) | Không khả thi ngân sách | Hà Nội ➔ Sa Pa, chi phí 5.4M - 5.8M vượt ngân sách 3.0M. Vi phạm `BUDGET_EXCEEDED`. |
| [`response_no_data.json`](../../frontend/src/fixtures/response_no_data.json) | Không có dữ liệu | Cặp địa danh hẻo lánh không có POI có chứng cứ, days rỗng. |
| [`error_422_invalid_input.json`](../../frontend/src/fixtures/error_422_invalid_input.json) | Lỗi nhập liệu 422 | Chi tiết lỗi ngày vượt quá 5 và ngân sách âm. |
| [`error_422_location_ambiguous.json`](../../frontend/src/fixtures/error_422_location_ambiguous.json) | Địa danh mơ hồ 422 | Danh sách 2 candidate cho địa danh "Hòa Bình". |
| [`error_429_rate_limit.json`](../../frontend/src/fixtures/error_429_rate_limit.json) | Quá tải lượt gọi 429 | Đạt giới hạn 2 plan đồng thời, có `retry_after_seconds`. |
| [`error_503_quota.json`](../../frontend/src/fixtures/error_503_quota.json) | Hết hạn ngạch 503 | Lỗi hết quota daily của OpenRouteService. |
| [`error_504_timeout.json`](../../frontend/src/fixtures/error_504_timeout.json) | Quá thời gian 504 | Vượt quá warm deadline 90 giây. |

---

## 6. Hướng dẫn bàn giao & Tiêu chí nghiệm thu

- **Đối với Quang Huy (P1-06)**: Các file JSON trên là nguồn dữ liệu chuẩn để render các trạng thái giao diện trên React components, đảm bảo không có trường nào bị thiếu hụt hoặc hardcode sai cấu trúc.
- **Đối với Backend (Sprint 2)**: Toàn bộ schema đã tuân thủ 100% Pydantic models trong `project/docs/architecture/api-contract-v1.md`, sẵn sàng cắm trực tiếp router `/api/v2/plans`.
