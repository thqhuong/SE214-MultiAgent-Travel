# Báo cáo Bàn giao Sprint 2 — Phạm Viết Quang Huy (P2-Frontend)

> **Mã công việc**: `P2-Frontend` / Issue #13  
> **Người thực hiện**: Phạm Viết Quang Huy (`@phamhuy273` - MSSV: 24520692)  
> **Nhánh phát triển**: `feat/13-plan-result-view`  
> **Gói bàn giao**: Hoàn thiện Màn hình Kết quả Kế hoạch Du lịch (`PlanResultView`), Ca kiểm thử Sprint 2 (`TC-01`), Thanh Tinh chỉnh nhanh (`ReplanControlBar`), Drawer Sửa điều kiện (`EditCriteriaDrawer`) và Nâng cấp UI/UX chuẩn Travel Tech hiện đại  
> **Ngày hoàn thành**: 31/10/2026 (Đúng hạn Sprint 2: 21/10 – 03/11/2026)

---

## 1. Tóm tắt kết quả thực hiện trong Sprint 2

Trong Sprint 2, thành viên **Phạm Viết Quang Huy** phụ trách hoàn thiện giao diện màn hình kết quả và các tương tác cốt lõi của hệ thống SE214 Multi-Agent Travel Planner, bám sát các yêu cầu từ Issue #13, hợp đồng dữ liệu API v2 và phối hợp cùng **Lê Thu An**:

### 1.1. Màn hình Kết quả Kế hoạch Du lịch (`PlanResultView.tsx`)
- **Kiến trúc Timeline 3 cột trực quan**:
  - Cột 1 (Giờ đến/rời rõ ràng, không dùng giá trị fallback giả).
  - Cột 2 (Đường ray `tl-rail` và chấm trạng thái `tl-dot` liên kết các điểm dừng chân).
  - Cột 3 (Thẻ thông tin điểm dừng: tên địa danh, thời gian mở cửa, thời lượng tham quan, và trích dẫn căn cứ dữ liệu `S-GEO`, `S-POI`).
- **Chặng di chuyển liên kết (Legs)**: Hiển thị icon phương tiện (`Bike`/`Car`), cự ly (km), thời lượng di chuyển ước tính và thời gian đệm (`+15m đệm`).
- **Thanh chuyển đổi ngày (Day Tabs)**: Hỗ trợ chuyển đổi mượt mà giữa các ngày trong hành trình (Ngày 1 / Ngày 2).
- **Banner Hero điện ảnh**: Hình ảnh phong cảnh sắc nét với lớp phủ gradient Deep Slate 900 nửa dưới và các badge kính mờ (`.badge-glass`) thể hiện tính khả thi và mức độ đầy đủ của dữ liệu.
- **Sidebar Bản kê chi phí toàn nhóm**:
  - Hộp tổng dự toán tinh gọn chuẩn Fintech/Travel Tech, dải số tiền nằm gọn trên 1 dòng duy nhất, so sánh trực quan với hạn mức ngân sách nhóm.
  - Gom toàn bộ cảnh báo chi phí bắt buộc còn thiếu vào **1 khối cảnh báo duy nhất** (`.alert-missing`).
  - Các mục chi phí chưa rõ giá được gán nhãn trung tính nét đứt `Chưa có giá niêm yết` (tuyệt đối không mặc định bằng 0đ).
- **Khối Kiểm định độc lập (`PlanValidator`)**: Hiển thị kết quả kiểm định tự động về ngân sách nhóm, tuyến đường di chuyển, trích dẫn nguồn và nút bấm **"Xuất hồ sơ hành trình (JSON)"**.

### 1.2. Ca kiểm thử chuẩn Sprint 2 (`TC-01: 2 người, 2 ngày`)
- Đã bổ sung bộ fixture hoàn chỉnh:
  - `frontend/src/fixtures/request_2d2p_3m.json`: Request 2 người, 2 ngày, ngân sách 3.000.000đ.
  - `frontend/src/fixtures/response_complete_feasible_2d2p.json`: Response khả thi, chi phí thực tế 2.460.000đ nằm trong hạn mức.
- Tích hợp trực tiếp vào dropdown kịch bản thử nghiệm trên Header để nghiệm thu tức thời.

### 1.3. Thanh Tinh chỉnh nhanh (`ReplanControlBar.tsx`)
- Cho phép người dùng điều chỉnh nhanh ngân sách, số ngày (1–5) và số người (1–10) với icon Lucide (`Wallet`, `CalendarDays`, `Users`) và hiệu ứng focus viền sáng.

### 1.4. Drawer "Sửa điều kiện chuyến đi" (`EditCriteriaDrawer.tsx`)
- Drawer trượt từ cạnh phải với hiệu ứng làm mờ nền (backdrop blur).
- Giữ nguyên kết quả đang xem phía sau, gắn nhãn *"BẢN NHÁP · CHƯA ÁP DỤNG"*, cho phép người dùng thay đổi mọi thông số và bấm *"Tính toán lại"*.

