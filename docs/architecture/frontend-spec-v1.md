# Đặc tả Flow sử dụng, Bảng Validation và Dữ liệu giả lập mẫu (v1)

- **Người lập:** Nguyễn Ngọc Thu An (Phụ trách Frontend đồ án — Nghiệp vụ, Flow & Mock data)
- **Người phối hợp:** Phạm Viết Quang Huy (Phụ trách Frontend đồ án — UI/UX Figma & Prototype)
- **Người kiểm duyệt:** Trần Hữu Quốc Hướng (Trưởng nhóm)
- **Mã nhiệm vụ:** `P0-03` (Kế hoạch Sprint tuần 13/10 – 20/10/2026)
- **Tài liệu tham chiếu:** [mvp-v1.md](../scope/mvp-v1.md), [trip-domain-v1.md](../srs/trip-domain-v1.md), [api-contract-v1.md](api-contract-v1.md)

> [!IMPORTANT]
> **Tài liệu đặc tả nghiệp vụ & flow Frontend v1 chính thức (Task P0-03)** do Nguyễn Ngọc Thu An lập ngày 15/10/2026, đối chiếu và nghiệm thu ngày 19/10/2026. Ứng dụng prototype thực thi tương ứng đặt tại thư mục [`frontend/`](../../frontend/) (React 18 + TypeScript + Vite).

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Mọi JSON trong tài liệu này là fixture thiết kế, API đích là `/api/v2` (`POST /api/v2/plans`). Backend hiện có vẫn là spike `/api/v1`. Tuần này chỉ dừng ở thiết kế tài liệu và dữ liệu mẫu, chưa lập trình kết nối thật.


---

## PHẦN 1: SƠ ĐỒ & ĐẶC TẢ FLOW SỬ DỤNG (USER FLOW & UI/UX)

### 1.1. Sơ đồ luồng người dùng (Nhập → Kiểm tra → Chờ Multi-Agent → Xem → Sửa → Gửi lại toàn bộ)

```mermaid
flowchart TD
    Start(["Bắt đầu truy cập Web"]) --> FormInput["Màn hình FORM NHẬP YÊU CẦU<br/>('Điều kiện chuyến đi / Lên đường có cơ sở')"]
    FormInput --> ClientVal{"Kiểm tra form tại trình duyệt"}
    ClientVal -- "Dữ liệu chưa đúng" --> ShowClientErr["Báo lỗi đỏ ngay tại ô nhập/thẻ tương ứng"]
    ShowClientErr --> FormInput

    ClientVal -- "Hợp lệ" --> SubmitDecision{"Đã có kết quả cũ chưa?"}
    SubmitDecision -- "Chưa (lần đầu gửi)" --> LoadingState["MÀN HÌNH CHỜ MULTI-AGENT<br/>('ĐANG XỬ LÝ · MULTI-AGENT'<br/>Stepper 3 bước: Tiếp nhận → Đối chiếu → Cân đối<br/>Nút 'Hủy yêu cầu')"]
    SubmitDecision -- "Rồi (lượt sửa)" --> LoadingKeepOld["Màn hình chờ cập nhật<br/>(Giữ mờ kết quả cũ + thanh tiến trình)"]

    LoadingState --> CallAPI["Gửi toàn bộ PlanRequest<br/>POST /api/v2/plans"]
    LoadingKeepOld --> CallAPI

    CallAPI --> APIResponse{"Kết quả trả về"}

    APIResponse -- "Mã 200: nhận kế hoạch<br/>(mọi tổ hợp status/feasibility:<br/>complete, partial, no_data,<br/>feasible, unverified, infeasible)" --> ViewResult["MÀN HÌNH XEM KẾT QUẢ<br/>('KẾ HOẠCH MÔ PHỎNG · VIỆT NAM'<br/>2 Badges độc lập + Timeline + Dự toán chi phí + Nguồn & Giả định)"]

    APIResponse -- "422 LOCATION_AMBIGUOUS" --> AmbiguousModal["Modal 'Làm rõ địa danh của bạn'<br/>(Danh sách gợi ý radio buttons<br/>giữ mờ kết quả cũ phía dưới nếu có)"]
    AmbiguousModal -- "Chọn gợi ý rồi bấm<br/>'Xác nhận chọn'" --> FillField["Điền giá trị đã chọn vào form"]
    FillField --> SubmitDecision
    AmbiguousModal -- "Bấm 'Hủy'" --> FormInput

    APIResponse -- "422 INVALID_INPUT / OUTSIDE_VIETNAM" --> FieldErr["Viền đỏ ô nhập sai<br/>(giữ kết quả cũ nếu có)"]
    FieldErr --> FormInput

    APIResponse -- "429, 503, 504, 500" --> CheckOld{"Có kết quả cũ không?"}
    CheckOld -- "Chưa (lần đầu)" --> ErrOnForm["Banner lỗi ngay trên Form<br/>(giữ nguyên dữ liệu khách đã nhập)"]
    ErrOnForm --> FormInput
    CheckOld -- "Rồi (lượt sửa)" --> ToastKeepOld["Banner '504 — Tính toán lại không thành công'<br/>(Nút 'Thử lại' & 'Đóng thông báo')<br/>+ Khôi phục nguyên vẹn kết quả cũ"]
    ToastKeepOld --> ViewResult

    ViewResult --> UserAction{"Hành động người dùng"}
    UserAction -- "Bấm 'Sửa điều kiện'" --> OpenEditDrawer["Mở Drawer 'Sửa điều kiện chuyến đi'<br/>('BẢN NHÁP · CHƯA ÁP DỤNG'<br/>Kết quả hiện tại đang giữ nguyên)"]
    OpenEditDrawer -- "Bấm 'Hủy bỏ'" --> ViewResult
    OpenEditDrawer --> ModifyInput["Người dùng điều chỉnh thông tin"]
    ModifyInput --> ReSubmit["Bấm 'Tính toán lại'"]
    ReSubmit --> ClientVal
    ViewResult -- "Bấm 'Xuất lịch trình'" --> ExportAction["Tải xuống / In lịch trình (Sprint sau)"]
```

### 1.2. Quy tắc giao diện (UI Rules) & Trải nghiệm người dùng (UX Ergonomics) theo Figma

1. **Bảo toàn kết quả cũ & Khung Drawer Sửa điều kiện (Preserve Previous Result & Edit Drawer):**
   - **Lần đầu gửi:** Nếu gặp lỗi (422, 429, 503, 504, 500), hiển thị thông báo trực tiếp trên Form để người dùng hiệu chỉnh. Không bao giờ làm mất dữ liệu đã nhập.
   - **Lượt sửa (từ lần 2):** Khi bấm nút **"Sửa điều kiện"**, giao diện mở Drawer trượt (Sheet) từ cạnh phải hoặc modal nổi mang tiêu đề *"Sửa điều kiện chuyến đi"* kèm thẻ trạng thái `BẢN NHÁP · CHƯA ÁP DỤNG` và thông báo *"Kết quả hiện tại đang giữ nguyên phía dưới. Bạn có thể thay đổi bất kỳ thông tin nào và tính toán lại."*
   - Khi bấm **"Tính toán lại"**, Drawer đóng lại, giao diện nền làm mờ nhẹ kết quả cũ và hiển thị thanh tiến trình. Nếu lượt gọi mới thất bại (mạng, 422, 429, 503, 504, 500), hệ thống khôi phục nguyên vẹn 100% kết quả cũ kèm banner thông báo (ví dụ banner 504: *"504 — Tính toán lại không thành công. Quá thời gian xử lý 90 giây... Kết quả trước đó của bạn vẫn được giữ nguyên đầy đủ bên dưới."* kèm nút *"Thử lại"* và *"Đóng thông báo"*).
2. **Stateless hoàn toàn (Full Stateless Request):**
   - Mỗi lần bấm **"Tính toán lại"** hoặc **"Lập kế hoạch du lịch"**, trình duyệt gửi **toàn bộ `PlanRequest` mới** sang `/api/v2/plans`. Máy chủ không lưu trạng thái phiên (session) hay lịch sử nháp. `request_id` được sinh mới cho từng lượt gửi.
3. **Tuyệt đối không tự ý thay đổi dữ liệu của người dùng:**
   - Hệ thống không tự ý đổi số ngày, ngân sách, số người hay phương tiện đã chọn; không tự làm tròn tiền hay tự thêm bớt ngày. Chỉ những giá trị mà người dùng chủ động chọn trên giao diện mới được đưa vào request.
4. **Làm rõ địa danh mơ hồ (422 `LOCATION_AMBIGUOUS` Modal):**
   - Tuyệt đối **không tự động chọn kết quả đầu tiên**.
   - Modal hiển thị tiêu đề *"Làm rõ địa danh của bạn"*, mô tả *"Chúng tôi tìm thấy nhiều địa điểm phù hợp, vui lòng bấm chọn đúng nơi bạn muốn đến:"*, danh sách lựa chọn dạng Radio (ví dụ: *Quận Hải Châu, TP. Đà Nẵng*, *Huyện Hải Hậu, Tỉnh Nam Định*).
   - Có hai nút điều hướng rõ ràng: **"Xác nhận chọn"** (chọn gợi ý và kích hoạt tính toán lại) và **"Hủy"** (đóng modal, người dùng tự gõ lại trên form).
5. **Màn hình chờ xử lý Multi-Agent (Loading State UX):**
   - Trạng thái chờ hiển thị tiêu đề *"ĐANG XỬ LÝ · MULTI-AGENT"*, mô tả *"Đang tìm kiếm địa điểm tham quan & tối ưu lịch trình theo ngân sách... Quá trình có thể mất từ 30–90 giây, vui lòng không tải lại trang."*
   - Stepper tiến trình trực quan 3 bước:
     - `✓ Tiếp nhận điều kiện chuyến đi`
     - `● Đang đối chiếu địa điểm & chặng di chuyển`
     - `○ Cân đối chi phí và xây dựng lịch trình`
   - Nút hành động **"Hủy yêu cầu"** cho phép người dùng dừng tiến trình và quay lại form chỉnh sửa.
   - Nhãn ghi chú minh bạch dưới chân trang: *"Tiến trình mô phỏng tĩnh. Chưa gọi API live."*
