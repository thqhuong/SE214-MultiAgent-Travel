# SE214 — Multi-Agent System for Smart Travel Planning

> Đồ án môn **Công nghệ phần mềm chuyên sâu (SE214)**  
> Trường Đại học Công nghệ Thông tin — ĐHQG-HCM | HK5 2026  
> **Deadline vấn đáp**: ~15/12/2026

---

## 🎯 Mô tả đề tài

Xây dựng hệ thống **Multi-Agent hỗ trợ tư vấn và lập kế hoạch du lịch thông minh** sử dụng **LangGraph + Python FastAPI** (backend) và **React** (frontend).

Hệ thống gồm 4 Agent chuyên biệt phối hợp:

| Agent | Mô tả |
| :--- | :--- |
| **Coordinator Agent** | Tiếp nhận yêu cầu người dùng, phân tích và điều phối các Agent con |
| **Itinerary Planning Agent** | Lên lịch trình chi tiết theo ngày, tối ưu lộ trình |
| **Budget & Booking Agent** | Dự toán ngân sách, gợi ý khách sạn / vé máy bay / phương tiện |
| **POI & Local Experience Agent** | Gợi ý địa điểm, ẩm thực đặc trưng, thời tiết và cảnh báo an toàn |

---

## 👥 Nhóm thực hiện

| STT | MSSV | Họ và tên | Phụ trách chính |
| :---: | :---: | :--- | :--- |
| 1 | 24520644 | Trần Hữu Quốc Hướng *(Trưởng nhóm)* | Kiến trúc, Coordinator Agent, review & tổng hợp |
| 2 | 24520680 | Nguyễn Lê Đức Huy | Itinerary Planning Agent + Frontend |
| 3 | 24520674 | Nguyễn Huy | Itinerary Planning Agent + Frontend |
| 4 | 24520692 | Phạm Viết Quang Huy | Budget & Booking Agent + Integration Test |
| 5 | 24520063 | Nguyễn Ngọc Thu An | POI & Local Experience Agent + Báo cáo |
| 6 | 24520629 | Trần Lê Khánh Hưng | DevOps (CI/CD), Backend API |

---

## 🛠️ Tech Stack

| Layer | Công nghệ |
| :--- | :--- |
| **Multi-Agent Framework** | LangGraph + LangChain |
| **LLM** | OpenAI GPT-4o / Gemini 1.5 Pro |
| **Backend API** | Python + FastAPI |
| **Frontend** | React + Vite |
| **Database** | PostgreSQL + Redis |
| **CI/CD** | GitHub Actions |
| **Testing** | Pytest (unit/integration), Playwright (E2E) |

---

## 📁 Cấu trúc thư mục

```
project/
├── backend/          # FastAPI backend + Agent orchestration
│   ├── app/
│   │   ├── agents/   # 4 Agent implementations (LangGraph)
│   │   ├── api/      # REST API routes
│   │   ├── models/   # Data models (Pydantic)
│   │   └── core/     # Config, DB, dependencies
│   └── tests/        # Unit & Integration tests
├── frontend/         # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/ # API client
│   └── ...
├── docs/             # Tài liệu: SRS, Architecture, API docs
│   ├── srs/
│   └── architecture/
└── .github/
    └── workflows/    # CI/CD pipelines
```

---

## 🚀 Hướng dẫn cài đặt & chạy

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Điền API keys
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 📅 Sprint Plan

| Sprint | Thời gian | Mục tiêu |
| :--- | :--- | :--- |
| **P1** | 01/10 — 14/10 | Kick-off, thiết kế kiến trúc, SRS sơ bộ |
| **P2** | 15/10 — 28/10 | Implement 4 Agent core |
| **P3** | 29/10 — 11/11 | Frontend + Backend API + tích hợp |
| **P4** | 12/11 — 25/11 | Testing, CI/CD, Refactoring |
| **P5** | 26/11 — 09/12 | Tài liệu, slide vấn đáp, demo |