### 1.5. Nâng cấp toàn diện UI/UX theo phong cách Travel Tech hiện đại
- **Đồng bộ Typography**: Thống nhất 100% font chữ `Be Vietnam Pro` cho toàn bộ ứng dụng, khử hoàn toàn lỗi dính dấu tiếng Việt (`letter-spacing: 0`), loại bỏ font serif `Lora` để giao diện liền mạch, trẻ trung.
- **Bảng màu hiện đại (Slate & Ocean Blue)**: Sử dụng nền trang Slate-50 (`#F8FAFC`), thẻ trắng tinh khiết (`#FFFFFF`), viền mỏng Slate-200 (`#E2E8F0`), màu chủ đạo xanh biển công nghệ (`#2563EB`) và dải cảnh báo dịu mắt, loại bỏ hoàn toàn cảm giác ngả vàng/nâu cũ.
- **Bố cục lưới form thông thoáng**: Tách riêng hàng thời gian và số người thành 2 cột rộng rãi (mỗi bên 50% chiều rộng), các nút pill ngày `1N–5N` có không gian thoải mái, không bị chật chội.

---

## 2. Bằng chứng kiểm thử & Hình ảnh nghiệm thu (Verification Evidence)

### 2.1. Kiểm thử biên dịch (Build Verification)
```bash
$ cd frontend
$ npm run build
> tsc && vite build

vite v5.4.21 building for production...
transforming...
✓ 2089 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   1.08 kB │ gzip:  0.67 kB
dist/assets/index-Dk1qVCh1.css   24.20 kB │ gzip:  5.58 kB
dist/assets/index-rp8gWM6g.js   262.12 kB │ gzip: 76.70 kB
✓ built in 1.93s
```
- **Kết quả**: Exit code `0`, 0 lỗi TypeScript strict mode, 0 cảnh báo linter.

---

### 2.2. Hình ảnh minh chứng các ca kiểm thử chính

#### Minh chứng 1: Màn hình Thiết lập điều kiện chuyến đi ban đầu (`TripInputForm`)
*Bố cục 2 cột cân xứng, hàng chọn ngày 1N–5N rộng rãi, stepper số người to rõ, gợi ý lộ trình nhanh.*
![Trip Input Form](./screenshots/01_trip_input_form.png)

---

#### Minh chứng 2: Ca kiểm thử chuẩn Sprint 2 (`TC-01: 2 người, 2 ngày – Hợp lệ / Khả thi`)
*Kịch bản hoàn thành hợp lệ (HTTP 200), tổng chi phí 2.460.000đ nằm trong ngân sách 3.000.000đ, timeline 2 ngày mượt mà.*
![TC-01 2D2P Complete Feasible](./screenshots/02_plan_result_tc01_2d2p.png)

---

#### Minh chứng 3: Kịch bản Dữ liệu thiếu một phần (`Partial / Unverified`)
*Khi thiếu giá vé tham quan, hệ thống không mặc định 0đ mà hiển thị "Chưa có giá niêm yết" và gom vào khối cảnh báo duy nhất.*
![Partial Unverified Hoi An](./screenshots/03_plan_result_partial_unverified.png)

---

#### Minh chứng 4: Kịch bản Vi phạm ngân sách (`Infeasible Budget Violation`)
*Tổng dự toán vượt hạn mức nhóm thiết lập, hiển thị cảnh báo vi phạm chi phí màu đỏ và badge không khả thi.*
![Infeasible Budget Sa Pa](./screenshots/04_plan_result_infeasible_budget.png)

---

#### Minh chứng 5: Drawer "Sửa điều kiện chuyến đi"
*Drawer mở từ cạnh phải, giữ nguyên kết quả phía sau, gắn nhãn Bản nháp chưa áp dụng.*
![Edit Criteria Drawer](./screenshots/05_edit_criteria_drawer.png)

---

## 3. Danh mục tệp mã nguồn bàn giao

| Đường dẫn tệp | Mô tả công việc |
| :--- | :--- |
| `frontend/src/components/PlanResultView.tsx` | Màn hình kết quả: Timeline 3 cột, hero banner, sidebar chi phí, kiểm định |
| `frontend/src/components/TripInputForm.tsx` | Form nhập điều kiện: Tối ưu lưới 2 cột, pill ngày thoáng đãng, stepper |
| `frontend/src/components/ReplanControlBar.tsx` | Thanh tinh chỉnh nhanh: Ngân sách, số ngày, số người kèm icon Lucide |
| `frontend/src/components/EditCriteriaDrawer.tsx` | Drawer sửa điều kiện chuyến đi dạng trượt |
| `frontend/src/components/Navbar.tsx` | Header nhận diện thương hiệu, dropdown chuyển kịch bản thử nghiệm, nút reset |
| `frontend/src/styles/index.css` | Hệ thống Design Tokens chuẩn Travel Tech (Slate & Ocean Blue, Be Vietnam Pro) |
| `frontend/src/fixtures/request_2d2p_3m.json` | Fixture dữ liệu đầu vào ca kiểm thử TC-01 |
| `frontend/src/fixtures/response_complete_feasible_2d2p.json` | Fixture dữ liệu kết quả ca kiểm thử TC-01 |
| `frontend/src/fixtures/index.ts` | Export và tích hợp ca kiểm thử TC-01 |
| `frontend/src/services/planService.ts` | Tích hợp kịch bản TC-01 vào tầng service |
| `frontend/index.html` | Cấu hình Google Fonts `Be Vietnam Pro` chuẩn tiếng Việt |
| `docs/planning/screenshots/` | Thư mục lưu trữ 5 ảnh chụp màn hình minh chứng nghiệm thu |
| `docs/planning/QUANG_HUY_SPRINT_02_DELIVERABLE.md` | Tài liệu báo cáo bàn giao Sprint 2 chính thức |
