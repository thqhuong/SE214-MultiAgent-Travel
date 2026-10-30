# Báo cáo bàn giao Frontend Sprint 2 — Nguyễn Ngọc Thu An (Task Issue #14)

> **Môn:** SE214 — Công nghệ phần mềm chuyên sâu  
> **Học kỳ:** HK5 (2026–2027)  
> **Người thực hiện:** Nguyễn Ngọc Thu An (MSSV: 24520063, Github: [`@HaBinhLam`](https://github.com/HaBinhLam)) — Vai trò: Frontend Lead  
> **Mã nhiệm vụ:** `Issue #14` (*Kết nối giao diện với backend /api/v2, xử lý trạng thái chờ, huỷ và giữ kết quả cũ*)  
> **Hạn chung:** 03/11/2026  
> **Người nhận bàn giao:** Trần Hữu Quốc Hướng ([`@thqhuong`](https://github.com/thqhuong) - Trưởng nhóm), Nguyễn Huy ([`@WuyWuy`](https://github.com/WuyWuy) - Backend API v2), Phạm Viết Quang Huy ([`@phamhuy273`](https://github.com/phamhuy273) - UI Components)  
> **Nhánh thực hiện:** `feat/14-frontend-backend-integration` (sẵn sàng mở Pull Request về `develop`)  
> **Mã nguồn thực thi:** Thư mục [`frontend/`](../../frontend/) (React 18 + TypeScript + Vite)

---

## 1. Mục tiêu & Phạm vi hoàn thành

Theo yêu cầu phân công đồ án Sprint 2:
- **Mục tiêu:** Cho phép người dùng nhập thông tin chuyến đi, gửi đến backend qua `/api/v2/plans`, hiển thị kết quả và cho phép sửa điều kiện để tính lại; xử lý lỗi và mất kết nối mà tuyệt đối không làm mất kết quả đã có.
- **Phạm vi:** Hoàn thành toàn diện tích hợp giao diện với backend local `/api/v2`, bổ sung cấu hình linh hoạt qua biến môi trường, chống race condition, xử lý huỷ yêu cầu, bảo toàn kết quả cũ khi tính lại thất bại, đồng bộ schema lỗi và phân định minh bạch chế độ Backend vs Mock. (Không bao gồm phạm vi Seminar).

---

## 2. Chi tiết các hạng mục đã hoàn thành (Deliverables)

### 2.1. Thiết lập kết nối API v2, Cấu hình linh hoạt & Vite Proxy (Giai đoạn 1)
- **Biến môi trường (`.env` & `.env.example`):**
  - Khai báo `VITE_API_BASE_URL` (hỗ trợ trỏ URL tuyệt đối hoặc để trống để tận dụng proxy).
  - Khai báo `VITE_BACKEND_TARGET=http://localhost:8000` cho proxy backend local.
  - Khai báo `VITE_DEFAULT_DATA_SOURCE=backend` định nghĩa chế độ mặc định.
- **Cấu hình Vite Reverse Proxy (`frontend/vite.config.ts`):**
  - Chuyển tiếp toàn bộ request `/api/*` sang `http://localhost:8000` (hoặc biến `VITE_BACKEND_TARGET`).
  - Giải quyết triệt để vấn đề CORS (Cross-Origin Resource Sharing) trong môi trường phát triển local mà không cần can thiệp phức tạp vào backend.
- **Dịch vụ `planService.ts`:**
  - Bổ sung hàm kiểm tra sức khỏe backend `checkBackendHealth()` gọi `GET /api/v2/capabilities` với timeout an toàn 4 giây.
  - Tích hợp gọi `POST /api/v2/plans` truyền payload JSON chuẩn theo hợp đồng API v2.
  - Xử lý mã lỗi HTTP trung thực: 422 (Unprocessable Entity), 429 (Rate Limit), 503 (Service Unavailable), 504 (Gateway Timeout) và mã 0 (Mất kết nối mạng/Backend offline).
- **Đồng bộ Schema lỗi (`frontend/src/types/plan.ts`):**
  - Cập nhật kiểu dữ liệu `ApiErrorDetail` hỗ trợ đầy đủ `field_errors: FieldErrorItem[]`, `ambiguous_query`, `suggestions` khớp với backend `contracts_v2.py` và `errors.py`.

### 2.2. Bảng điều khiển chế độ dữ liệu & Đèn báo kết nối Backend (Giai đoạn 2)
- **Segmented Mode Switcher trên Navbar (`frontend/src/components/Navbar.tsx`):**
  - Cung cấp nút chuyển đổi trực quan, rõ ràng giữa 2 chế độ:
    - `🟢 Backend API (/api/v2)`: Gọi trực tiếp API backend thật.
    - `🟡 Dữ liệu mẫu`: Dùng bộ mock fixtures nội bộ cho mục đích demo/phát triển khi không có backend.
  - **Nguyên tắc Trung thực (Fail-Honest):** Khi đang ở chế độ `Backend API`, nếu backend bị lỗi hoặc mất mạng, frontend tuyệt đối không tự ý âm thầm chuyển sang mock data để che giấu lỗi. Thông báo lỗi rõ ràng và cung cấp hướng dẫn khắc phục.
- **Đèn tín hiệu trạng thái Backend thời gian thực (Live Handshake Indicator):**
  - Tự động kiểm tra sức khỏe backend (`GET /api/v2/capabilities`) khi tải trang và khi người dùng chuyển sang chế độ Backend.
  - Hiển thị 3 trạng thái kèm màu sắc trực quan:
    - `● Backend: Sẵn sàng` (Xanh lá - kết nối thành công, hiển thị data_mode).
    - `▲ Backend: Chưa kết nối` (Cam hổ phách - backend chưa bật hoặc lỗi cổng, có nút bấm "Kiểm tra lại").
    - `◌ Đang kiểm tra...` (Xám - đang ping kiểm tra).

### 2.3. Chống Race Condition, Xử lý Huỷ và Giữ kết quả cũ (Giai đoạn 3)
- **Chống Race Condition bằng Sequence Counter (`requestSeqRef`):**
  - Quản lý số thứ tự tuần tự `seq = ++requestSeqRef.current` cho mỗi yêu cầu phát đi.
  - Khi một yêu cầu phản hồi về sau (do mạng lag hoặc xử lý chậm), nếu sequence counter không còn khớp với request mới nhất, kết quả cũ sẽ bị hủy bỏ ngay lập tức, ngăn ngừa hoàn toàn lỗi ghi đè dữ liệu sai thời điểm.
- **Xử lý Huỷ yêu cầu đang chờ (`handleCancelLoading`):**
  - Hỗ trợ nút "Hủy yêu cầu" trong màn hình chờ `PlanningLoadingView`.
  - Tăng sequence counter để vô hiệu hóa callback và gọi `AbortController.abort()` ngắt ngay kết nối HTTP.
  - Trả người dùng về màn hình kết quả cũ (nếu đã có kết quả trước đó) hoặc về form nhập ban đầu an toàn, bảo toàn 100% dữ liệu đã điền.
- **Bảo toàn 100% kết quả cũ khi tính lại thất bại (Replan Failure Retention):**
  - Khi người dùng bấm tính lại (Replan qua Drawer hoặc Control Bar nhanh) mà lượt tính mới bị lỗi:
    - Hệ thống **giữ nguyên 100%** lịch trình và chi phí của kết quả cũ trên màn hình.
    - Gắn huy hiệu cảnh báo `⚠ Kết quả lượt tính trước đó` trên khối Dossier Header.
    - Hiển thị thanh Banner nổi `ErrorAlertView` thông báo rõ nguyên nhân kèm nút **"Thử lại"** và **"Đóng"**.
- **Bóc tách danh sách lỗi trường (`field_errors`) từ Backend 422:**
  - Viết hàm chuẩn hóa `extractFieldErrors` tự động trích xuất các lỗi trường từ backend (hỗ trợ cả mảng `field_errors` và trường đơn `field`).
  - Gán vào `serverFieldErrors` để `TripInputForm` tự động viền đỏ và hiển thị thông báo lỗi ngay dưới ô nhập liệu tương ứng.
- **Xử lý gợi ý địa danh mơ hồ (`LOCATION_AMBIGUOUS` - 422):**
  - Tự động kích hoạt `DisambiguationModal` hiển thị danh sách các địa danh gợi ý để người dùng chọn xác nhận hoặc hủy.

---

## 3. Ma trận kiểm thử & Kết quả nghiệm thu (Verification Matrix)

| Mã kiểm thử | Kịch bản kiểm thử | Hành vi kỳ vọng | Kết quả |
| :--- | :--- | :--- | :---: |
| **TC-01** | **Chuyển đổi chế độ Mock / Backend** | Nhấp toggle trên Navbar; giao diện cập nhật ngay lập tức sang gọi API hoặc dùng Fixture; không bị reload trang. | **ĐẠT** |
| **TC-02** | **Đèn báo trạng thái Backend (Handshake)** | Tự động ping `/api/v2/capabilities`. Nếu backend offline: hiển thị `▲ Backend: Chưa kết nối`; nếu online: hiển thị `● Backend: Sẵn sàng`. Bấm nút ping để kiểm tra lại tức thì. | **ĐẠT** |
| **TC-03** | **Tạo lịch trình qua Backend API** | Gửi form Hà Nội ➔ Ninh Bình (2N1Đ, 4 người, 6tr). Màn hình hiển thị loading 3 bước, gọi `POST /api/v2/plans` và render kết quả đầy đủ với 7 hạng mục chi phí. | **ĐẠT** |
| **TC-04** | **Fail-Honest khi Backend lỗi / Offline** | Đang ở chế độ Backend nhưng tắt server backend. Khi gửi form, frontend báo lỗi mất kết nối trung thực kèm hướng dẫn chạy uvicorn hoặc chuyển Mock, không tự động fallback giả lập. | **ĐẠT** |
| **TC-05** | **Bảo toàn kết quả cũ khi Replan lỗi** | Đang xem lịch trình hợp lệ ➔ mở Drawer đổi ngày/ngân sách và tính lại ➔ backend trả lỗi (504 timeout hoặc mất mạng) ➔ kết quả cũ vẫn hiển thị nguyên vẹn 100%, xuất hiện huy hiệu `⚠ Kết quả lượt tính trước đó` và banner thông báo có nút "Thử lại". | **ĐẠT** |
| **TC-06** | **Hủy yêu cầu đang chạy (Cancel Loading)** | Bấm nút "Hủy yêu cầu" trong màn hình chờ ➔ request bị abort ngay lập tức, sequence counter tăng, quay lại kết quả cũ an toàn mà không sinh lỗi console. | **ĐẠT** |
| **TC-07** | **Chống Race Condition (Sequence Counter)** | Kích hoạt liên tiếp 2 yêu cầu tính toán; yêu cầu 1 bị trễ trả về sau yêu cầu 2; frontend nhận diện `seq !== requestSeqRef.current` và loại bỏ yêu cầu 1, bảo toàn đúng kết quả của yêu cầu 2. | **ĐẠT** |
| **TC-08** | **Highlight lỗi trường từ Backend 422** | Backend trả về lỗi `INVALID_INPUT` kèm danh sách `field_errors: [{"field": "days", "message": "Số ngày từ 1-5"}]` ➔ Form giữ nguyên toàn bộ dữ liệu người dùng đã nhập và viền đỏ trường `days`. | **ĐẠT** |

---

## 4. Hướng dẫn chạy thử (Local Run Guide)

### 4.1. Khởi chạy Backend FastAPI (Terminal 1)
```bash
# Di chuyển vào thư mục gốc dự án
cd "SE214-MultiAgent-Travel"

# Khởi chạy server FastAPI cổng 8000
python -m uvicorn app.main:create_app --host 0.0.0.0 --port 8000 --reload
```
*Kiểm tra: Truy cập trình duyệt `http://localhost:8000/api/v2/capabilities` trả về JSON trạng thái.*

### 4.2. Khởi chạy Frontend Vite React (Terminal 2)
```bash
# Di chuyển vào thư mục frontend
cd "SE214-MultiAgent-Travel/frontend"

# Cài đặt thư viện (nếu chưa cài)
npm install

# Khởi chạy máy chủ phát triển
npm run dev
```
*Mở trình duyệt tại `http://localhost:3000` (hoặc cổng Vite thông báo). Đèn báo trên Navbar sẽ hiển thị `● Backend: Sẵn sàng`.*

### 4.3. Kiểm tra bản dựng TypeScript (Production Build)
```bash
cd "SE214-MultiAgent-Travel/frontend"
npm run build
```
*Kết quả: Bản dựng Vite + TypeScript hoàn tất thành công trong ~500ms, 0 lỗi, 0 cảnh báo.*

---

## 5. Danh sách các file mã nguồn chỉnh sửa & thêm mới

| Đường dẫn file | Thao tác | Mô tả tóm tắt |
| :--- | :---: | :--- |
| `frontend/vite.config.ts` | Sửa | Cấu hình proxy `/api` sang backend `http://localhost:8000` chống CORS. |
| `frontend/.env` | Thêm | Cấu hình biến môi trường cục bộ cho kết nối API v2. |
| `frontend/.env.example` | Thêm | Mẫu cấu hình môi trường chuẩn cho các thành viên trong nhóm. |
| `frontend/src/types/plan.ts` | Sửa | Đồng bộ schema lỗi (`field_errors`, `ambiguous_query`, `suggestions`). |
| `frontend/src/services/planService.ts` | Sửa | Tích hợp base URL động, health check 4s timeout, chuẩn hóa gọi `/api/v2`. |
| `frontend/src/components/Navbar.tsx` | Sửa | Thêm nút chuyển chế độ Backend/Mock và đèn báo kết nối thời gian thực. |
| `frontend/src/styles/index.css` | Sửa | Bổ sung styling CSS cho mode switcher và status badge. |
| `frontend/src/components/PlanResultView.tsx` | Sửa | Thêm prop `isRetainedPreviousPlan` và huy hiệu `⚠ Kết quả lượt tính trước đó`. |
| `frontend/src/App.tsx` | Sửa | Tích hợp sequence counter chống race condition, xử lý huỷ request, bảo toàn kết quả cũ, bóc tách `field_errors`. |
| `docs/planning/THU_AN_SPRINT_02_DELIVERABLE.md` | Thêm | Tài liệu báo cáo bàn giao chi tiết Sprint 2 của Thu An. |

---

## 6. Lịch sử commit trên nhánh `feat/14-frontend-backend-integration`

1. `e66462e` — `feat(frontend): thiet lap ket noi api v2, proxy va dong bo schema loi (Issue 14 Giai doan 1)`
2. `6b309fc` — `feat(frontend): them switcher che do backend va mock kem den bao ket noi (Issue 14 Giai doan 2)`
3. `1f6c26b` — `feat(frontend): chong race condition, huy request va giu ket qua cu khi tinh lai loi (Issue 14 Giai doan 3)`

---

## 7. Kế hoạch phối hợp tiếp theo

- **Mở Pull Request:** Mở PR từ nhánh `feat/14-frontend-backend-integration` vào nhánh `develop`.
- **Phối hợp với Hướng (`@thqhuong`):** Rà soát mã nguồn PR và tiến hành merge vào `develop`.
- **Phối hợp với Nguyễn Huy (`@WuyWuy`):** Khi logic LangGraph Multi-Agent được tích hợp hoàn chỉnh phía backend, tiến hành chạy thử end-to-end với dữ liệu POI và ma trận di chuyển thời gian thực.