6. **Cấu trúc phân cấp màn hình kết quả (Results Page Hierarchy):**
   - **Header hành trình & Tóm tắt:** Thể hiện rõ chặng đi, số ngày đêm, quy mô và phương tiện (Ví dụ: `Hà Nội ➔ Ninh Bình | 2 ngày 1 đêm | 4 người | Khứ hồi bằng Ô tô`).
   - **Hai huy hiệu trạng thái độc lập (Dual Badges):**
     - *Tính khả thi:* `Khả thi (Feasible)` (Xanh lá) / `Chưa xác minh (Unverified)` (Vàng cam) / `Bất khả thi (Infeasible)` (Đỏ).
     - *Độ đầy đủ dữ liệu:* `Dữ liệu đầy đủ (Complete)` (Xanh lá) / `Dữ liệu một phần (Partial)` (Vàng) / `Chưa có dữ liệu (No Data)` (Xám).
   - **Bố cục 2 cột trực quan (Desktop Layout):**
     - *Cột trái (Tổng quan & Ngân sách):* Thẻ thông tin chuyến đi (Thời lượng, Quy mô số phòng, Phương tiện, Sở thích & Ràng buộc) + Bảng **Dự toán chi phí nhóm** (phân rã 7 hạng mục: Di chuyển liên tỉnh, Phòng khách sạn, Bữa ăn nhóm, Vé tham quan, Di chuyển tại chỗ, Phí khác; hiển thị rõ Số lượng cơ sở, Đơn giá ước tính và Thành tiền; so sánh với Ngân sách kèm huy hiệu `✓ Nằm trong ngân sách (Theo cận trên)`).
     - *Cột phải (Lịch trình & Luận chứng):* Thanh chọn Ngày dạng Tabs (`Ngày 1`, `Ngày 2`...); Timeline chi tiết từng mốc giờ (icon phương tiện/điểm đến/bữa ăn, thời lượng tham quan, thời gian di chuyển, đệm chặng); Khung **Nguồn trích dẫn & Giả định**; Khung giải thích cốt lõi **"Vì sao lịch trình này phù hợp?"** (mã hóa `explanations`).
7. **Nguyên tắc minh bạch dữ liệu (Data Transparency & Microcopy):**
   - Mọi khoản chi phí chưa có dữ liệu báo giá phải hiển thị rõ nhãn **"Chưa có dữ liệu"**, tuyệt đối không ngầm định bằng 0đ để tránh gây hiểu lầm cho người dùng.
   - Footer luôn ghi chú rõ tính chất mô phỏng: *"Bản mô phỏng • Chưa xác minh với dịch vụ thực tế. Ước tính lịch trình, không phải dịch vụ đặt vé hay đặt phòng."*

---

## PHẦN 2: BẢNG VALIDATION CHI TIẾT CÁC TRƯỜNG FORM NHẬP LIỆU

Đối chiếu với `api-contract-v1.md` (mục 2) và thiết kế giao diện Figma (`P1-06`). Cột "Bắt buộc / Mặc định" ghi rõ khi giá trị chỉ là khởi tạo sẵn trên UI.

| Tên trường (Field) | Nhãn & Kiểu điều khiển trên UI (Figma) | Kiểu dữ liệu & Giới hạn | Bắt buộc / Mặc định | Cách xử lý khi nhập sai & Câu thông báo lỗi tiếng Việt |
| :--- | :--- | :--- | :--- | :--- |
| `origin.query` | **Điểm xuất phát**<br>*(Text Input; placeholder: "Nhập nơi xuất phát, ví dụ: TP. Hồ Chí Minh, Hà Nội...")* | Chuỗi 2–120 ký tự, cắt khoảng trắng thừa; chỉ địa danh công cộng | Bắt buộc | - Để trống: *"Vui lòng nhập điểm xuất phát."*<br>- Chứa số điện thoại/email/địa chỉ nhà: *"Điểm xuất phát không được chứa thông tin liên hệ."*<br>- Nếu server trả `LOCATION_AMBIGUOUS` (`details.field = "origin"`): Modal *"Làm rõ địa danh của bạn"* hiện danh sách radio button; nút **"Xác nhận chọn"** hoặc **"Hủy"**; tuyệt đối không tự chọn kết quả đầu tiên. |
| `origin.province` | **Tỉnh/Thành xuất phát**<br>*(Ẩn hoặc điền tự động khi chọn từ gợi ý ambiguous)* | Chuỗi 2–120 ký tự hoặc `null` | Tùy chọn (`null`) | Dùng để làm rõ khi địa danh trùng tên. Ngoài 2–120 ký tự: *"Tên tỉnh/thành phải từ 2 đến 120 ký tự."* |
| `destination.query` | **Điểm đến**<br>*(Text Input; placeholder: "Nhập điểm đến tại Việt Nam, ví dụ: Cần Thơ, Ninh Bình...")* | Chuỗi 2–120 ký tự | Bắt buộc | - Để trống: *"Vui lòng nhập điểm đến du lịch."*<br>- Ngoài Việt Nam (`OUTSIDE_VIETNAM`): *"Hệ thống hiện chỉ hỗ trợ các điểm đến tại Việt Nam."*<br>- Mơ hồ (`LOCATION_AMBIGUOUS`, `details.field = "destination"`): Modal *"Làm rõ địa danh của bạn"*, mô tả *"Chúng tôi tìm thấy nhiều địa điểm phù hợp, vui lòng bấm chọn đúng nơi bạn muốn đến:"*, danh sách gợi ý kèm nút **"Xác nhận chọn"** và **"Hủy"**. |
| `destination.province` | **Tỉnh/Thành điểm đến**<br>*(Ẩn hoặc điền tự động từ gợi ý modal)* | Chuỗi 2–120 ký tự hoặc `null` | Tùy chọn (`null`) | Như `origin.province`. |
| `trip_type` | **Loại chuyến đi**<br>*(Radio/Pill Toggle: "Khứ hồi" \| "Một chiều")* | Radio: `"round_trip"` \| `"one_way"` | Mặc định `"round_trip"` | Chú thích chân trường: *"Số ngày đã bao gồm thời gian di chuyển đi và về."* |
| `days` | **Số ngày**<br>*(Button Group / Tabs: [1 ngày] [2 ngày] [3 ngày] [4 ngày] [5 ngày])* | Số nguyên nghiêm ngặt (không nhận float/bool) 1–5 | Bắt buộc (UI chọn sẵn 2 ngày; API không có mặc định) | - Chú thích: *"Thiết kế cho chuyến ngắn 1–5 ngày."*<br>- Bấm chọn tab tương ứng 1..5.<br>- Nếu API trả lỗi ngoài 1–5: *"Số ngày du lịch phải từ 1 đến 5 ngày."* |
| `travelers` | **Số lượng người**<br>*(Stepper counter: [ − ] 4 người [ + ])* | Số nguyên nghiêm ngặt 1–10 | Bắt buộc (UI chọn sẵn 4 người; API không có mặc định) | - Chú thích: *"Số nguyên từ 1–10 người."*<br>- Nút trừ [ − ] vô hiệu hóa khi giá trị = 1; nút cộng [ + ] vô hiệu hóa khi giá trị = 10.<br>- Báo lỗi nếu nhập tay ngoài khoảng: *"Số lượng khách phải là số nguyên từ 1 đến 10 người."* |
| `budget_vnd` | **Tổng ngân sách cả nhóm**<br>*(Input số tiền VND kèm hậu tố "VND", ví dụ: 6.000.000 VND)* | Số nguyên nghiêm ngặt > 0 (VND) | Bắt buộc (UI gợi ý sẵn 5.000.000 hoặc 6.000.000; API không có mặc định) | - Chú thích: *"Ngân sách tổng, không phải chi phí mỗi người. Không có giá? Hệ thống sẽ ghi 'Chưa có dữ liệu', không mặc định chi phí bằng 0."*<br>- Nhập ≤ 0, số lẻ hoặc ký tự không hợp lệ: *"Ngân sách phải là số tiền nguyên dương (VND)."* |
| `interests` | **Sở thích · Có thể chọn nhiều**<br>*(Multi-select Chips: [✓ Văn hóa] [✓ Ẩm thực] [Thiên nhiên] [Giải trí] [Nghỉ dưỡng])* | Chọn nhiều, tối đa 5 thẻ, không trùng: `nature`, `culture`, `food`, `family`, `relaxation`, `adventure` | Tùy chọn (`[]`) | - Map UI Figma sang API contract: *Văn hóa* (`culture`), *Ẩm thực* (`food`), *Thiên nhiên* (`nature`), *Nghỉ dưỡng* (`relaxation`), *Giải trí* (`relaxation` / `adventure`), *Gia đình* (`family`).<br>- Chọn quá 5 thẻ: khóa bấm và cảnh báo *"Chỉ được chọn tối đa 5 thẻ sở thích du lịch."* |
| `transport.intercity.preference` | **Phương tiện liên tỉnh**<br>*(Dropdown: "Gợi ý cho tôi", "Ô tô", "Xe máy", "Xe khách", "Tàu hỏa", "Máy bay", "Đi bộ", "Khác")* | Dropdown: `suggest`, `car`, `motorbike`, `coach`, `train`, `flight`, `walk`, `other` | Bắt buộc (mặc định `"suggest"`) | Chọn `other` ("Khác") thì bắt buộc bung ô nhập text field nhãn phương tiện. |
| `transport.intercity.label` | **Tên phương tiện liên tỉnh khác**<br>*(Text Input, chỉ hiện khi chọn "Khác")* | Chuỗi 2–40 ký tự | Bắt buộc khi `preference = "other"`; còn lại gửi `label: null` | - Để trống: *"Vui lòng nhập tên phương tiện liên tỉnh bạn muốn đi."*<br>- Chứa SĐT/email: *"Không ghi thông tin liên hệ vào tên phương tiện."* |
| `transport.local.preference` | **Phương tiện tại điểm đến**<br>*(Dropdown: "Gợi ý cho tôi", "Ô tô", "Xe máy", "Đi bộ", "Khác")* | Dropdown: `suggest`, `car`, `motorbike`, `walk`, `other` | Bắt buộc (mặc định `"suggest"`) | Độc lập hoàn toàn với phương tiện liên tỉnh. Chọn `other` thì bung ô nhập nhãn riêng. |
| `transport.local.label` | **Tên phương tiện tại chỗ khác**<br>*(Text Input, chỉ hiện khi chọn "Khác")* | Chuỗi 2–40 ký tự | Bắt buộc khi local `preference = "other"`; còn lại gửi `label: null` | - Để trống: *"Vui lòng nhập tên phương tiện tại chỗ bạn muốn đi."*<br>- Chứa SĐT/email: *"Không ghi thông tin liên hệ vào tên phương tiện."* |
| `constraints.day_start` | **Khung giờ hoạt động — Giờ bắt đầu**<br>*(Nằm trong Accordion "Tùy chọn nâng cao ⌃")* | Giờ `HH:mm` (00:00–23:59) | Mặc định `"08:00"` | - Sai định dạng: *"Giờ phải có định dạng HH:mm từ 00:00 đến 23:59."*<br>- `day_start` không sớm hơn `day_end`: *"Giờ bắt đầu phải sớm hơn giờ kết thúc."* (một câu thông báo duy nhất cho cụm khung giờ) |
| `constraints.day_end` | **Khung giờ hoạt động — Giờ kết thúc**<br>*(Nằm trong Accordion "Tùy chọn nâng cao ⌃")* | Giờ `HH:mm`, cùng ngày với `day_start` | Mặc định `"18:00"` | Như `day_start`. Không xếp lịch xuyên đêm sang ngày sau. |
| `constraints.max_daily_travel_minutes` | **Giới hạn di chuyển tối đa/ngày**<br>*(Trong Tùy chọn nâng cao)* | Số nguyên nghiêm ngặt 30–720 phút | Mặc định 240 phút | *"Thời gian di chuyển tối đa trong ngày phải từ 30 đến 720 phút."* |
| `constraints.transfer_buffer_minutes` | **Thời gian đệm mỗi chặng**<br>*(Trong Tùy chọn nâng cao)* | Số nguyên nghiêm ngặt 0–60 phút | Mặc định 15 phút | *"Thời gian đệm cho mỗi chặng phải từ 0 đến 60 phút."* |
| `constraints.min_break_minutes_per_day` | **Thời gian nghỉ tối thiểu/ngày**<br>*(Input kèm hậu tố "phút", mặc định "60 phút" trong Tùy chọn nâng cao)* | Số nguyên nghiêm ngặt 0–180 phút | Mặc định 60 phút | *"Thời gian nghỉ tối thiểu mỗi ngày phải từ 0 đến 180 phút."* |
| `cost_preferences.room_people` | **Số người mỗi phòng**<br>*(Trong Tùy chọn nâng cao)* | Số nguyên nghiêm ngặt 1–4 | Mặc định 2 người/phòng | *"Quy ước phòng phải là số nguyên từ 1 đến 4 người/phòng."* |
| `cost_preferences.meals_per_person_per_day` | **Số bữa ăn mỗi người/ngày**<br>*(Trong Tùy chọn nâng cao)* | Số nguyên nghiêm ngặt 1–3 | Mặc định 3 bữa/ngày | *"Số bữa ăn mỗi ngày phải là số nguyên từ 1 đến 3 bữa."* |
| `price_assumptions.food_per_person_meal_vnd` | **Tự ước tính: tiền ăn mỗi người/bữa**<br>*(Tùy chọn mở rộng)* | `UserPrice` = `{range_vnd:{lower,upper}, assumption}`; cận nguyên ≥ 0, `lower ≤ upper`; ghi chú 2–200 ký tự | Tùy chọn (`null`) | - `lower > upper`: *"Mức giá tối thiểu không được lớn hơn mức giá tối đa."*<br>- Số âm: *"Mức giá ước tính không được là số âm."*<br>- Ghi chú chứa SĐT/email: *"Ghi chú mức giá không được chứa thông tin liên hệ."*<br>- Ghi chú ngoài 2–200 ký tự: *"Ghi chú mức giá phải từ 2 đến 200 ký tự."* |
| `price_assumptions.stay_per_room_night_vnd` | **Tự ước tính: tiền phòng mỗi đêm**<br>*(Tùy chọn mở rộng)* | Như trên | Tùy chọn (`null`) | Cùng bộ kiểm tra và câu thông báo lỗi như tiền ăn. |
| `start_date` | **Ngày khởi hành (tùy chọn)**<br>*(Datepicker: "Chọn ngày cụ thể" hoặc để trống "Lập lịch tương đối Ngày 1..N")* | Ngày `YYYY-MM-DD` hoặc `null` | Tùy chọn (`null`) | - Sai định dạng hoặc ngày không tồn tại (ví dụ 2026-02-30): *"Ngày khởi hành phải đúng chuẩn Năm-Tháng-Ngày (YYYY-MM-DD) và là ngày hợp lệ."* (chặn gửi)<br>- Ngày đã qua: chỉ cảnh báo mềm *"Lưu ý: ngày khởi hành nằm trong quá khứ."*, không chặn gửi.<br>- Để trống: timeline hiển thị nhãn Ngày 1, Ngày 2... |

