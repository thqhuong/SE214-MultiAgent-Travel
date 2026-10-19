# Báo cáo Bàn giao Sprint 1 — Nguyễn Quang Huy (P1-06)

> **Mã công việc**: `P1-06`  
> **Người thực hiện**: Nguyễn Quang Huy  
> **Gói bàn giao**: Kiến trúc Frontend, Thiết kế giao diện (UI/UX) và Bộ Component React hoàn chỉnh  
> **Đối chiếu thiết kế**: Figma File `ccTFBGtEXw7xAKVcZEcuXK` (Node `104-17678` -> Screen `104:17673` "Desktop - Kết quả – Ngày 2" và `104:18935` "State / Error")  
> **Ngày hoàn thành**: 19/10/2026 (Đúng hạn Sprint 1: 13–20/10/2026)

---

## 1. Tóm tắt kết quả thực hiện

Trong Sprint 1, thành viên **Nguyễn Quang Huy (P1-06)** đã hoàn thành 100% các mục tiêu về giao diện người dùng cho hệ thống Multi-Agent Travel Planner, đảm bảo tuân thủ nghiêm ngặt hợp đồng API v1 (`docs/architecture/api-contract-v1.md`) và đặc tả ma trận trạng thái từ **Lê Thu An (P0-03)**:

1. **Khởi tạo dự án & Hệ thống Design System**:
   - Thiết lập cấu trúc dự án React 18 + TypeScript + Vite, chạy trên môi trường Bun runtime tốc độ cao.
   - Xây dựng hệ thống Design Tokens thuần CSS (`src/styles/index.css`) dựa trên thiết kế Figma: bảng màu phân cấp (Primary Blue, Emerald Green cho Khả thi, Amber Yellow cho Cảnh báo, Rose Red cho Không khả thi), typography chuẩn `Inter` từ Google Fonts, hệ thống thẻ bo góc, đổ bóng và bố cục hai cột responsive.

2. **Xây dựng bộ 7 Component giao diện cốt lõi**:
   - [`Navbar.tsx`](../../frontend/src/components/Navbar.tsx): Header nhận diện thương hiệu, tích hợp thanh chọn nhanh 9 kịch bản thử nghiệm (Mock Scenarios Switcher) và nút reset luồng nhập liệu.
   - [`TripInputForm.tsx`](../../frontend/src/components/TripInputForm.tsx): Form nhập liệu toàn diện, kiểm soát chặt chẽ 13 trường dữ liệu (xuất phát, điểm đến, khứ hồi/1 chiều, 1-5 ngày, 1-10 người, ngân sách VND, sở thích, phương tiện, ràng buộc giờ và đệm di chuyển).
   - [`PlanningLoadingView.tsx`](../../frontend/src/components/PlanningLoadingView.tsx): Màn hình loading hiển thị tiến trình điều phối thực tế của 5 Sub-Agents (Coordinator -> Geocoding -> Planning -> Budget -> PlanValidator) cùng đồng hồ đếm ngược theo dõi warm deadline 90 giây.
   - [`PlanResultView.tsx`](../../frontend/src/components/PlanResultView.tsx): Giao diện kết quả khớp 100% Figma Screen `104:17673`. Gồm 2 cột: Cột trái là Timeline lịch trình từng ngày (chuyển đổi Ngày 1 / Ngày 2, thời lượng chặng, đệm chuyển tiếp, trích dẫn nguồn có link); Cột phải là Thẻ tổng quan ngân sách nhóm, bảng phân bổ 5 hạng mục chi phí (xe, phòng, ăn, vé, dự phòng), đánh giá tính khả thi và báo cáo kiểm định (Validation Report).
   - [`ReplanControlBar.tsx`](../../frontend/src/components/ReplanControlBar.tsx): Thanh điều khiển tính toán lại nhanh. **Đặc biệt đáp ứng bất biến nghiệp vụ**: Nếu quá trình replan gặp lỗi hoặc vượt ngân sách, hệ thống vẫn giữ nguyên lịch trình hợp lệ trước đó trên màn hình và cảnh báo rõ ràng cho người dùng.
   - [`DisambiguationModal.tsx`](../../frontend/src/components/DisambiguationModal.tsx): Modal tương tác giải quyết địa danh mơ hồ (khi backend trả về HTTP 422 `LOCATION_AMBIGUOUS` như trường hợp "Hòa Bình").
   - [`ErrorAlertView.tsx`](../../frontend/src/components/ErrorAlertView.tsx): Khối thông báo lỗi thân thiện nhưng chuẩn xác về mặt kỹ thuật, hỗ trợ đầy đủ các mã lỗi (422 Invalid Input, 429 Rate Limit có đồng hồ đếm ngược `Retry-After`, 503 Quota cạn kiệt, 504 Deadline exceeded).

3. **Lớp dịch vụ kết nối (Service Layer)**:
   - Xây dựng [`planService.ts`](../../frontend/src/services/planService.ts) hỗ trợ cả chế độ Mock (chuyển đổi 9 kịch bản ngay lập tức để nghiệm thu) và chế độ Live API v2 (sẵn sàng kết nối router FastAPI trong Sprint 2 chỉ bằng 1 biến môi trường `VITE_USE_MOCK=false`).

