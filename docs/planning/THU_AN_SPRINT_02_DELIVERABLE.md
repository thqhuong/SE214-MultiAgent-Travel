# Báo cáo bàn giao Frontend Sprint 2 — Nguyễn Ngọc Thu An (Task Issue #14)

> **Môn:** SE214 — Công nghệ phần mềm chuyên sâu  
> **Học kỳ:** HK5 (2026–2027)  
> **Người thực hiện:** Nguyễn Ngọc Thu An (MSSV: 24520063, Github: [`@HaBinhLam`](https://github.com/HaBinhLam)) — Vai trò: Frontend Lead  
> **Mã nhiệm vụ:** `Issue #14` (*Kết nối giao diện với backend /api/v2, xử lý trạng thái chờ, huỷ và giữ kết quả cũ*)  
> **Hạn chung:** 03/11/2026  
> **Người nhận bàn giao:** Trần Hữu Quốc Hướng ([`@thqhuong`](https://github.com/thqhuong) - Trưởng nhóm), Nguyễn Huy ([`@WuyWuy`](https://github.com/WuyWuy) - Backend API v2), Phạm Viết Quang Huy ([`@phamhuy273`](https://github.com/phamhuy273) - UI Components)  
> **Nhánh thực hiện:** `feat/14-frontend-backend-integration` (8 commit ahead of `develop`; đã push, PR [#16](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/16) đang mở để review)
>
> **Mã nguồn thực thi:** Thư mục [`frontend/`](../../frontend/) (React 18 + TypeScript + Vite)

---

## 1. Mục tiêu & trạng thái hiện tại

Theo yêu cầu phân công đồ án Sprint 2:
- **Mục tiêu:** Cho phép người dùng nhập thông tin chuyến đi, gửi đến backend qua `/api/v2/plans`, hiển thị kết quả và cho phép sửa điều kiện để tính lại; xử lý lỗi và mất kết nối mà tuyệt đối không làm mất kết quả đã có.
- **Phạm vi:** Sprint 2 dùng backend local với dữ liệu fixture; không gồm Seminar, provider live, RAG, deploy hay benchmark lớn.
- **Trạng thái:** Luồng form → request `/api/v2/plans` → nhận response backend và thao tác sửa/replan đã có trong code. Build TypeScript/Vite thành công và API smoke qua Vite proxy đã chạy. Chưa có bằng chứng browser cho toàn bộ ma trận tương tác; không đánh dấu toàn bộ TC bên dưới là đã nghiệm thu.
- **Giới hạn backend:** Fixture API hiện dùng `DraftPlanService`; response có thể `partial`, `no_data`, `infeasible` hoặc `unverified`, kèm warning. Không khẳng định fixture chứng minh lịch trình đầy đủ/khả thi.

---

## 2. Chi tiết các hạng mục đã hoàn thành (Deliverables)

### 2.1. Thiết lập kết nối API v2, Cấu hình linh hoạt & Vite Proxy (Giai đoạn 1)
- **Biến môi trường (`.env` & `.env.example`):**
  - `VITE_API_BASE_URL`: URL API trực tiếp; để trống khi dùng Vite proxy.
  - `VITE_BACKEND_TARGET`: đích proxy backend local, mặc định `http://localhost:8000`.
  - `VITE_DEFAULT_DATA_SOURCE=backend`: chọn backend khi khởi động; `.env.local` không commit.
- **Cấu hình Vite Reverse Proxy (`frontend/vite.config.ts`):**
  - Chuyển tiếp request `/api/*` sang `VITE_BACKEND_TARGET`.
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
    - `🟢 Backend API (/api/v2)`: Gọi API backend; `data_mode` có thể là `fixture`.
    - `🟡 Dữ liệu mẫu`: Dùng bộ mock fixtures nội bộ cho mục đích demo/phát triển khi không có backend.
  - **Nguyên tắc Trung thực (Fail-Honest):** Khi đang ở chế độ `Backend API`, nếu backend bị lỗi hoặc mất mạng, frontend tuyệt đối không tự ý âm thầm chuyển sang mock data để che giấu lỗi. Thông báo lỗi rõ ràng và cung cấp hướng dẫn khắc phục.
- Màn hình chờ backend chỉ báo đang đợi API; không giả lập tiến trình agent. Fixture/mock chỉ được dùng khi người dùng chủ động chọn chế độ mẫu.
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
- Có nút hủy khi đang replan; đổi nguồn dữ liệu hoặc reset form cũng vô hiệu hóa request đang chạy. Client timeout plan sau 95 giây và chuyển lỗi HTTP `Retry-After` vào thông báo retry.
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

## 3. Ma trận tự kiểm và bằng chứng hiện có (cập nhật 31/10/2026)

| Mã kiểm thử | Kịch bản kiểm thử | Hành vi kỳ vọng | Kết quả |
| :--- | :--- | :--- | :---: |
| **TC-01** | Chuyển chế độ Backend/Mock | Toggle và state chuyển chế độ có trong code; chưa kiểm tra thao tác trên browser. | **Chưa browser-check** |
| **TC-02** | Capabilities handshake | `GET /api/v2/capabilities` qua Vite proxy trả HTTP 200 và `data_mode=fixture`; chưa kiểm tra màu/hiển thị badge bằng browser. | **API đạt; UI chưa kiểm** |
| **TC-03** | Tạo kế hoạch từ backend fixture | `POST /api/v2/plans` qua proxy nhận response backend với 7 cost items, `partial/unverified` và warnings `FIXTURE_DATA`, `DRAFT_PLANNER`, `PRICE_DATA_UNAVAILABLE`. Người dùng đã xác nhận mở được màn hình kết quả có mục xuất hồ sơ hành trình; không phải kết quả `complete/feasible`. | **API và render UI đạt** |
| **TC-04** | Fail-honest khi backend lỗi | Không thấy fallback tự động trong code; có thể dùng `[FAIL-503]` trong interaction server để tạo lỗi có kiểm soát. Chưa chạy thao tác browser. | **Code review; chưa chạy UI** |
| **TC-05** | Giữ kết quả cũ khi replan lỗi | Đã xác nhận helper trả 503 lần đầu và 200 khi gửi lại cùng request. Chưa kiểm tra giữ kết quả/retry qua browser. | **API probe đạt; UI chưa kiểm** |
| **TC-06** | Hủy request đang chạy | Đã xác nhận `[SLOW]` trả sau 4 giây. Người dùng đã bấm hủy trên UI và xác nhận giao diện quay về màn hình nhập thông tin khi chưa có kết quả trước đó. | **API và thao tác hủy đạt** |
| **TC-07** | Chặn response cũ ghi đè | Mock mode có `race_slow` (4 giây, cố ý bỏ qua abort) và `race_fast` (100 ms); chưa chạy thao tác browser. | **Probe sẵn sàng; chưa chạy UI** |
| **TC-08** | Backend 422 và lỗi trường | Đã xác nhận API trả HTTP 422 `INVALID_INPUT` với `field_errors` cho `days`/`budget_vnd`; helper cũng có marker `[FAIL-422]`. Chưa kiểm tra viền lỗi trên browser. | **API probe đạt; UI chưa kiểm** |

Các ví dụ POST bổ sung qua proxy: `frontend/src/fixtures/request_one_way.json` trả `no_data/unverified`; `request_round_trip.json` trả `partial/infeasible`. Đây là hành vi của fixture backend hiện tại, không phải lỗi client đã được che bằng mock.

`node --check` cho responder thành công; đã xác nhận `[FAIL-ONCE]` trả 503 rồi 200, `[FAIL-422]` trả field errors, `[SLOW]` chờ 4 giây, và GET/POST qua Vite proxy ở cổng 3001. Người dùng đã chạy UI, xác nhận màn hình kết quả và thao tác hủy request đầu tiên quay lại form. Các luồng giữ kết quả cũ khi replan lỗi, retry từ banner, 422 hiển thị lỗi trường và response về sai thứ tự vẫn chưa được xác nhận bằng thao tác browser. Ảnh/video không bắt buộc và hiện không có trong repo.

---

## 4. Hướng dẫn chạy thử (Local Run Guide)

### 4.1. Khởi chạy Backend fixture (PowerShell, Terminal 1)
Từ thư mục repo; cài Python 3.11 và dependency một lần nếu máy chưa có `.venv`:
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e '.[dev]'

$env:SE214_ENV = 'development'
$env:SE214_DATA_MODE = 'fixture'
$env:SE214_ALLOWED_ORIGINS = 'http://localhost:3000'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Nếu `py -3.11` không tìm thấy Python trên máy Windows, dùng đường dẫn đầy đủ tới Python 3.11 để tạo venv. Không dùng `app.main:create_app`: entrypoint chạy là `app.main:app`.

Kiểm tra `http://127.0.0.1:8000/healthz` và `http://127.0.0.1:8000/api/v2/capabilities`; capabilities phải ghi `data_mode=fixture`.

### 4.2. Khởi chạy Frontend Backend mode (PowerShell, Terminal 2)
Từ thư mục repo:
```powershell
cd frontend
npm install
$env:VITE_DEFAULT_DATA_SOURCE = 'backend'
$env:VITE_API_BASE_URL = ''
$env:VITE_BACKEND_TARGET = 'http://127.0.0.1:8000'
npm run dev -- --host 127.0.0.1
```
Mở `http://127.0.0.1:3000`. Để cấu hình lâu dài, đặt cùng ba biến trong `.env.local` (không commit file này). Khi API URL trực tiếp khác origin, cấu hình CORS backend tương ứng; dev proxy ở trên tránh yêu cầu đó.

Smoke request khi frontend đang chạy:
```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/v2/capabilities
Invoke-RestMethod http://127.0.0.1:3000/api/v2/plans -Method Post `
  -ContentType 'application/json; charset=utf-8' `
  -InFile ..\backend\examples\v2\plan_request.json
```

### 4.3. Kiểm thử tương tác có độ trễ/lỗi (tùy chọn)
Đây là responder local để kiểm tra UI, không phải backend production. Mở Terminal 3:
```powershell
cd frontend
node scripts/mock-backend.cjs
```
Script chỉ bind `127.0.0.1:8001`. Dừng Vite rồi khởi động lại với proxy tới responder này:
```powershell
$env:VITE_DEFAULT_DATA_SOURCE = 'backend'
$env:VITE_API_BASE_URL = ''
$env:VITE_BACKEND_TARGET = 'http://127.0.0.1:8001'
npm run dev -- --host 127.0.0.1
```
Trong form, đặt prefix ở đầu **điểm đến** để chọn tình huống:

| Prefix | Hành vi |
| --- | --- |
| `[SLOW]` | Trả kế hoạch sau 4 giây; bấm **Hủy yêu cầu** trước khi hết giờ. |
| `[FAST]` | Trả kế hoạch sau 100 ms. |
| `[FAIL-ONCE]` | Lần đầu trả 503, lần gửi lại cùng request trả 200; dùng để kiểm giữ kết quả cũ và retry. |
| `[FAIL-422]` | Trả lỗi 422 có `field_errors`. |
| `[FAIL-503]` | Luôn trả lỗi 503. |

Để kiểm response đến sai thứ tự trong UI, chọn chế độ **Dữ liệu mẫu**, có một kết quả hiện trên trang, chọn `race_slow`, rồi lập tức chọn `race_fast`. Kết quả mới phải hiện “Kết quả mới (race_fast)” và không bị thay sau 4 giây bởi response cũ. Các tình huống trên chưa được chạy browser; cần ghi lại kết quả quan sát và ảnh/video sau khi tự kiểm.

### 4.4. Kiểm tra bản dựng TypeScript (Production Build)
```powershell
cd frontend
npm run build
```
Build đã chạy ngày 31/10/2026: `npm run build` thành công (`tsc` và Vite, 58 modules). Build không thay cho kiểm tra tương tác UI.

---

## 5. Danh sách các file mã nguồn chỉnh sửa & thêm mới

| Đường dẫn file | Thao tác | Mô tả tóm tắt |
| :--- | :---: | :--- |
| `frontend/vite.config.ts` | Sửa | Cấu hình proxy `/api` sang backend `http://localhost:8000` chống CORS. |
| `frontend/.env.example` | Đã có | Mẫu cấu hình API/proxy; `.env`/`.env.local` là file cục bộ và không bàn giao. |
| `frontend/src/types/plan.ts` | Sửa | Đồng bộ schema lỗi (`field_errors`, `ambiguous_query`, `suggestions`). |
| `frontend/src/services/planService.ts` | Sửa | Base URL, health check, POST `/api/v2`, timeout 95s, Retry-After và hai race probes. |
| `frontend/src/components/Navbar.tsx` | Sửa | Toggle Backend/Mock, badge backend và lựa chọn race probes. |
| `frontend/src/styles/index.css` | Sửa | Bổ sung styling CSS cho mode switcher và status badge. |
| `frontend/src/components/PlanResultView.tsx` | Sửa | Thêm prop `isRetainedPreviousPlan` và huy hiệu `⚠ Kết quả lượt tính trước đó`. |
| `frontend/src/App.tsx` | Sửa local | Backend không mở sẵn kết quả mock; abort/reset/source switch và retry replan dùng request vừa lỗi. |
| `frontend/src/components/PlanningLoadingView.tsx` | Sửa local | Backend loading không hiển thị tiến trình agent mô phỏng. |
| `frontend/src/components/ReplanControlBar.tsx` | Sửa local | Bổ sung nút hủy khi đang tính lại. |
| `frontend/scripts/mock-backend.cjs` | Sửa local | Responder loopback cổng 8001 với prefix delay/lỗi cho kiểm thử browser. |
| `docs/planning/THU_AN_SPRINT_02_DELIVERABLE.md` | Cập nhật | Sửa ma trận, run guide và giới hạn theo bằng chứng kiểm tra thực tế. |

---

## 6. Lịch sử commit trên nhánh `feat/14-frontend-backend-integration`

1. `e66462e` — `feat(frontend): thiet lap ket noi api v2, proxy va dong bo schema loi (Issue 14 Giai doan 1)`
2. `6b309fc` — `feat(frontend): them switcher che do backend va mock kem den bao ket noi (Issue 14 Giai doan 2)`
3. `1f6c26b` — `feat(frontend): chong race condition, huy request va giu ket qua cu khi tinh lai loi (Issue 14 Giai doan 3)`
4. `cac3b6d` — `docs(planning): them bao cao ban giao sprint 2 cua thu an task 14`
5. `61a9a23` — `chore(frontend): them script mock backend api v2 phuc vu chay thu local`
6. `f3d5bef` — `feat(frontend): complete backend interaction flows`
7. `83cb249` — `docs: record browser checks confirmed by user`
8. Commit đồng bộ trạng thái báo cáo hiện tại — `docs: sync handoff report with branch status`

Tại thời điểm cập nhật, nhánh có 8 commit trên `develop`; đã push lên `origin` và đang được review tại [PR #16](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/16). Working tree sạch.

---

## 7. Kế hoạch phối hợp tiếp theo

- Các TC-03 (hiển thị kết quả) và TC-06 (hủy lượt đầu quay lại form) đã được người dùng xác nhận trên UI. Tự kiểm tiếp TC-01/02/04/05/07/08, nhất là giữ kết quả cũ khi replan lỗi, retry từ banner, và hai response đảo thứ tự.
- PR #16 đã mở vào `develop`; nhờ Hướng review trước khi merge. Không tự merge.
- Phối hợp Huy/Hướng khi có thay đổi contract. Fixture draft hiện tại chưa tạo itinerary `complete/feasible`; đây là giới hạn backend cần ghi khi demo, không tự thay bằng response mock.