---

## PHẦN 3: HAI (02) REQUEST JSON MẪU CHUẨN CONTRACT V1

### 3.1. Mẫu Request 1: Khứ hồi (`round_trip`), 2 ngày, Hà Nội → Ninh Bình

*Tình huống (khớp chính xác với kịch bản chính trên Figma Prototype `P1-06`): nhóm 4 người đi ô tô tự lái/thuê trọn gói, thích văn hóa và ẩm thực (`["culture", "food"]`), ngân sách cả nhóm 6.000.000 VND; đi bộ/tự do tại chỗ.*

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Request JSON mẫu gửi tới `POST /api/v2/plans`.

```json
{
  "origin": {"query": "Hà Nội", "province": "Hà Nội"},
  "destination": {"query": "Ninh Bình", "province": "Ninh Bình"},
  "trip_type": "round_trip",
  "days": 2,
  "travelers": 4,
  "budget_vnd": 6000000,
  "interests": ["culture", "food"],
  "transport": {
    "intercity": {"preference": "car", "label": null},
    "local": {"preference": "walk", "label": null}
  },
  "constraints": {
    "day_start": "08:00",
    "day_end": "18:00",
    "max_daily_travel_minutes": 240,
    "transfer_buffer_minutes": 15,
    "min_break_minutes_per_day": 60
  },
  "cost_preferences": {"room_people": 2, "meals_per_person_per_day": 3},
  "price_assumptions": null,
  "start_date": null
}
```

### 3.2. Mẫu Request 2: Một chiều (`one_way`), 5 ngày, TP.HCM → Cần Thơ

*Tình huống: nhóm 4 người, đi ô tô liên tỉnh và xe máy tại chỗ (tách riêng hai loại phương tiện), tự đặt giá ăn và giá phòng. Dùng tên địa danh công cộng (chợ, bến) theo đúng chính sách provider-policy-v1.md để Geocoder nhận diện chuẩn xác.*

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Request JSON mẫu gửi tới `POST /api/v2/plans`.

```json
{
  "origin": {"query": "Chợ Bến Thành", "province": "Thành phố Hồ Chí Minh"},
  "destination": {"query": "Bến Ninh Kiều", "province": "Cần Thơ"},
  "trip_type": "one_way",
  "days": 5,
  "travelers": 4,
  "budget_vnd": 15000000,
  "interests": ["food", "culture"],
  "transport": {
    "intercity": {"preference": "car", "label": null},
    "local": {"preference": "motorbike", "label": null}
  },
  "constraints": {
    "day_start": "08:00",
    "day_end": "18:00",
    "max_daily_travel_minutes": 300,
    "transfer_buffer_minutes": 15,
    "min_break_minutes_per_day": 60
  },
  "cost_preferences": {"room_people": 2, "meals_per_person_per_day": 3},
  "price_assumptions": {
    "food_per_person_meal_vnd": {
      "range_vnd": {"lower": 80000, "upper": 100000},
      "assumption": "Ước tính suất ăn trung bình tại Cần Thơ"
    },
    "stay_per_room_night_vnd": {
      "range_vnd": {"lower": 700000, "upper": 900000},
      "assumption": "Khách sạn 3 sao khu vực trung tâm thành phố"
    }
  },
  "start_date": "2026-11-02"
}
```

---

## PHẦN 4: BỐN (04) RESPONSE JSON MẪU & BẢNG XỬ LÝ LỖI

Quy ước chung cho ba response HTTP 200 bên dưới:
- Hai trục độc lập: `status` (độ đầy đủ dữ liệu) và `feasibility` (tính khả thi). Cả ba đều trả **HTTP 200**.
- Mọi nguồn dùng `benchmark-fixture`, chỉ số tài nguyên bằng 0 vì là dữ liệu dựng sẵn (một response live sẽ có số thật). Warning `FIXTURE_DATA` đóng vai trò nhãn trong JSON; nhãn đọc được nằm ở hộp NOTE bên ngoài khối JSON (JSON không nhận field lạ và không có comment).
- Địa danh và điểm tham quan là nhãn synthetic, không khẳng định provider live nhận các tên này.

### 4.1. Mẫu Response 1: Đầy đủ dữ liệu & Khả thi (`complete` + `feasible`)

*Tình huống (khớp chính xác với màn hình kết quả chính trên Figma Prototype `P1-06`): Hà Nội ➔ Ninh Bình | 2 ngày 1 đêm | 4 người | Khứ hồi bằng Ô tô. Ngân sách 6.000.000 VND. Chi phí ước tính 4.720.000đ – 5.600.000đ, nằm trong ngân sách theo cận trên.*

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Response mẫu của `POST /api/v2/plans`.

