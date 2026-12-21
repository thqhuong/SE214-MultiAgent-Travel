<h1 align="center">VietRoute</h1>

<p align="center">
  <strong>Hệ thống Multi-Agent lập lịch trình du lịch Việt Nam</strong><br>
  Đồ án Công nghệ phần mềm chuyên sâu · SE214.R11<br>
  Khoa Công nghệ Phần mềm · Trường Đại học Công nghệ Thông tin, ĐHQG-HCM<br>
  Giảng viên hướng dẫn · ThS. Trần Anh Dũng
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-133D53?style=for-the-badge&logo=react&logoColor=white" alt="React" height="26">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" height="26">
  <img src="https://img.shields.io/badge/FastAPI-007D70?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" height="26">
  <img src="https://img.shields.io/badge/LangGraph-174B42?style=for-the-badge&logo=langgraph&logoColor=white" alt="LangGraph" height="26">
  <img src="https://img.shields.io/badge/Gemini-4857AD?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini" height="26">
  <img src="https://img.shields.io/badge/SQLite-225878?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" height="26">
  <img src="https://img.shields.io/badge/Docker-1665A5?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" height="26">
</p>

<p align="center">
  <a href="https://se214-vietroute.pages.dev/"><strong>Trải nghiệm VietRoute</strong></a> &nbsp;·&nbsp;
  <a href="https://se214-travel-api.onrender.com/docs">Tài liệu API</a> &nbsp;·&nbsp;
  <a href="#setup">Chạy trên máy</a> &nbsp;·&nbsp;
  <a href="#testing">Kết quả kiểm thử</a>
</p>

<p align="center">
  <a href="https://se214-vietroute.pages.dev/"><img src="docs/screenshots/01-landing.png" alt="Trang chủ VietRoute và lịch trình mẫu" width="100%"></a>
</p>

<details open>
  <summary><strong>Mục lục</strong></summary>
  <ol>
    <li><a href="#team">Thành viên nhóm</a></li>
    <li><a href="#overview">Giới thiệu dự án</a></li>
    <li><a href="#architecture">Kiến trúc hệ thống</a></li>
    <li><a href="#features">Tính năng chính</a></li>
    <li><a href="#tech-stack">Công nghệ sử dụng</a></li>
    <li><a href="#structure">Cấu trúc thư mục</a></li>
    <li><a href="#configuration">Bảo mật và cấu hình</a></li>
    <li><a href="#setup">Hướng dẫn cài đặt</a></li>
    <li><a href="#testing">Kiểm thử và đánh giá</a></li>
    <li><a href="#documentation">Tài liệu liên quan</a></li>
  </ol>
</details>

---

<a name="team"></a>

## 1. Thành viên nhóm

