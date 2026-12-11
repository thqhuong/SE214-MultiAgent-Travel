# SE214 Travel Planner — Frontend Web App (Sprint 1 & Future Agent Handover)

> **Dự án**: Multi-Agent Du lịch thông minh — Phân hệ Frontend (MVP v1)  
> **Thành viên phụ trách Sprint 1**: Nguyễn Quang Huy (P1-06) & Lê Thu An (P0-03)  
> **Công nghệ**: React 18, TypeScript, Vite, Vanilla CSS Design System, Bun runtime  
> **Nguồn tham khảo thiết kế**: Figma SE214 (Node `104-17678` -> Screen `104:17673` "Desktop - Kết quả – Ngày 2")

---

## 1. Tổng quan kiến trúc & Hướng dẫn cho AI Agent kế tiếp (Sprint 2+)

Chào bạn (AI Agent kế tiếp)! Thư mục này chứa toàn bộ mã nguồn Frontend được xây dựng hoàn chỉnh trong Sprint 1. Codebase được thiết kế có cấu trúc mạch lạc, kiểu dữ liệu TypeScript nghiêm ngặt và phân tách rõ ràng giữa UI, Service Layer và Mock Data để bạn có thể kết nối ngay với Backend FastAPI (`/api/v2`) trong Sprint 2 mà không cần viết lại giao diện.

### 1.1. Cấu trúc thư mục

```
project/frontend/
├── index.html                   # HTML entrypoint (Google Font Inter, SEO meta tags, SVG icon)
├── package.json                 # Cấu hình scripts & dependencies (React, Vite, TypeScript)
├── tsconfig.json                # Cấu hình TypeScript strict mode
├── vite.config.ts               # Cấu hình Vite bundler (port 3000 / proxy API)
├── README.md                    # Tài liệu này (Kiến trúc & Sổ tay bàn giao)
├── src/
│   ├── main.tsx                 # Entrypoint render React root
│   ├── App.tsx                  # Controller điều phối state máy trạng thái (Workflow State Machine)
│   ├── components/              # Các UI Component độc lập, tái sử dụng cao
│   │   ├── Navbar.tsx           # Header thương hiệu & Thanh chọn nhanh 9 kịch bản thử nghiệm
│   │   ├── TripInputForm.tsx    # Form thiết lập chuyến đi (Hà Nội -> Ninh Bình, validation, presets)
│   │   ├── PlanningLoadingView.tsx # Màn hình loading mô phỏng tiến trình 5 Agent + Warm deadline 90s
│   │   ├── PlanResultView.tsx   # Màn hình kết quả (Timeline 2 cột, Budget Breakdown, Citations)
│   │   ├── ReplanControlBar.tsx # Thanh tinh chỉnh nhanh (ngân sách, ngày, đệm di chuyển) & Giữ plan cũ khi lỗi
│   │   ├── DisambiguationModal.tsx # Modal làm rõ địa danh trùng tên (HTTP 422 LOCATION_AMBIGUOUS)
│   │   └── ErrorAlertView.tsx   # Hiển thị mã lỗi chuẩn hóa (422, 429 Retry-After, 503 Quota, 504 Timeout)
│   ├── fixtures/                # 11 file JSON mock chuẩn hóa 100% theo contract v1
│   │   ├── request_round_trip.json
│   │   ├── request_one_way.json
│   │   ├── response_complete_feasible.json   # Khớp 100% Figma Screen 104:17673
│   │   ├── response_partial_unverified.json
│   │   ├── response_infeasible_budget.json
│   │   ├── response_no_data.json
│   │   ├── error_422_invalid_input.json
│   │   ├── error_422_location_ambiguous.json
│   │   ├── error_429_rate_limit.json
│   │   ├── error_503_quota.json
│   │   ├── error_504_timeout.json
│   │   └── index.ts
│   ├── services/
│   │   └── planService.ts       # Adapter Service: chuyển đổi mượt mà giữa Mock và Live API v2
│   ├── styles/
│   │   └── index.css            # Hệ thống Design Tokens thuần CSS (biến màu, spacing, radius, card, badge)
│   └── types/
│       └── plan.ts              # Toàn bộ TypeScript Domain Types ánh xạ 1:1 từ api-contract-v1.md
```

---

## 2. Cách kết nối Backend trong Sprint 2 (Dành cho Agent kế tiếp)

Hiện tại `planService.ts` mặc định chạy ở chế độ `useMock = true` để phục vụ demo độc lập và test kiểm thử UI. Khi backend router FastAPI `/api/v2/plans` đã sẵn sàng, bạn chỉ cần thực hiện 1 trong 2 cách sau:

### Cách 1: Thiết lập biến môi trường `.env`
Tạo file `project/frontend/.env` (hoặc `.env.local`):
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK=false
```

### Cách 2: Gọi trực tiếp method trong code
Trong `src/services/planService.ts`:
```typescript
// Chuyển sang kết nối Backend thật:
planService.setUseMock(false);
```

### Các Endpoint Backend cần cung cấp theo đúng Contract:
1. `POST /api/v2/plans` — Nhận body `PlanRequest`, trả về `PlanResponse` (hoặc `ErrorEnvelope` nếu có lỗi HTTP 422, 429, 503, 504).
2. `GET /api/v2/capabilities` — Trả về danh sách phương tiện hỗ trợ và hạn mức tài nguyên (Resource limits).
3. `GET /api/v2/places/search?q={query}` — Hỗ trợ gợi ý tìm kiếm địa danh và phát hiện mơ hồ.

---

## 3. Hệ thống Design Tokens & Khớp nối Figma

File `src/styles/index.css` quản lý toàn bộ biến màu và layout khớp với Figma:
- **Font chữ**: Google Fonts `Inter` (weights: 400, 500, 600, 700).
- **Màu chủ đạo (Primary)**: `#2563EB` (Blue 600), `#1D4ED8` (Blue 700), `#EFF6FF` (Blue 50).
- **Màu trạng thái (Semantics)**:
  - Khả thi / Đầy đủ (Feasible / Complete): Emerald `#10B981`, `#059669`, `#ECFDF5`.
  - Cảnh báo / Chưa xác minh (Unverified / Ambiguous): Amber `#F59E0B`, `#D97706`, `#FFFBEB`.
  - Không khả thi / Lỗi (Infeasible / Error): Rose `#F43F5E`, `#E11D48`, `#FFF1F2`.
  - Nền & Thẻ (Surfaces): Slate `#F8FAFC` (nền app), `#FFFFFF` (nền card), `#E2E8F0` (viền border).
- **Quy tắc hiển thị**:
  - Khi một khoản chi phí bắt buộc bị thiếu: Hiển thị badge `Chưa có dữ liệu`, tổng chi phí để `null`, không bao giờ hiển thị 0đ gây hiểu nhầm.
  - Khi Replan bị lỗi: Giữ nguyên lịch trình hợp lệ gần nhất trên màn hình và thông báo cảnh báo rõ ràng.

---

## 4. Danh mục Kịch bản thử nghiệm trên Navbar

Agent kế tiếp hoặc giảng viên/người dùng có thể kiểm tra toàn bộ luồng hoạt động ngay trên thanh `Kịch bản thử nghiệm`:
1. `complete_feasible`: Khớp 100% Figma Screen `104:17673`, đầy đủ chặng xe ô tô, phòng khách sạn, bữa ăn, vé Tràng An, tổng 4.72M - 5.60M (trong ngân sách 6M).
2. `partial_unverified`: Điểm Làng gốm thiếu giá vé, tổng ngân sách để `null`.
3. `infeasible_budget`: Chuyến Sa Pa 5.4M - 5.8M vượt ngân sách 3M, kích hoạt vi phạm `BUDGET_EXCEEDED`.
4. `infeasible_time`: Hà Nội ↔ Sa Pa 1 ngày bằng ô tô (345' × 2 = 690'), kích hoạt vi phạm `MAX_DAILY_TRAVEL_EXCEEDED` và `DAY_WINDOW_EXCEEDED` (về sau 18:00).
5. `no_data`: Không tìm thấy POI có căn cứ, giải thích nguyên nhân rõ ràng.
6. `error_422_ambiguous`: Modal làm rõ địa danh (Tân Phú / Hòa Bình) dạng radio, không tự chọn, có nút "Xác nhận chọn" và "Hủy".
7. `error_422_invalid`: Hiển thị viền đỏ và thông báo lỗi tiếng Việt tại ô nhập sai.
8. `error_429_ratelimit`: Đồng hồ đếm ngược (Retry-After) tự động mở khóa nút thử lại khi về 0.
9. `error_503_quota`: Cảnh báo cạn quota daily, không tự bịa dữ liệu giả mạo, không có nút retry ngay.
10. `error_503_unavailable`: Cảnh báo dịch vụ bản đồ tạm thời gián đoạn.
11. `error_503_resource_budget`: Cảnh báo hết trần 2 vòng lặp sửa chữa.
12. `error_504_timeout`: Quá warm deadline 90 giây; khi recalculation bị lỗi thì giữ nguyên kết quả cũ và hiện banner có nút "Thử lại".
13. `error_500_internal`: Báo lỗi máy chủ ngoài dự kiến an toàn, không lộ stack trace.