```json
{
  "request_id": "fixture-plan-001",
  "generated_at": "2026-10-18T08:00:00+07:00",
  "timezone": "Asia/Ho_Chi_Minh",
  "status": "complete",
  "feasibility": "feasible",
  "data_mode": "fixture",
  "resolved_locations": {
    "origin": {"place_id": "P-HN", "name": "Hà Nội (fixture)", "province": "Hà Nội", "country_code": "VN", "coordinates": [105.85, 21.03], "source_ids": ["S-GEO"]},
    "destination": {"place_id": "P-NB", "name": "Ninh Bình (fixture)", "province": "Ninh Bình", "country_code": "VN", "coordinates": [105.97, 20.25], "source_ids": ["S-GEO"]},
    "relation": "cross_province"
  },
  "transport": {
    "intercity": {"requested_mode": "car", "selected_mode": "car", "route_support": "supported", "reason": "Tuyến đường ô tô liên tỉnh Hà Nội - Ninh Bình (85 km, 90 phút) từ fixture có nhãn."},
    "local": {"requested_mode": "walk", "selected_mode": "walk", "route_support": "supported", "reason": "Hoạt động dạo bộ và tham quan nội vùng trong bán kính gần."}
  },
  "days": [
    {
      "day_number": 1,
      "date": null,
      "stops": [
        {"stop_id": "D1-S1", "kind": "origin_anchor", "place_id": "P-HN", "poi_id": null, "location_ref_stop_id": null, "name": "Điểm xuất phát (Hà Nội)", "coordinates": [105.85, 21.03], "arrival_time": "08:00", "departure_time": "08:00", "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []},
        {"stop_id": "D1-S2", "kind": "poi", "place_id": null, "poi_id": "POI-TRANG-AN", "location_ref_stop_id": null, "name": "Quần thể danh thắng Tràng An", "coordinates": [105.91, 20.25], "arrival_time": "09:45", "departure_time": "11:45", "visit_minutes": 120, "visit_minutes_range": {"lower": 120, "upper": 120}, "opening_hours": "07:00-17:00", "source_ids": ["S-POI"], "assumption_ids": ["A-DWELL", "A-TICKET-TRANGAN"]},
        {"stop_id": "D1-S3", "kind": "break", "place_id": null, "poi_id": null, "location_ref_stop_id": "D1-S2", "name": "Nghỉ trưa & Ăn uống tại khu vực Tràng An", "coordinates": null, "arrival_time": "12:00", "departure_time": "13:00", "visit_minutes": 60, "visit_minutes_range": null, "opening_hours": null, "source_ids": [], "assumption_ids": ["A-BREAK", "A-MEAL-ESTIMATE"]},
        {"stop_id": "D1-S4", "kind": "poi", "place_id": null, "poi_id": "POI-NB-FREE", "location_ref_stop_id": null, "name": "Dạo cảnh quan & về khu vực lưu trú", "coordinates": [105.97, 20.25], "arrival_time": "13:00", "departure_time": "17:00", "visit_minutes": 240, "visit_minutes_range": {"lower": 240, "upper": 240}, "opening_hours": null, "source_ids": ["S-POI"], "assumption_ids": ["A-FREE-WALK"]},
        {"stop_id": "D1-S5", "kind": "break", "place_id": null, "poi_id": null, "location_ref_stop_id": null, "name": "Bữa tối tại khu vực TP. Ninh Bình", "coordinates": null, "arrival_time": "17:00", "departure_time": "18:00", "visit_minutes": 60, "visit_minutes_range": null, "opening_hours": null, "source_ids": [], "assumption_ids": ["A-BREAK", "A-MEAL-ESTIMATE"]},
        {"stop_id": "D1-S6", "kind": "destination_anchor", "place_id": "P-NB", "poi_id": null, "location_ref_stop_id": null, "name": "Nghỉ đêm tại Khu vực TP. Ninh Bình (2 phòng)", "coordinates": [105.97, 20.25], "arrival_time": "18:00", "departure_time": "18:00", "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": ["A-STAY-ESTIMATE"]}
      ],
      "legs": [
        {"leg_id": "L1", "from_stop_id": "D1-S1", "to_stop_id": "D1-S2", "scope": "intercity", "mode": "car", "route_support": "supported", "distance_meters": 85000, "duration_minutes_range": {"lower": 90, "upper": 90}, "buffer_minutes": 15, "departure_time": "08:00", "arrival_time": "09:45", "source_ids": ["S-ROUTE"], "assumption_ids": ["A-BUFFER", "A-CAR-OUT"]},
        {"leg_id": "L2", "from_stop_id": "D1-S2", "to_stop_id": "D1-S3", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 500, "duration_minutes_range": {"lower": 15, "upper": 15}, "buffer_minutes": 0, "departure_time": "11:45", "arrival_time": "12:00", "source_ids": [], "assumption_ids": ["A-BREAK"]},
        {"leg_id": "L3", "from_stop_id": "D1-S3", "to_stop_id": "D1-S4", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "13:00", "arrival_time": "13:00", "source_ids": [], "assumption_ids": ["A-FREE-WALK"]},
        {"leg_id": "L4", "from_stop_id": "D1-S4", "to_stop_id": "D1-S5", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "17:00", "arrival_time": "17:00", "source_ids": [], "assumption_ids": ["A-BREAK"]},
        {"leg_id": "L5", "from_stop_id": "D1-S5", "to_stop_id": "D1-S6", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "18:00", "arrival_time": "18:00", "source_ids": [], "assumption_ids": ["A-STAY-ESTIMATE"]}
      ]
    },
    {
      "day_number": 2,
      "date": null,
      "stops": [
        {"stop_id": "D2-S1", "kind": "destination_anchor", "place_id": "P-NB", "poi_id": null, "location_ref_stop_id": null, "name": "Bắt đầu Ngày 2 tại TP. Ninh Bình (Ăn sáng)", "coordinates": [105.97, 20.25], "arrival_time": "08:00", "departure_time": "09:00", "visit_minutes": 60, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": ["A-MEAL-ESTIMATE"]},
        {"stop_id": "D2-S2", "kind": "poi", "place_id": null, "poi_id": "POI-NB-STREET", "location_ref_stop_id": null, "name": "Dạo bộ & Khám phá phố địa phương", "coordinates": [105.97, 20.25], "arrival_time": "09:00", "departure_time": "11:00", "visit_minutes": 120, "visit_minutes_range": {"lower": 120, "upper": 120}, "opening_hours": null, "source_ids": ["S-POI"], "assumption_ids": ["A-FREE-WALK"]},
        {"stop_id": "D2-S3", "kind": "break", "place_id": null, "poi_id": null, "location_ref_stop_id": "D2-S1", "name": "Nghỉ ngơi & Thu xếp hành lý (Trả phòng)", "coordinates": null, "arrival_time": "11:00", "departure_time": "12:00", "visit_minutes": 60, "visit_minutes_range": null, "opening_hours": null, "source_ids": [], "assumption_ids": ["A-BREAK"]},
        {"stop_id": "D2-S4", "kind": "break", "place_id": null, "poi_id": null, "location_ref_stop_id": null, "name": "Bữa trưa tại TP. Ninh Bình", "coordinates": null, "arrival_time": "12:00", "departure_time": "13:00", "visit_minutes": 60, "visit_minutes_range": null, "opening_hours": null, "source_ids": [], "assumption_ids": ["A-BREAK", "A-MEAL-ESTIMATE"]},
        {"stop_id": "D2-S5", "kind": "poi", "place_id": null, "poi_id": "POI-NB-RIVER", "location_ref_stop_id": null, "name": "Dạo cảnh quan ven sông & Nghỉ tự do", "coordinates": [105.98, 20.26], "arrival_time": "13:00", "departure_time": "15:00", "visit_minutes": 120, "visit_minutes_range": {"lower": 120, "upper": 120}, "opening_hours": null, "source_ids": ["S-POI"], "assumption_ids": ["A-FREE-WALK"]},
        {"stop_id": "D2-S6", "kind": "break", "place_id": null, "poi_id": null, "location_ref_stop_id": null, "name": "Bữa tối sớm / Ăn nhẹ trước khi về", "coordinates": null, "arrival_time": "15:00", "departure_time": "16:00", "visit_minutes": 60, "visit_minutes_range": null, "opening_hours": null, "source_ids": [], "assumption_ids": ["A-BREAK", "A-MEAL-ESTIMATE"]},
        {"stop_id": "D2-S7", "kind": "origin_anchor", "place_id": "P-HN", "poi_id": null, "location_ref_stop_id": null, "name": "Điểm kết thúc (Hà Nội)", "coordinates": [105.85, 21.03], "arrival_time": "17:45", "departure_time": "17:45", "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []}
      ],
      "legs": [
        {"leg_id": "L6", "from_stop_id": "D2-S1", "to_stop_id": "D2-S2", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "09:00", "arrival_time": "09:00", "source_ids": [], "assumption_ids": ["A-FREE-WALK"]},
        {"leg_id": "L7", "from_stop_id": "D2-S2", "to_stop_id": "D2-S3", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "11:00", "arrival_time": "11:00", "source_ids": [], "assumption_ids": ["A-BREAK"]},
        {"leg_id": "L8", "from_stop_id": "D2-S3", "to_stop_id": "D2-S4", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "12:00", "arrival_time": "12:00", "source_ids": [], "assumption_ids": ["A-BREAK"]},
        {"leg_id": "L9", "from_stop_id": "D2-S4", "to_stop_id": "D2-S5", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "13:00", "arrival_time": "13:00", "source_ids": [], "assumption_ids": ["A-FREE-WALK"]},
        {"leg_id": "L10", "from_stop_id": "D2-S5", "to_stop_id": "D2-S6", "scope": "local", "mode": "walk", "route_support": "supported", "distance_meters": 0, "duration_minutes_range": {"lower": 0, "upper": 0}, "buffer_minutes": 0, "departure_time": "15:00", "arrival_time": "15:00", "source_ids": [], "assumption_ids": ["A-BREAK"]},
        {"leg_id": "L11", "from_stop_id": "D2-S6", "to_stop_id": "D2-S7", "scope": "intercity", "mode": "car", "route_support": "supported", "distance_meters": 85000, "duration_minutes_range": {"lower": 90, "upper": 90}, "buffer_minutes": 15, "departure_time": "16:00", "arrival_time": "17:45", "source_ids": ["S-ROUTE"], "assumption_ids": ["A-BUFFER", "A-CAR-RETURN"]}
      ]
    }
  ],
  "budget": {
    "items": [
      {"cost_id": "C-OUT", "category": "transport", "basis_refs": ["L1"], "required": true, "quantity": 1, "unit": "group_leg", "unit_price_range_vnd": {"lower": 400000, "upper": 400000}, "amount_range_vnd": {"lower": 400000, "upper": 400000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-CAR-OUT"]},
      {"cost_id": "C-RETURN", "category": "transport", "basis_refs": ["L11"], "required": true, "quantity": 1, "unit": "group_leg", "unit_price_range_vnd": {"lower": 400000, "upper": 400000}, "amount_range_vnd": {"lower": 400000, "upper": 400000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-CAR-RETURN"]},
      {"cost_id": "C-LOCAL", "category": "transport", "basis_refs": [], "required": true, "quantity": 0, "unit": "group_trip", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-LOCAL"]},
      {"cost_id": "C-STAY", "category": "stay", "basis_refs": ["D1-S6"], "required": true, "quantity": 2, "unit": "room_night", "unit_price_range_vnd": {"lower": 500000, "upper": 700000}, "amount_range_vnd": {"lower": 1000000, "upper": 1400000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-STAY-ESTIMATE"]},
      {"cost_id": "C-FOOD", "category": "food", "basis_refs": ["D1-S3", "D1-S5", "D2-S1", "D2-S4", "D2-S6"], "required": true, "quantity": 24, "unit": "person_meal", "unit_price_range_vnd": {"lower": 80000, "upper": 100000}, "amount_range_vnd": {"lower": 1920000, "upper": 2400000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-MEAL-ESTIMATE"]},
      {"cost_id": "C-ACTIVITY", "category": "activity", "basis_refs": ["D1-S2"], "required": true, "quantity": 4, "unit": "person_visit", "unit_price_range_vnd": {"lower": 250000, "upper": 250000}, "amount_range_vnd": {"lower": 1000000, "upper": 1000000}, "evidence_level": "estimate", "source_ids": ["S-POI"], "assumption_ids": ["A-TICKET-TRANGAN"]},
      {"cost_id": "C-OTHER", "category": "other", "basis_refs": [], "required": true, "quantity": 0, "unit": "group_trip", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-OTHER"]}
    ],
    "quantity_basis": {"room_count": 2, "nights": 1, "person_meals": 24},
    "manifest_complete": true,
    "missing_cost_ids": [],
    "known_subtotal_range_vnd": {"lower": 4720000, "upper": 5600000},
    "total_range_vnd": {"lower": 4720000, "upper": 5600000},
    "within_budget": true
  },
  "sources": [
    {"id": "S-GEO", "provider": "benchmark-fixture", "kind": "geocoding", "url": null, "retrieved_at": "2026-10-18T07:59:00+07:00", "source_updated_at": null, "attribution": "OpenStreetMap: địa danh & điểm tham quan.", "provenance_mode": "snapshot"},
    {"id": "S-POI", "provider": "benchmark-fixture", "kind": "poi", "url": null, "retrieved_at": "2026-10-18T07:59:00+07:00", "source_updated_at": null, "attribution": "OpenStreetMap & Wikipedia / RAG: thông tin di sản Tràng An & văn hóa địa phương.", "provenance_mode": "snapshot"},
    {"id": "S-ROUTE", "provider": "benchmark-fixture", "kind": "route", "url": null, "retrieved_at": "2026-10-18T07:59:00+07:00", "source_updated_at": null, "attribution": "OpenRouteService: tuyến đường & thời gian di chuyển ô tô 85 km.", "provenance_mode": "snapshot"},
    {"id": "S-CATALOG", "provider": "benchmark-fixture", "kind": "price", "url": null, "retrieved_at": "2026-10-18T07:59:00+07:00", "source_updated_at": null, "attribution": "Định mức chi phí ước tính (Cost Catalog v0), không phải báo giá thị trường.", "provenance_mode": "catalog"}
  ],
  "assumptions": [
    {"assumption_id": "A-CAR-OUT", "kind": "price", "text": "Ước tính xăng xe và cầu đường chặng đi Hà Nội - Ninh Bình: 400.000 VNĐ.", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-CAR-RETURN", "kind": "price", "text": "Ước tính xăng xe và cầu đường chặng về Ninh Bình - Hà Nội: 400.000 VNĐ (tổng ô tô khứ hồi: 800.000 VNĐ).", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-NO-LOCAL", "kind": "not_applicable", "text": "Chặng nội vùng bằng xe nhóm hoặc đi bộ được giả định nằm trong gói xe, không phát sinh chi phí thêm.", "source_ids": []},
    {"assumption_id": "A-STAY-ESTIMATE", "kind": "price", "text": "Giá phòng khách sạn là mức giá tham khảo trung bình của khu vực TP. Ninh Bình: 500.000–700.000 VNĐ/phòng/đêm (2 phòng × 1 đêm = 1.000.000–1.400.000 VNĐ), chưa phải đặt phòng thực tế.", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-MEAL-ESTIMATE", "kind": "price", "text": "Ước tính 6 bữa ăn nhóm cho 4 người (24 suất ăn), đơn giá 80.000–100.000 VNĐ/suất = 1.920.000–2.400.000 VNĐ.", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-TICKET-TRANGAN", "kind": "price", "text": "Vé vào cổng Quần thể danh thắng Tràng An: 4 vé × 250.000 VNĐ = 1.000.000 VNĐ.", "source_ids": ["S-POI"]},
    {"assumption_id": "A-NO-OTHER", "kind": "not_applicable", "text": "Không phát sinh chi phí phát sinh khác.", "source_ids": []},
    {"assumption_id": "A-DWELL", "kind": "timing", "text": "Thời gian tham quan Tràng An được áp dụng policy ước tính 120 phút.", "source_ids": ["S-POI"]},
    {"assumption_id": "A-BUFFER", "kind": "timing", "text": "Thời gian chạy ô tô 85 km là 90 phút kèm đệm 15 phút an toàn (tổng 105 phút/chặng).", "source_ids": ["S-ROUTE"]},
    {"assumption_id": "A-BREAK", "kind": "timing", "text": "Đảm bảo thời gian nghỉ trưa và ăn uống tối thiểu 60 phút mỗi ngày.", "source_ids": []},
    {"assumption_id": "A-FREE-WALK", "kind": "price", "text": "Hoạt động dạo cảnh quan phố cổ và ven sông là hoạt động tự do, miễn phí vé tham quan.", "source_ids": ["S-POI"]}
  ],
  "rag_citations": [],
  "explanations": [
    {"explanation_id": "E1", "text": "Lịch trình ưu tiên di sản Tràng An và văn hóa địa phương theo sở thích của bạn; phân bổ thời gian hợp lý (mỗi ngày nghỉ ≥ 60 phút, kết thúc trước 18:00); tổng chi phí cận trên 5.600.000đ nằm trong ngân sách 6.000.000đ của bạn.", "source_ids": ["S-ROUTE", "S-CATALOG"], "citation_ids": [], "assumption_ids": ["A-CAR-OUT", "A-CAR-RETURN", "A-STAY-ESTIMATE", "A-MEAL-ESTIMATE", "A-TICKET-TRANGAN", "A-BUFFER"]}
  ],
  "validation": {
    "candidate_id": "CP-HN-NB-4P",
    "feasibility": "feasible",
    "violations": [],
    "unknowns": [],
    "soft_score": {"interest_match": 1.0, "travel_minutes_upper": 105, "budget_upper_vnd": 5600000}
  },
  "warnings": [
    {"code": "FIXTURE_DATA", "message": "Bản mô phỏng • Đánh giá trên bộ dữ liệu giả lập; không xác nhận với API live.", "affected_refs": []}
  ],
  "resource_usage": {"external_http_calls": 0, "model_calls": 0, "total_tokens": 0, "elapsed_ms": 25, "repair_rounds": 0, "termination_reason": "accepted"}
}
```

