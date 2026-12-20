# VietRoute

[![CI](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

Hệ thống Multi-Agent hỗ trợ tư vấn và lập lịch trình du lịch tại Việt Nam — Đồ án môn **SE214 — Công nghệ phần mềm chuyên sâu** (ĐH Công nghệ Thông tin — ĐHQG-HCM, GVHD: ThS. Trần Anh Dũng).

> **Ứng dụng trực tuyến (Web Deploy):** [https://se214-vietroute.pages.dev/](https://se214-vietroute.pages.dev/)
>
> **Backend API (Live):** [https://se214-travel-api.onrender.com/docs](https://se214-travel-api.onrender.com/docs) · Kiểm tra trạng thái dịch vụ: [`/api/v2/capabilities`](https://se214-travel-api.onrender.com/api/v2/capabilities)
>
> *Lưu ý: Backend chạy trên gói Render Free; lần truy cập đầu tiên sau thời gian nghỉ có thể mất khoảng 20–30 giây để khởi động lại dịch vụ.*

## Giao diện ứng dụng

| Trang chủ và lịch trình mẫu | Thiết lập điều kiện chuyến đi |
| --- | --- |
| ![Trang chủ VietRoute](docs/planning/figma-52/after-home-1440.jpg) | ![Form thiết lập điều kiện chuyến đi](docs/planning/figma-52/after-planner-1440.jpg) |

| Lịch trình theo ngày và bản đồ 2D | Bản kê chi phí và trích dẫn nguồn |
| --- | --- |
| ![Lịch trình theo ngày và bản đồ 2D](docs/planning/figma-52/result-route-1440.png) | ![Bản kê chi phí toàn nhóm và nguồn đối chiếu](docs/planning/figma-52/live-costs-1440.jpg) |

## Ưu điểm của ứng dụng

- **Lập lịch linh hoạt toàn Việt Nam:** hỗ trợ chuyến đi 1–5 ngày cho nhóm 1–10 người, một chiều hoặc khứ hồi, tách riêng phương tiện liên tỉnh và nội vùng; cho phép chỉnh giờ xuất phát, nhịp độ, sở thích và lập lại lịch ngay trên kết quả hiện có mà không mất dữ liệu đã nhập.
- **Kiến trúc Multi-Agent kiểm chứng độc lập với LLM:** đồ thị LangGraph phối hợp 4 vai trò (`Coordinator`, `POI`, `Planning`, `Budget`) cùng `PlanValidator` tất định để khóa ID địa điểm, giữ thời lượng tham quan dương, kiểm tra tính liên tục của tuyến đường và giới hạn tối đa 2 vòng tự sửa (tự động dùng `best-safe fallback` khi mô hình lỗi).
- **Dự toán ngân sách minh bạch, không bịa số liệu:** toàn bộ phép tính tài chính tách khỏi LLM sang `BudgetCalculator` tất định; phân tách rõ `status` (độ đầy đủ dữ liệu) và `feasibility` (khả năng đáp ứng ngân sách), giữ nguyên trạng thái thiếu giá thay vì tự quy về `0 đ`.
- **RAG cục bộ SQLite FTS5/BM25 kèm trích dẫn nguồn:** hỗ trợ tìm kiếm tiếng Việt chuẩn hóa không dấu, chạy read-only không cần Vector DB trả phí, tự chặn prompt injection và không bịa trích dẫn khi thiếu nguồn (`100% Recall@3` trên bộ ca đối chiếu).
- **Theo dõi tiến trình trực tiếp và bản đồ 2D tương tác:** cập nhật từng bước phối hợp tác tử qua SSE (hỗ trợ nối lại luồng hoặc chuyển sang REST khi gián đoạn), hiển thị lộ trình theo ngày trên bản đồ Leaflet kèm khung giờ dự kiến và nguồn đối chiếu.
- **Vận hành 0 đồng, kiểm thử chặt chẽ:** triển khai hoàn toàn trên các gói miễn phí kèm giới hạn tài nguyên theo request (`<= 32` HTTP calls, `<= 5` lượt gọi model, `<= 16.000` tokens, `90s` warm, `<= 2` phiên đồng thời); đã kiểm chứng bằng 375 test backend (`pytest`), 80 ca Playwright E2E và benchmark 120 lượt Gemini thực tế (`0` vi phạm ràng buộc cứng).

## Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Leaflet (bản đồ 2D), Lucide Icons |
| Backend | Python 3.11+, FastAPI, Pydantic v2, Uvicorn, HTTPX |
| Multi-Agent và AI | LangGraph (`Coordinator`, `POI`, `Planning`, `Budget`), Google Gemini API (Free Tier) |
| Bản đồ và Dữ liệu | HeiGIT / OpenRouteService (Geocoding, POI, Directions/Matrix), SQLite FTS5/BM25 (RAG cục bộ) |
| Kiểm thử và CI | Pytest, Ruff, Playwright E2E, Axe-core (a11y), GitHub Actions |
| Triển khai (0 đồng) | Cloudflare Pages (Frontend), Render Free và Docker (Backend) |

## Thành viên tham gia

| MSSV | Họ và tên | GitHub | Phần việc chính |
| --- | --- | --- | --- |
| `24520644` | Trần Hữu Quốc Hướng | [`@thqhuong`](https://github.com/thqhuong) | Trưởng nhóm · Backend (Kiến trúc, Coordinator/LangGraph, PlanValidator, tích hợp và phát hành) |
| `24520680` | Nguyễn Lê Đức Huy | [`@dhuyy-06`](https://github.com/dhuyy-06) | Backend (Planning Agent, xếp lịch theo ngày, TimelineValidator, Benchmark CLI) |
| `24520674` | Nguyễn Huy | [`@WuyWuy`](https://github.com/WuyWuy) | Backend (API `/api/v2`, adapter ORS/Gemini, hạ tầng Docker/Render và kiểm chứng live) |
| `24520629` | Trần Lê Khánh Hưng | [`@by-hung`](https://github.com/by-hung) | Backend (BudgetCalculator, RAG SQLite FTS5/BM25, phân tích thực nghiệm và kiểm định V-06) |
| `24520692` | Phạm Viết Quang Huy | [`@phamhuy273`](https://github.com/phamhuy273) | Frontend (Thiết kế Figma, giao diện React, bản đồ, bảng chi phí và deploy Pages) |
| `24520063` | Nguyễn Ngọc Thu An | [`@HaBinhLam`](https://github.com/HaBinhLam) | Frontend (Luồng nhập/xem/sửa, validation, API client v2 và kiểm thử Playwright E2E) |

## Chạy dự án cục bộ

Chạy nhanh ở chế độ `fixture` (không cần API key ngoài) bằng PowerShell từ thư mục gốc repository:

**Backend (cổng `8000`):**

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\python.exe -m pytest -q
$env:SE214_ENV = "development"
$env:SE214_DATA_MODE = "fixture"
$env:SE214_ALLOWED_ORIGINS = "http://localhost:3000"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**Frontend (cổng `3000`, tự proxy `/api` sang cổng `8000`):**

```powershell
cd frontend
npm ci
npm run build
npm run dev
```

Xem chi tiết cấu hình khóa Gemini/ORS chế độ live và chạy Docker tại [`backend/README.md`](backend/README.md), hướng dẫn Playwright E2E và build Cloudflare Pages tại [`frontend/README.md`](frontend/README.md).

## Tài liệu

- [Phạm vi sản phẩm MVP v1](docs/scope/mvp-v1.md)
- [Kiến trúc hệ thống Multi-Agent v1](docs/architecture/system-design-v1.md)
- [Hợp đồng API v1 (`/api/v2`)](docs/architecture/api-contract-v1.md)
- [Ngữ nghĩa miền chuyến đi v1](docs/srs/trip-domain-v1.md)
- [Kết quả Benchmark 120 lượt Gemini Live](docs/evaluation/sprint4-benchmark-results.md)
- [Đánh giá RAG, Budget Coverage và V-06](docs/evaluation/scrum-42-v06-rag-budget-live-report.md)