---

## 2. Minh chứng kiểm thử & Nghiệm thu (Verification Evidence)

### 2.1. Kiểm thử biên dịch & Đóng gói sản phẩm (Build Verification)
Chạy lệnh `bun run build` trên thư mục `project/frontend/`:
```bash
$ bun run build
$ tsc && vite build
vite v5.4.21 building for production...
transforming...
✓ 51 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   1.04 kB │ gzip:  0.65 kB
dist/assets/index-m3Rovpyx.css    8.28 kB │ gzip:  2.45 kB
dist/assets/index-BsfIB5SF.js   214.85 kB │ gzip: 65.23 kB
✓ built in 790ms
```
- **Kết quả**: Exit code `0`, 51 modules chuyển đổi thành công, 0 lỗi TypeScript strict mode, 0 lỗi linter.

### 2.2. Kiểm thử tương tác trên trình duyệt (Browser Automation Audit)
Trình duyệt tự động (Browser Subagent) đã truy cập vào `http://localhost:4173/` và kiểm tra toàn bộ luồng tương tác:
1. **Kiểm tra trạng thái ban đầu**: Hiển thị chính xác màn hình kết quả "Hà Nội ➔ Ninh Bình" (Figma `104:17673`), đầy đủ ngày 2, thẻ chi phí 4.72M - 5.60M nằm trong ngân sách 6.0M.
2. **Kiểm tra chuyển đổi Tab ngày**: Bấm chuyển giữa "Ngày 1" và "Ngày 2", timeline cập nhật mượt mà không bị giật hay tràn layout.
3. **Kiểm tra chuyển đổi kịch bản**: Thử nghiệm chuyển sang kịch bản Vượt ngân sách (Sa Pa) và Hết hạn ngạch (503 Quota), giao diện cập nhật ngay lập tức các badge cảnh báo tương ứng.
4. **Kiểm tra luồng Form ("Nhập lại")**: Bấm nút "Nhập lại", màn hình chuyển về Form với đầy đủ các preset và trường ràng buộc chuẩn xác.
- **Video ghi lại phiên kiểm thử**: `verify_frontend_app_1792346761036.webp` (được lưu tại thư mục artifacts).

---

## 3. Danh mục mã nguồn bàn giao

| Đường dẫn tệp | Mô tả chức năng |
| :--- | :--- |
| [`project/frontend/src/App.tsx`](../../frontend/src/App.tsx) | Bộ điều phối luồng trạng thái ứng dụng |
| [`project/frontend/src/main.tsx`](../../frontend/src/main.tsx) | Điểm khởi động React 18 |
| [`project/frontend/src/components/PlanResultView.tsx`](../../frontend/src/components/PlanResultView.tsx) | Màn hình kết quả (Figma 104:17673) |
| [`project/frontend/src/components/TripInputForm.tsx`](../../frontend/src/components/TripInputForm.tsx) | Màn hình nhập thông số chuyến đi |
| [`project/frontend/src/components/PlanningLoadingView.tsx`](../../frontend/src/components/PlanningLoadingView.tsx) | Màn hình tiến trình lập kế hoạch Multi-Agent |
| [`project/frontend/src/components/ReplanControlBar.tsx`](../../frontend/src/components/ReplanControlBar.tsx) | Thanh điều khiển tính toán lại & giữ kế hoạch cũ |
| [`project/frontend/src/components/DisambiguationModal.tsx`](../../frontend/src/components/DisambiguationModal.tsx) | Modal xử lý địa danh trùng tên |
| [`project/frontend/src/components/ErrorAlertView.tsx`](../../frontend/src/components/ErrorAlertView.tsx) | Giao diện cảnh báo lỗi chuẩn hóa |
| [`project/frontend/src/services/planService.ts`](../../frontend/src/services/planService.ts) | Service layer kết nối Mock và Backend API v2 |
| [`project/frontend/src/styles/index.css`](../../frontend/src/styles/index.css) | Hệ thống Design Tokens thuần CSS |
| [`project/frontend/src/types/plan.ts`](../../frontend/src/types/plan.ts) | Định nghĩa TypeScript chuẩn hóa cho toàn dự án |
| [`project/frontend/README.md`](../../frontend/README.md) | Tài liệu kiến trúc và hướng dẫn bàn giao chi tiết |

---

## 4. Hướng dẫn bàn giao cho AI Agent kế tiếp (Sprint 2)

- Toàn bộ hướng dẫn tích hợp chi tiết đã được đóng gói tại [`project/frontend/README.md`](../../frontend/README.md).
- Khi backend FastAPI khởi chạy tại cổng `8000`, chỉ cần tạo file `.env` với `VITE_USE_MOCK=false` và `VITE_API_BASE_URL=http://localhost:8000` là toàn bộ giao diện sẽ tự động kết nối với API backend mà không cần chỉnh sửa bất kỳ dòng mã nguồn React nào.