### 4.2. Mẫu Response 2: Thiếu dữ liệu / Chưa xác minh (`partial` + `unverified`)

*Tình huống: khứ hồi 2 ngày 1 đêm, 2 người, TP.HCM ↔ Cần Thơ, chọn xe khách (`coach`). Nguồn chưa có giờ xe, giá vé và giá phòng nên tổng tiền để `null`, không điền số 0.*

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Response mẫu của `POST /api/v2/plans`.

```json
{
  "request_id": "fixture-plan-002",
  "generated_at": "2026-10-16T08:00:00+07:00",
  "timezone": "Asia/Ho_Chi_Minh",
  "status": "partial",
  "feasibility": "unverified",
  "data_mode": "fixture",
  "resolved_locations": {
    "origin": {"place_id": "P-HCM", "name": "TP. Hồ Chí Minh (fixture)", "province": "Thành phố Hồ Chí Minh", "country_code": "VN", "coordinates": [106.70, 10.77], "source_ids": ["S-GEO"]},
    "destination": {"place_id": "P-CT", "name": "Cần Thơ (fixture)", "province": "Cần Thơ", "country_code": "VN", "coordinates": [105.78, 10.03], "source_ids": ["S-GEO"]},
    "relation": "cross_province"
  },
  "transport": {
    "intercity": {"requested_mode": "coach", "selected_mode": "coach", "route_support": "unavailable", "reason": "Chưa có dữ liệu giờ xuất bến xe khách."},
    "local": {"requested_mode": "walk", "selected_mode": "walk", "route_support": "not_applicable", "reason": "Lịch ứng viên chưa có chặng nội vùng."}
  },
  "days": [
    {
      "day_number": 1,
      "date": null,
      "stops": [
        {"stop_id": "D1-S1", "kind": "origin_anchor", "place_id": "P-HCM", "poi_id": null, "location_ref_stop_id": null, "name": "TP. Hồ Chí Minh (fixture) — xuất phát", "coordinates": [106.70, 10.77], "arrival_time": null, "departure_time": null, "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []},
        {"stop_id": "D1-S2", "kind": "destination_anchor", "place_id": "P-CT", "poi_id": null, "location_ref_stop_id": null, "name": "Cần Thơ (fixture) — điểm đến", "coordinates": [105.78, 10.03], "arrival_time": null, "departure_time": null, "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []}
      ],
      "legs": [
        {"leg_id": "L1", "from_stop_id": "D1-S1", "to_stop_id": "D1-S2", "scope": "intercity", "mode": "coach", "route_support": "unavailable", "distance_meters": 165000, "duration_minutes_range": null, "buffer_minutes": 15, "departure_time": null, "arrival_time": null, "source_ids": [], "assumption_ids": ["A-ROAD-REF"]}
      ]
    },
    {
      "day_number": 2,
      "date": null,
      "stops": [
        {"stop_id": "D2-S1", "kind": "destination_anchor", "place_id": "P-CT", "poi_id": null, "location_ref_stop_id": null, "name": "Cần Thơ (fixture) — xuất phát về", "coordinates": [105.78, 10.03], "arrival_time": null, "departure_time": null, "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []},
        {"stop_id": "D2-S2", "kind": "origin_anchor", "place_id": "P-HCM", "poi_id": null, "location_ref_stop_id": null, "name": "TP. Hồ Chí Minh (fixture) — kết thúc", "coordinates": [106.70, 10.77], "arrival_time": null, "departure_time": null, "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []}
      ],
      "legs": [
        {"leg_id": "L2", "from_stop_id": "D2-S1", "to_stop_id": "D2-S2", "scope": "intercity", "mode": "coach", "route_support": "unavailable", "distance_meters": 165000, "duration_minutes_range": null, "buffer_minutes": 15, "departure_time": null, "arrival_time": null, "source_ids": [], "assumption_ids": ["A-ROAD-REF"]}
      ]
    }
  ],
  "budget": {
    "items": [
      {"cost_id": "C-OUT", "category": "transport", "basis_refs": ["L1"], "required": true, "quantity": 1, "unit": "group_leg", "unit_price_range_vnd": null, "amount_range_vnd": null, "evidence_level": "unavailable", "source_ids": [], "assumption_ids": ["A-COACH-QUOTE"]},
      {"cost_id": "C-RETURN", "category": "transport", "basis_refs": ["L2"], "required": true, "quantity": 1, "unit": "group_leg", "unit_price_range_vnd": null, "amount_range_vnd": null, "evidence_level": "unavailable", "source_ids": [], "assumption_ids": ["A-COACH-QUOTE"]},
      {"cost_id": "C-LOCAL", "category": "transport", "basis_refs": [], "required": true, "quantity": 0, "unit": "group_trip", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-LOCAL"]},
      {"cost_id": "C-STAY", "category": "stay", "basis_refs": ["D1-S2"], "required": true, "quantity": 1, "unit": "room_night", "unit_price_range_vnd": null, "amount_range_vnd": null, "evidence_level": "unavailable", "source_ids": [], "assumption_ids": []},
      {"cost_id": "C-FOOD", "category": "food", "basis_refs": [], "required": true, "quantity": 12, "unit": "person_meal", "unit_price_range_vnd": {"lower": 80000, "upper": 100000}, "amount_range_vnd": {"lower": 960000, "upper": 1200000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-FOOD-CT"]},
      {"cost_id": "C-ACTIVITY", "category": "activity", "basis_refs": [], "required": true, "quantity": 0, "unit": "person_visit", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-ACTIVITY"]},
      {"cost_id": "C-OTHER", "category": "other", "basis_refs": [], "required": true, "quantity": 0, "unit": "group_trip", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-OTHER"]}
    ],
    "quantity_basis": {"room_count": 1, "nights": 1, "person_meals": 12},
    "manifest_complete": false,
    "missing_cost_ids": ["C-OUT", "C-RETURN", "C-STAY"],
    "known_subtotal_range_vnd": {"lower": 960000, "upper": 1200000},
    "total_range_vnd": null,
    "within_budget": null
  },
  "sources": [
    {"id": "S-GEO", "provider": "benchmark-fixture", "kind": "geocoding", "url": null, "retrieved_at": "2026-10-16T07:59:00+07:00", "source_updated_at": null, "attribution": "Dữ liệu synthetic dùng thiết kế UI/Figma; không phải geocode live.", "provenance_mode": "snapshot"},
    {"id": "S-CATALOG", "provider": "benchmark-fixture", "kind": "price", "url": null, "retrieved_at": "2026-10-16T07:59:00+07:00", "source_updated_at": null, "attribution": "Định mức chi phí ước tính (Cost Catalog v0), không phải báo giá thị trường.", "provenance_mode": "catalog"}
  ],
  "assumptions": [
    {"assumption_id": "A-ROAD-REF", "kind": "access", "text": "Quãng đường 165 km chỉ là tham khảo đường bộ, chưa xác nhận thời gian xe khách chạy.", "source_ids": []},
    {"assumption_id": "A-COACH-QUOTE", "kind": "price", "text": "Chưa có báo giá vé xe khách tuyến này.", "source_ids": []},
    {"assumption_id": "A-NO-LOCAL", "kind": "not_applicable", "text": "Lịch ứng viên chưa có chặng nội vùng nên chưa phát sinh chi phí di chuyển tại chỗ.", "source_ids": []},
    {"assumption_id": "A-FOOD-CT", "kind": "price", "text": "2 người × 2 ngày × 3 bữa = 12 suất; 80.000–100.000 VNĐ/suất theo định mức catalog.", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-NO-ACTIVITY", "kind": "not_applicable", "text": "Lịch ứng viên chưa chọn hoạt động tham quan tính phí.", "source_ids": []},
    {"assumption_id": "A-NO-OTHER", "kind": "not_applicable", "text": "Fixture không có phí khác; không áp kết luận này cho chuyến live.", "source_ids": []}
  ],
  "rag_citations": [],
  "explanations": [
    {"explanation_id": "E1", "text": "Chưa thể xác minh giờ xe khách, giá vé và giá phòng nên tổng chi phí tạm thời để trống; mới biết riêng tiền ăn ước tính 960.000–1.200.000 VNĐ.", "source_ids": ["S-CATALOG"], "citation_ids": [], "assumption_ids": ["A-ROAD-REF", "A-COACH-QUOTE", "A-FOOD-CT"]}
  ],
  "validation": {
    "candidate_id": "CP-2",
    "feasibility": "unverified",
    "violations": [],
    "unknowns": [
      {"code": "MISSING_COACH_TIMETABLE", "affected_refs": ["L1", "L2"], "requirement": "Cần giờ xe khách xuất bến", "message": "Chưa có giờ xuất bến cho tuyến xe khách."},
      {"code": "MISSING_COACH_FARE", "affected_refs": ["C-OUT", "C-RETURN"], "requirement": "Cần giá vé xe khách", "message": "Chưa có giá vé xe khách hai chiều."},
      {"code": "MISSING_STAY_QUOTE", "affected_refs": ["C-STAY"], "requirement": "Cần giá phòng lưu trú", "message": "Chưa có giá phòng nghỉ cụ thể."}
    ],
    "soft_score": {"interest_match": 0.8, "travel_minutes_upper": null, "budget_upper_vnd": null}
  },
  "warnings": [
    {"code": "FIXTURE_DATA", "message": "Ví dụ thiết kế dùng dữ liệu synthetic; không phải kết quả live.", "affected_refs": []},
    {"code": "ROUTE_MODE_UNSUPPORTED", "message": "Thời gian xe khách chưa được xác thực; giờ các chặng để trống.", "affected_refs": ["L1", "L2"]},
    {"code": "PRICE_DATA_UNAVAILABLE", "message": "Vé xe khách và phòng nghỉ chưa có giá; tổng chi phí hiển thị null.", "affected_refs": ["C-OUT", "C-RETURN", "C-STAY"]}
  ],
  "resource_usage": {"external_http_calls": 0, "model_calls": 0, "total_tokens": 0, "elapsed_ms": 20, "repair_rounds": 0, "termination_reason": "accepted"}
}
```