| MSSV | Họ và tên | GitHub | Phần việc chính |
| --- | --- | --- | --- |
| `24520644` | Trần Hữu Quốc Hướng | [`@thqhuong`](https://github.com/thqhuong) | Trưởng nhóm · Backend (Kiến trúc, Coordinator/LangGraph, PlanValidator, tích hợp và phát hành) |
| `24520680` | Nguyễn Lê Đức Huy | [`@dhuyy-06`](https://github.com/dhuyy-06) | Backend (Planning Agent, xếp lịch theo ngày, TimelineValidator, Benchmark CLI) |
| `24520674` | Nguyễn Huy | [`@WuyWuy`](https://github.com/WuyWuy) | Backend (API `/api/v2`, adapter ORS/Gemini, hạ tầng Docker/Render và kiểm chứng live) |
| `24520629` | Trần Lê Khánh Hưng | [`@by-hung`](https://github.com/by-hung) | Backend (BudgetCalculator, RAG SQLite FTS5/BM25, phân tích thực nghiệm và kiểm định V-06) |
| `24520692` | Phạm Viết Quang Huy | [`@phamhuy273`](https://github.com/phamhuy273) | Frontend (Thiết kế Figma, giao diện React, bản đồ, bảng chi phí và deploy Pages) |
| `24520063` | Nguyễn Ngọc Thu An | [`@HaBinhLam`](https://github.com/HaBinhLam) | Frontend (Luồng nhập/xem/sửa, validation, API client v2 và kiểm thử Playwright E2E) |

---

<a name="overview"></a>

## 2. Giới thiệu dự án

**VietRoute** giúp nhóm từ **1–10 người** lên kế hoạch du lịch Việt Nam trong **1–5 ngày**. Người dùng chọn nơi đi, điểm đến, ngân sách cả nhóm và nhịp độ chuyến đi. Ứng dụng xếp các điểm tham quan theo ngày, tính thời gian di chuyển và dự toán chi phí.

Ví dụ, khi lên lịch đi Ninh Bình từ Hà Nội, bạn có thể chọn ô tô cho chặng liên tỉnh và xe máy để đi giữa các điểm tham quan. Nếu ngày về quá gấp, bạn có thể đổi giờ xuất phát hoặc giảm nhịp độ rồi tính lại lịch mà vẫn giữ các lựa chọn khác.

> **Khi mở bản demo**, máy chủ Render Free có thể cần vài chục giây để khởi động sau thời gian nghỉ. Bạn có thể [kiểm tra trạng thái dịch vụ](https://se214-travel-api.onrender.com/api/v2/capabilities) trước khi lập lịch.

---

<a name="architecture"></a>

## 3. Kiến trúc hệ thống

```mermaid
flowchart TD
    UI["Giao diện React"] --> API["FastAPI · /api/v2"]
    API --> C["Coordinator · LangGraph"]
    C --> P["POI · Tìm địa điểm và tuyến đường"]
    P --> L["Planning · Xếp lịch theo ngày"]
    L --> B["Budget · Tính chi phí cả nhóm"]
    B --> V["PlanValidator · Kiểm tra lịch và ngân sách"]
    V -->|Cần điều chỉnh, tối đa 2 vòng| L
    V -->|Kết quả và cảnh báo| R["Lịch trình · Bản đồ · Bảng chi phí"]
```

Gemini đề xuất lịch từ danh sách địa điểm đã có. `PlanValidator` kiểm tra độc lập mã địa điểm, thời gian, chặng đi về và các ràng buộc. `BudgetCalculator` tính tiền theo đơn giá và số lượng. Nhờ vậy, nhóm có thể thay mô hình hoặc chạy bằng dữ liệu mẫu mà vẫn dùng cùng quy tắc kiểm tra.

---

<a name="features"></a>

## 4. Tính năng chính

### Thiết lập chuyến đi

Chọn chuyến một chiều hoặc khứ hồi, giờ xuất phát, phương tiện, sở thích và thời gian nghỉ. Khi có nhiều địa danh trùng tên, người dùng chọn lại địa điểm trước khi lập lịch.

<img src="docs/screenshots/02-planner.png" alt="Biểu mẫu thiết lập điều kiện chuyến đi" width="100%">

### Xem hành trình trên bản đồ

Theo dõi tiến trình lập kế hoạch qua SSE. Khi có kết quả, chọn ngày hoặc một chặng trên dòng thời gian để xem vị trí tương ứng trên bản đồ 2D và đồng hồ hành trình.

<img src="docs/screenshots/03-itinerary-map.png" alt="Lịch trình theo ngày đồng bộ với bản đồ 2D và đồng hồ hành trình" width="100%">

### Đối chiếu thời gian và chi phí

Xem chi tiết từng chặng, giá dự kiến và tổng chi phí cả nhóm. Khoản chưa có giá được ghi riêng để phân biệt với điểm miễn phí. Người dùng có thể sửa điều kiện, tính lại lịch và xuất kết quả dạng JSON.

<img src="docs/screenshots/04-budget-details.png" alt="Chi tiết chặng đi và bảng kê chi phí toàn nhóm" width="100%">

---

<a name="tech-stack"></a>

## 5. Công nghệ sử dụng

| Thành phần | Công nghệ | Vai trò |
| --- | --- | --- |
| Giao diện | React 18, TypeScript, Vite, Leaflet | Nhập điều kiện, hiển thị lịch và bản đồ |
| API | Python 3.11+, FastAPI, Pydantic v2, HTTPX | Kiểm tra dữ liệu, trả kết quả và phát sự kiện SSE |
| Điều phối | LangGraph, Google Gemini | Phối hợp bốn tác tử và đề xuất lịch |
| Dữ liệu | openrouteservice, SQLite FTS5/BM25 | Tìm địa điểm, tính tuyến đường và truy xuất tài liệu có nguồn |
| Kiểm thử | Ruff, pytest, Playwright, GitHub Actions | Kiểm tra mã nguồn, nghiệp vụ và luồng người dùng |
| Triển khai | Cloudflare Pages, Docker, Render Free | Phục vụ giao diện và API trên các gói miễn phí |

---

<a name="structure"></a>

## 6. Cấu trúc thư mục

```text
SE214-MultiAgent-Travel/
├── backend/
│   ├── app/
│   │   ├── agents/       Điều phối và lập lịch
│   │   ├── api/          Các điểm cuối HTTP và SSE
│   │   ├── core/         Quy tắc thời gian, chi phí và kiểm định
│   │   ├── adapters/     Kết nối ORS và Gemini
│   │   └── eval/         Benchmark và phân tích kết quả
│   └── tests/            Kiểm thử backend
├── frontend/
│   ├── src/              Giao diện, bản đồ và kết nối API
│   └── e2e/              Kịch bản Playwright
├── docs/                 Thiết kế, đánh giá, báo cáo và ảnh chụp
└── render.yaml           Cấu hình triển khai backend
```

---

<a name="configuration"></a>

## 7. Bảo mật và cấu hình

- **Chế độ mẫu** (`fixture`) dùng dữ liệu có sẵn, chạy được khi chưa có khóa dịch vụ.
- **Chế độ trực tuyến** (`live`) dùng `SE214_GEMINI_API_KEY` và `SE214_ORS_API_KEY` ở backend. Kiểm tra gói miễn phí và hạn mức trước khi chạy. Nhập khóa trực tiếp trên Render, giữ khóa ngoài Git, Jira và các biến `VITE_*`.
- **Kết nối hai dịch vụ** bằng cách đặt `VITE_API_BASE_URL` trên Pages thành URL gốc của API và `SE214_ALLOWED_ORIGINS` trên Render thành origin của giao diện.

Mỗi yêu cầu có giới hạn 32 lượt HTTP ra ngoài, 5 lượt gọi mô hình và 16.000 token. Khi máy chủ đã khởi động, thời hạn xử lý là 90 giây. Mỗi phiên bản máy chủ xử lý tối đa hai yêu cầu lập lịch đồng thời.

---

<a name="setup"></a>

## 8. Hướng dẫn cài đặt

Chuẩn bị Git, Python 3.11 và Node.js 20. Tải mã nguồn rồi mở hai cửa sổ PowerShell tại thư mục gốc của dự án.

```powershell
git clone https://github.com/thqhuong/SE214-MultiAgent-Travel.git
Set-Location SE214-MultiAgent-Travel
```

### Bước 1 · Chạy backend bằng dữ liệu mẫu

```powershell
Set-Location backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
$env:SE214_ENV = "development"
$env:SE214_DATA_MODE = "fixture"
$env:SE214_ALLOWED_ORIGINS = "http://localhost:3000"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### Bước 2 · Chạy giao diện

```powershell
Set-Location frontend
npm ci
npm run dev -- --mode fixture
```

Mở [VietRoute trên máy](http://localhost:3000). Vite chuyển các yêu cầu `/api` đến cổng `8000`. Kiểm tra [cấu hình API](http://localhost:8000/api/v2/capabilities) nếu giao diện chưa kết nối được.

---

<a name="testing"></a>

## 9. Kiểm thử và đánh giá

[![CI](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/License-MIT-087F68.svg)](./LICENSE)

| Phạm vi | Kết quả | Bằng chứng |
| --- | --- | --- |
| Backend và frontend | 382 bài kiểm thử backend đạt, Ruff và bản dựng frontend đều đạt | [CI trên main tại 7ef14b5](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/runs/50750408358) |
| Giao diện | 27/27 ca Playwright trong bộ kiểm thử hồi quy bản sửa cuối đạt với dữ liệu mẫu | [Kết quả kiểm thử PR #66](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/66) |
| Benchmark | 120/120 lượt khớp kỳ vọng trên 12 ca, gồm 90 lịch qua kiểm định và 30 phản hồi lỗi dự kiến | [Kết quả theo bốn cấu hình](docs/evaluation/sprint4-benchmark-results.md) |
| Truy xuất tài liệu | Recall@3 đạt 100% trên bốn ca có tài liệu đối chiếu | [Kết quả RAG và kiểm tra chi phí](docs/evaluation/scrum-42-v06-rag-budget-live-report.md) |

Các ca benchmark dùng dữ liệu địa lý cố định. Nhóm đo thời gian khởi động và phản hồi của dịch vụ trực tuyến riêng.

<details>
  <summary><strong>Chạy lại kiểm thử từ thư mục gốc sau khi cài đặt</strong></summary>

```powershell
Push-Location backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\python.exe -m pytest -q
Pop-Location
Push-Location frontend
npm run build
Pop-Location
```

Để chạy Playwright, khởi động các dịch vụ mẫu theo [hướng dẫn frontend](frontend/README.md), rồi chạy `npm run test:e2e` trong thư mục `frontend`.

</details>

---

<a name="documentation"></a>

## 10. Tài liệu liên quan

- [Phạm vi sản phẩm MVP v1](docs/scope/mvp-v1.md)
- [Kiến trúc hệ thống Multi-Agent v1](docs/architecture/system-design-v1.md)
- [Hợp đồng API v1 (`/api/v2`)](docs/architecture/api-contract-v1.md)
- [Ngữ nghĩa miền chuyến đi v1](docs/srs/trip-domain-v1.md)
- [Kết quả Benchmark 120 lượt Gemini Live](docs/evaluation/sprint4-benchmark-results.md)
- [Đánh giá RAG, Budget Coverage và V-06](docs/evaluation/scrum-42-v06-rag-budget-live-report.md)
- [Cấu hình backend và Docker](backend/README.md)
- [Giao diện, Playwright và Cloudflare Pages](frontend/README.md)