---

## 5. Hướng dẫn chạy và đóng gói dự án

```bash
# 1. Cài đặt dependencies (sử dụng bun hoặc npm)
bun install

# 2. Khởi chạy dev server (HMR hot reload tại http://localhost:3000)
bun run dev

# 3. Kiểm tra kiểu dữ liệu TypeScript & đóng gói production
bun run build

# 4. Xem trước bản build production
bun run preview
```

## Cloudflare Pages Free (SCRUM-25)

Sau khi Gate G-04 đạt, chọn thư mục gốc `frontend`, lệnh build `npm run build` và thư mục đầu ra `dist`. Đặt `VITE_API_BASE_URL` thành origin HTTPS của backend trước khi build và cho phép origin của Pages trong CORS của backend. Giữ `VITE_DEFAULT_DATA_SOURCE=backend` để nhận chế độ dữ liệu từ API. Cloudflare Pages tự phục vụ `index.html` khi mở lại `/planner` nếu thư mục build không có `404.html` ở cấp gốc. [Quy tắc phục vụ SPA của Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering)

## Preview nội bộ dùng dữ liệu mẫu

Từ thư mục `frontend/`, chạy:

```powershell
npm ci
npm run build:preview
python -m http.server 4313 --bind 127.0.0.1 --directory dist-preview
```

Mở [VietRoute preview](http://127.0.0.1:4313/). Có thể tải gói ZIP của bản RC trên GitHub riêng tư, giải nén rồi trỏ `--directory` vào thư mục chứa `index.html`. Preview dùng dữ liệu mẫu và chứa sẵn font, ảnh và trang `/planner/`. Sau khi giải nén, chỉ cần Python để phục vụ bản build.

[Ghi chú phiên bản và ảnh kiểm tra SCRUM-51](../docs/planning/SCRUM_51_VIETROUTE_PREVIEW.md)

## Kiểm thử Sprint 3 và smoke bản build

Chạy bộ Sprint 2, SCRUM-39 và SCRUM-51 bằng `npm.cmd run test:e2e` trong `frontend/`. Cấu hình Playwright dùng Google Chrome. Khởi động FastAPI fixture ở port 8000, `node scripts/mock-backend.cjs` ở port 8001 và hai Vite dev server ở port 3000/3001 trỏ đến hai backend tương ứng. Dùng `E2E_LIVE_URL` và `E2E_MOCK_URL` để đổi cổng frontend. Có thể xem lệnh chạy fixture và responder trong [bàn giao Sprint 2](../docs/planning/THU_AN_SPRINT_02_DELIVERABLE.md).

Các ca 429/503/504 và RAG dùng phản hồi kiểm thử xác định. Ca chọn địa danh và smoke fixture gửi HTTP thật đến FastAPI. Chúng không tiêu thụ quota provider.

### Smoke production build ở local

Cho phép origin của trang preview ở backend fixture trước khi chạy FastAPI, ví dụ `$env:SE214_ALLOWED_ORIGINS = 'http://127.0.0.1:4173'`. Trong PowerShell, chạy các lệnh sau từ `frontend/`:

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
$env:VITE_DEFAULT_DATA_SOURCE = 'backend'
$env:VITE_USE_MOCK = 'false'
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Mở terminal khác tại `frontend/` để chạy Chrome smoke:

```powershell
$env:E2E_SMOKE_URL = 'http://127.0.0.1:4173'
$env:E2E_SMOKE_API_ORIGIN = 'http://127.0.0.1:8000'
$env:E2E_SMOKE_DATA_MODE = 'fixture'
npm.cmd run test:e2e -- --grep '@smoke'
```

`VITE_API_BASE_URL` nhận origin HTTPS khi build để deploy và HTTP loopback cho local. Bỏ phần đường dẫn và giữ credentials ngoài biến Vite công khai. Với proxy Vite trong môi trường dev, để biến trống.

Khi Gate G-04 mở cho deploy thử, dùng URL frontend và origin HTTPS backend đã được nhóm cấp thay cho các URL local. Nếu dùng `E2E_SMOKE_DATA_MODE=live`, smoke chỉ xác minh CORS, capability và badge trên bản build. Ca lập lịch đầy đủ chạy ở mode fixture.