### 4.3. Mẫu Response 3: Bất khả thi (`complete` + `infeasible`)

*Tình huống: khứ hồi 1 ngày Hà Nội ↔ Sa Pa bằng ô tô, 2 người, ngân sách 5.000.000 VNĐ, `min_break_minutes_per_day = 0` để chỉ minh họa hai vi phạm chính. Mỗi chặng 330 phút + 15 phút đệm = 345 phút; hai chặng 690 phút, về đến nơi 19:30. Dữ liệu đủ nên `status = complete`, nhưng vượt trần di chuyển ngày (240 phút) và vượt `day_end` (18:00). Chi phí 3.880.000–4.600.000 VNĐ vẫn trong ngân sách. Trả về HTTP 200 kèm lịch ứng viên để giao diện chỉ ra chỗ vi phạm.*

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Response mẫu của `POST /api/v2/plans`. Số phút và chi phí là giả định fixture, không phải số đo thực tế.

```json
{
  "request_id": "fixture-plan-003",
  "generated_at": "2026-10-16T08:00:00+07:00",
  "timezone": "Asia/Ho_Chi_Minh",
  "status": "complete",
  "feasibility": "infeasible",
  "data_mode": "fixture",
  "resolved_locations": {
    "origin": {"place_id": "P-HN", "name": "Hà Nội (fixture)", "province": "Hà Nội", "country_code": "VN", "coordinates": [105.85, 21.03], "source_ids": ["S-GEO"]},
    "destination": {"place_id": "P-SP", "name": "Sa Pa (fixture)", "province": "Lào Cai", "country_code": "VN", "coordinates": [103.84, 22.34], "source_ids": ["S-GEO"]},
    "relation": "cross_province"
  },
  "transport": {
    "intercity": {"requested_mode": "car", "selected_mode": "car", "route_support": "supported", "reason": "Thời gian ô tô liên tỉnh từ fixture có nhãn."},
    "local": {"requested_mode": "car", "selected_mode": "car", "route_support": "not_applicable", "reason": "Lịch ứng viên chỉ có hai chặng liên tỉnh."}
  },
  "days": [
    {
      "day_number": 1,
      "date": null,
      "stops": [
        {"stop_id": "D1-S1", "kind": "origin_anchor", "place_id": "P-HN", "poi_id": null, "location_ref_stop_id": null, "name": "Hà Nội (fixture) — xuất phát", "coordinates": [105.85, 21.03], "arrival_time": "08:00", "departure_time": "08:00", "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []},
        {"stop_id": "D1-S2", "kind": "destination_anchor", "place_id": "P-SP", "poi_id": null, "location_ref_stop_id": null, "name": "Sa Pa (fixture) — điểm đến", "coordinates": [103.84, 22.34], "arrival_time": "13:45", "departure_time": "13:45", "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []},
        {"stop_id": "D1-S3", "kind": "origin_anchor", "place_id": "P-HN", "poi_id": null, "location_ref_stop_id": null, "name": "Hà Nội (fixture) — kết thúc", "coordinates": [105.85, 21.03], "arrival_time": "19:30", "departure_time": "19:30", "visit_minutes": 0, "visit_minutes_range": null, "opening_hours": null, "source_ids": ["S-GEO"], "assumption_ids": []}
      ],
      "legs": [
        {"leg_id": "L1", "from_stop_id": "D1-S1", "to_stop_id": "D1-S2", "scope": "intercity", "mode": "car", "route_support": "supported", "distance_meters": 320000, "duration_minutes_range": {"lower": 300, "upper": 330}, "buffer_minutes": 15, "departure_time": "08:00", "arrival_time": "13:45", "source_ids": ["S-ROUTE"], "assumption_ids": ["A-ROAD-TRAVEL", "A-BUFFER"]},
        {"leg_id": "L2", "from_stop_id": "D1-S2", "to_stop_id": "D1-S3", "scope": "intercity", "mode": "car", "route_support": "supported", "distance_meters": 320000, "duration_minutes_range": {"lower": 300, "upper": 330}, "buffer_minutes": 15, "departure_time": "13:45", "arrival_time": "19:30", "source_ids": ["S-ROUTE"], "assumption_ids": ["A-ROAD-TRAVEL", "A-BUFFER"]}
      ]
    }
  ],
  "budget": {
    "items": [
      {"cost_id": "C-OUT", "category": "transport", "basis_refs": ["L1"], "required": true, "quantity": 1, "unit": "group_leg", "unit_price_range_vnd": {"lower": 1700000, "upper": 2000000}, "amount_range_vnd": {"lower": 1700000, "upper": 2000000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-CAR-EXPENSE"]},
      {"cost_id": "C-RETURN", "category": "transport", "basis_refs": ["L2"], "required": true, "quantity": 1, "unit": "group_leg", "unit_price_range_vnd": {"lower": 1700000, "upper": 2000000}, "amount_range_vnd": {"lower": 1700000, "upper": 2000000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-CAR-EXPENSE"]},
      {"cost_id": "C-LOCAL", "category": "transport", "basis_refs": [], "required": true, "quantity": 0, "unit": "group_trip", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-LOCAL"]},
      {"cost_id": "C-STAY", "category": "stay", "basis_refs": [], "required": true, "quantity": 0, "unit": "room_night", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-NIGHT"]},
      {"cost_id": "C-FOOD", "category": "food", "basis_refs": [], "required": true, "quantity": 6, "unit": "person_meal", "unit_price_range_vnd": {"lower": 80000, "upper": 100000}, "amount_range_vnd": {"lower": 480000, "upper": 600000}, "evidence_level": "estimate", "source_ids": ["S-CATALOG"], "assumption_ids": ["A-MEAL-ESTIMATE"]},
      {"cost_id": "C-ACTIVITY", "category": "activity", "basis_refs": [], "required": true, "quantity": 0, "unit": "person_visit", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-ACTIVITY"]},
      {"cost_id": "C-OTHER", "category": "other", "basis_refs": [], "required": true, "quantity": 0, "unit": "group_trip", "unit_price_range_vnd": null, "amount_range_vnd": {"lower": 0, "upper": 0}, "evidence_level": "not_applicable", "source_ids": [], "assumption_ids": ["A-NO-OTHER"]}
    ],
    "quantity_basis": {"room_count": 1, "nights": 0, "person_meals": 6},
    "manifest_complete": true,
    "missing_cost_ids": [],
    "known_subtotal_range_vnd": {"lower": 3880000, "upper": 4600000},
    "total_range_vnd": {"lower": 3880000, "upper": 4600000},
    "within_budget": true
  },
  "sources": [
    {"id": "S-GEO", "provider": "benchmark-fixture", "kind": "geocoding", "url": null, "retrieved_at": "2026-10-16T07:59:00+07:00", "source_updated_at": null, "attribution": "Dữ liệu synthetic dùng thiết kế UI/Figma; không phải geocode live.", "provenance_mode": "snapshot"},
    {"id": "S-ROUTE", "provider": "benchmark-fixture", "kind": "route", "url": null, "retrieved_at": "2026-10-16T07:59:00+07:00", "source_updated_at": null, "attribution": "Thời gian/quãng đường synthetic có nhãn fixture.", "provenance_mode": "snapshot"},
    {"id": "S-CATALOG", "provider": "benchmark-fixture", "kind": "price", "url": null, "retrieved_at": "2026-10-16T07:59:00+07:00", "source_updated_at": null, "attribution": "Định mức chi phí ước tính, không phải báo giá thị trường.", "provenance_mode": "catalog"}
  ],
  "assumptions": [
    {"assumption_id": "A-ROAD-TRAVEL", "kind": "timing", "text": "Thời gian chạy ô tô một chiều theo fixture là 300–330 phút; dùng cận trên 330 phút.", "source_ids": ["S-ROUTE"]},
    {"assumption_id": "A-BUFFER", "kind": "timing", "text": "Dành thêm 15 phút đệm cho mỗi chặng có di chuyển.", "source_ids": []},
    {"assumption_id": "A-CAR-EXPENSE", "kind": "price", "text": "Ước tính xăng xe và phí cao tốc mỗi chiều 1.700.000–2.000.000 VNĐ theo giả định fixture.", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-NO-LOCAL", "kind": "not_applicable", "text": "Lịch ứng viên chỉ có hai chặng liên tỉnh đi và về, không phát sinh di chuyển trong địa phương.", "source_ids": []},
    {"assumption_id": "A-NO-NIGHT", "kind": "not_applicable", "text": "Chuyến đi 1 ngày có 0 đêm lưu trú.", "source_ids": []},
    {"assumption_id": "A-MEAL-ESTIMATE", "kind": "price", "text": "2 người × 1 ngày × 3 bữa = 6 suất; 80.000–100.000 VNĐ/suất theo fixture.", "source_ids": ["S-CATALOG"]},
    {"assumption_id": "A-NO-ACTIVITY", "kind": "not_applicable", "text": "Lịch ứng viên không còn thời gian cho hoạt động tham quan.", "source_ids": []},
    {"assumption_id": "A-NO-OTHER", "kind": "not_applicable", "text": "Fixture không có phí khác; không áp kết luận này cho chuyến live.", "source_ids": []}
  ],
  "rag_citations": [],
  "explanations": [
    {"explanation_id": "E1", "text": "Kế hoạch không khả thi: hai chặng đi và về mất 690 phút (2 × (330 phút chạy + 15 phút đệm)), vượt trần di chuyển 240 phút/ngày và kết thúc lúc 19:30, muộn hơn giờ kết thúc ngày 18:00. Bạn có thể tăng số ngày lên 2 hoặc chọn điểm đến gần hơn.", "source_ids": ["S-ROUTE"], "citation_ids": [], "assumption_ids": ["A-ROAD-TRAVEL", "A-BUFFER"]}
  ],
  "validation": {
    "candidate_id": "CP-3",
    "feasibility": "infeasible",
    "violations": [
      {"code": "MAX_DAILY_TRAVEL_EXCEEDED", "affected_refs": ["L1", "L2"], "observed": {"travel_minutes_upper": 690}, "limit": {"max_daily_travel_minutes": 240}, "message": "Tổng thời gian di chuyển 690 phút vượt trần 240 phút/ngày."},
      {"code": "DAY_WINDOW_EXCEEDED", "affected_refs": ["D1-S3"], "observed": {"end_time": "19:30"}, "limit": {"day_end": "18:00"}, "message": "Lịch kết thúc lúc 19:30, muộn hơn giờ kết thúc ngày 18:00."}
    ],
    "unknowns": [],
    "soft_score": {"interest_match": 0.0, "travel_minutes_upper": 690, "budget_upper_vnd": 4600000}
  },
  "warnings": [
    {"code": "FIXTURE_DATA", "message": "Ví dụ thiết kế dùng dữ liệu synthetic; không phải kết quả live.", "affected_refs": []},
    {"code": "PLAN_INFEASIBLE", "message": "Chuyến đi không thể thực hiện trong 1 ngày bằng ô tô với các ràng buộc hiện tại.", "affected_refs": ["L1", "L2"]}
  ],
  "resource_usage": {"external_http_calls": 0, "model_calls": 0, "total_tokens": 0, "elapsed_ms": 20, "repair_rounds": 0, "termination_reason": "no_progress"}
}
```

### 4.4. Mẫu Response 4: Lỗi kiểm tra dữ liệu (HTTP 422)

*Tình huống: người dùng nhập "Tân Phú" không kèm tỉnh. Hệ thống không tự đoán mà trả lỗi yêu cầu làm rõ, tuân thủ nguyên tắc không tự chọn kết quả đầu tiên (FR-01).*

> [!NOTE]
> **Dữ liệu giả lập — chưa gọi API live.** Phong bì lỗi HTTP 422 mô phỏng của `POST /api/v2/plans` (phong bì lỗi không có trường `warnings`).

```json
{
  "request_id": "fixture-err-422-001",
  "error": {
    "code": "LOCATION_AMBIGUOUS",
    "message": "Tên điểm đến 'Tân Phú' chưa đủ rõ, có thể thuộc nhiều tỉnh/thành. Vui lòng chọn tỉnh/thành cụ thể.",
    "retryable": false,
    "details": {
      "field": "destination",
      "suggestions": [
        {"query": "Tân Phú", "province": "Thành phố Hồ Chí Minh"},
        {"query": "Tân Phú", "province": "Đồng Nai"}
      ]
    }
  }
}
```

### 4.5. Bảng thiết kế giao diện xử lý các mã lỗi HTTP

Với mọi lỗi dưới đây: nếu là lượt sửa thì **khôi phục nguyên vẹn kết quả cũ** (kèm banner thông báo), nếu là lần đầu thì hiện lỗi ngay trên Form. Giao diện người dùng không hiển thị mã lỗi kỹ thuật hay stack trace thô.

| Mã HTTP | Mã lỗi (`error.code`) | Nguyên nhân | Cách giao diện hiển thị (Figma UI/UX) |
| :--- | :--- | :--- | :--- |
| **422** | `LOCATION_AMBIGUOUS` | Địa danh trùng tên hoặc chưa rõ cấp hành chính (ví dụ "Hải", "Tân Phú"). | Modal *"Làm rõ địa danh của bạn"*, mô tả *"Chúng tôi tìm thấy nhiều địa điểm phù hợp, vui lòng bấm chọn đúng nơi bạn muốn đến:"*, danh sách gợi ý dạng Radio; hai nút: **"Xác nhận chọn"** (chọn và tính toán lại) và **"Hủy"** (đóng modal để người dùng tự gõ lại trên form). Tuyệt đối không tự chọn gợi ý đầu tiên. |
| **422** | `INVALID_INPUT` / `OUTSIDE_VIETNAM` | Thiếu trường bắt buộc, giá trị ngoài giới hạn (ví dụ số ngày > 5, người > 10), hoặc địa điểm ngoài Việt Nam. | Viền đỏ ô nhập sai kèm câu thông báo lỗi tiếng Việt cụ thể ngay dưới ô (theo `details.field`), không gọi API lại tự động. |
| **429** | `REQUEST_LIMIT_REACHED` | Hệ thống đang xử lý tối đa 2 kế hoạch đồng thời. | Khóa nút tính toán, hiện banner: *"Hệ thống đang xử lý nhiều yêu cầu cùng lúc, vui lòng thử lại sau giây lát."* Nếu server trả header `Retry-After`, hiển thị đồng hồ đếm ngược và tự động mở lại nút khi về 0. |
| **503** | `PROVIDER_QUOTA_EXHAUSTED` | Dịch vụ bản đồ/AI bên ngoài đạt trần hạn mức quota trong ngày. | Banner cảnh báo màu vàng: *"Dịch vụ bản đồ tạm thời đạt giới hạn trong ngày. Bạn có thể thử lại vào ngày mai hoặc liên hệ quản trị viên."* Không hiển thị nút thử lại ngay. |
| **503** | `PROVIDER_UNAVAILABLE` | Nhà cung cấp dữ liệu bản đồ hoặc POI tạm ngưng phục vụ/bảo trì. | Banner vàng: *"Dịch vụ dữ liệu bản đồ tạm thời gián đoạn. Vui lòng thử lại sau giây lát."* Có `Retry-After` thì hiển thị đếm ngược. |
| **503** | `RESOURCE_BUDGET_EXHAUSTED` | Hết trần tài nguyên tính toán (vòng lặp sửa chữa) trước khi tìm ra lịch trình tối ưu. | Banner: *"Yêu cầu của bạn khá phức tạp so với hạn mức xử lý. Bạn có thể nới bớt điều kiện (tăng thời gian/ngân sách) hoặc thử lại sau."* |
| **504** | `PROVIDER_TIMEOUT` / `REQUEST_DEADLINE_EXCEEDED` | Quá thời hạn xử lý cho phép (trên 90 giây khi gọi dịch vụ ngoài). | - **Lần đầu:** Thông báo *"Thời gian xử lý quá lâu. Vui lòng bấm 'Thử lại'."* (giữ nguyên dữ liệu trên form).<br>- **Lượt sửa:** Hiện banner nổi ở đầu trang: *"504 — Tính toán lại không thành công. Quá thời gian xử lý 90 giây khi kết nối dịch vụ bản đồ. Kết quả trước đó của bạn vẫn được giữ nguyên đầy đủ bên dưới."* kèm 2 nút **"Thử lại"** và **"Đóng thông báo"**. |
| **500** | `INTERNAL_ERROR` | Lỗi máy chủ ngoài dự kiến. | Banner: *"Đã xảy ra lỗi hệ thống, vui lòng thử lại sau."* |

> [!NOTE]
> **Lưu ý quan trọng:** Các kết quả **bất khả thi** (`infeasible`), **thiếu dữ liệu** (`partial`/`unverified`) hoặc **không có dữ liệu** (`no_data`) vẫn được máy chủ trả về với mã **HTTP 200**. Trình duyệt hiển thị bình thường trên màn hình kết quả với các huy hiệu trạng thái tương ứng, tuyệt đối không bắt lỗi hay chặn hiển thị như các mã lỗi HTTP 4xx/5xx.

---

## PHẦN 5: KIỂM VÀ BÀN GIAO

### 5.1. Checklist bàn giao đồng bộ 100% với Figma Prototype (`P1-06` — Quang Huy)

- [x] **Màn hình Form nhập liệu ("Điều kiện chuyến đi / Lên đường có cơ sở"):**
  - Đầy đủ các trường: Điểm xuất phát, Điểm đến, Loại chuyến (Radio Khứ hồi / Một chiều).
  - Bộ chọn số ngày dạng Button Group / Tabs 5 mức: `1 ngày`, `2 ngày`, `3 ngày`, `4 ngày`, `5 ngày`.
  - Bộ đếm số người dạng Stepper `− 4 người +` (giới hạn 1–10).
  - Ô nhập Ngân sách nhóm (VND) kèm nhãn minh bạch *"Không có giá ghi 'Chưa có dữ liệu', không mặc định bằng 0"*.
  - Thẻ sở thích dạng Chip chọn nhiều: `Văn hóa`, `Ẩm thực`, `Thiên nhiên`, `Giải trí`, `Nghỉ dưỡng`.
  - Hai dropdown phương tiện riêng biệt: Liên tỉnh và Tại điểm đến.
  - Vùng gập mở Accordion `Tùy chọn nâng cao ⌃`: Khung giờ hoạt động (`08:00 – 18:00`), Thời gian nghỉ tối thiểu/ngày (`60 phút`).
  - Nút hành động chính: **"Lập kế hoạch du lịch"**.
- [x] **Màn hình Chờ ("ĐANG XỬ LÝ · MULTI-AGENT"):**
  - Tiêu đề: *"Đang tìm kiếm địa điểm tham quan & tối ưu lịch trình theo ngân sách... Quá trình có thể mất từ 30–90 giây, vui lòng không tải lại trang."*
  - Stepper tiến trình trực quan 3 bước: `Tiếp nhận điều kiện chuyến đi` ➔ `Đang đối chiếu địa điểm & chặng di chuyển` ➔ `Cân đối chi phí và xây dựng lịch trình`.
  - Nút **"Hủy yêu cầu"** và nhãn minh bạch *"Tiến trình mô phỏng tĩnh. Chưa gọi API live."*
- [x] **Màn hình Kết quả ("KẾ HOẠCH MÔ PHỎNG · VIỆT NAM"):**
  - Thanh tiêu đề tóm tắt: `Hà Nội ➔ Ninh Bình | 2 ngày 1 đêm | 4 người | Khứ hồi bằng Ô tô`.
  - Hai huy hiệu độc lập: Tính khả thi (`Khả thi (Feasible)`) và Độ đầy đủ dữ liệu (`Dữ liệu đầy đủ (Complete)`).
  - Hai nút hành động: **"Sửa điều kiện"** và **"Xuất lịch trình"**.
  - Cột trái: Thẻ tóm tắt chuyến đi (thời lượng, quy mô phòng, phương tiện, sở thích) + Bảng **Dự toán chi phí nhóm** (đủ 7 hạng mục, tách biệt Đơn giá & Thành tiền, tổng ước tính 4.720.000đ – 5.600.000đ, so sánh ngân sách 6.000.000đ với huy hiệu `✓ Nằm trong ngân sách (Theo cận trên)`).
  - Cột phải: Tabs chọn Ngày (`Ngày 1`, `Ngày 2`) + Timeline chi tiết từng mốc giờ + Khung **Nguồn trích dẫn & Giả định** + Thẻ luận chứng **"Vì sao lịch trình này phù hợp?"** (`E1`).
- [x] **Luồng Sửa điều kiện (Drawer "BẢN NHÁP · CHƯA ÁP DỤNG"):**
  - Nút **"Sửa điều kiện"** mở Drawer giữ nguyên kết quả cũ phía dưới.
  - Điền sẵn dữ liệu cũ, nút **"Tính toán lại"** và **"Hủy bỏ"**.
  - Khi tính toán lại, nền mờ kết quả cũ; nếu lỗi (ví dụ timeout 504), khôi phục nguyên vẹn kết quả cũ kèm banner cảnh báo 504 có nút **"Thử lại"** và **"Đóng thông báo"**.
- [x] **Modal Địa danh mơ hồ (422 `LOCATION_AMBIGUOUS`):**
  - Tiêu đề *"Làm rõ địa danh của bạn"*, danh sách radio chọn địa danh, nút **"Xác nhận chọn"** và nút **"Hủy"**; không bao giờ tự chọn kết quả đầu tiên.

### 5.2. Đối chiếu tên trường với `api-contract-v1.md`

Hai Request, ba Response 200 và phong bì 422 trong tài liệu này dùng đúng tên trường, enum và cấu trúc của hợp đồng (mục 2, 3, 4, 5, 7). Bảng 4.5 dùng đúng các mã lỗi của mục 7. Phần đối chiếu **tên nút và nhãn trên Figma** làm cùng Quang Huy vào ngày 18/10.

### 5.3. Các điểm cần Trưởng nhóm xác nhận (không chặn bàn giao)

1. Mã violation `MAX_DAILY_TRAVEL_EXCEEDED` và `DAY_WINDOW_EXCEEDED` do nhóm đặt; cần khớp với danh mục mã trong `trip-domain-v1.md`.
2. Với kế hoạch bất khả thi trong fixture, `termination_reason = "no_progress"` và `repair_rounds = 0` (bất khả thi ngay từ ma trận tuyến thô sơ bộ, không phát sinh vòng sửa); cần xác nhận cách chọn lý do dừng chuẩn với Coordinator.
3. Ví dụ địa danh mơ hồ "Tân Phú" (ca test C-07) cần kiểm tra danh sách gợi ý thực tế từ Geocoder adapter của OpenRouteService.
4. Ghi chú về Render Free (ngủ 15 phút, khởi động 30–50 giây) là kinh nghiệm hạ tầng, không nằm trong hợp đồng API.

---

## 5.4. Ghi chú tiếp nhận & Đánh giá của Trưởng nhóm (19/10/2026 — Quốc Hướng)

1. **Nghiệm thu tài liệu:** Bản đặc tả này được phê duyệt làm **chuẩn đặc tả nghiệp vụ & flow Frontend v1 chính thức** cho toàn bộ đồ án SE214 (nhiệm vụ `P0-03`).
2. **Đồng bộ ứng dụng mẫu:** Toàn bộ flow người dùng (Edit Drawer, Radio Disambiguation Modal, Stepper 3 bước với nút Hủy, bảo toàn kết quả cũ khi lỗi và validation) đã được lập trình hoàn chỉnh trong prototype React tại thư mục `frontend/`, kiểm tra `bun run build` đạt 0 lỗi.
3. **Cơ chế gợi ý địa danh mơ hồ (422):** Thống nhất dùng schema `suggestions: [{query, province, label}]` để vừa map trực tiếp vào `LocationQuery` của request, vừa hiển thị nhãn thân thiện cho người dùng, đồng thời không để lộ tọa độ thô chưa xác thực ở phong bì lỗi.
4. **Mã vi phạm (Violations):** Xác nhận 3 mã `BUDGET_EXCEEDED`, `MAX_DAILY_TRAVEL_EXCEEDED`, `DAY_WINDOW_EXCEEDED` là mã vi phạm làm việc hợp lệ trong Sprint 1; sẽ được cập nhật chính thức vào danh mục mã miền tại `trip-domain-v1.md` ở Sprint 2.
5. **Tags sở thích:** Giữ nguyên 6 thẻ chuẩn tương ứng 1:1 với enum Pydantic (`culture`, `food`, `nature`, `relaxation`, `family`, `adventure`), sử dụng nhãn hiển thị tiếng Việt ngắn gọn của bản thiết kế Figma.

