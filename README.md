# SE214 — Multi-Agent Travel Planner

[![CI](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/workflows/ci.yml/badge.svg)](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/workflows/ci.yml)
[![Python](https://img.shields.io/badge/Python-3.11%2B-blue.svg)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-18.x-61dafb.svg)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

Đồ án môn Công nghệ phần mềm chuyên sâu: xây dựng hệ thống Multi-Agent hỗ trợ tư vấn và lập kế hoạch du lịch thông minh tại Việt Nam.

## Tính năng dự kiến

- Nhập chuyến đi tại Việt Nam trong 1–5 ngày, một chiều hoặc khứ hồi, ngân sách cả nhóm, số người, sở thích và phương tiện.
- Gợi ý địa điểm tham quan, xếp lịch theo ngày và kiểm tra ràng buộc thời gian.
- Ước tính các khoản chi phí của nhóm, cảnh báo khoản còn thiếu hoặc vượt ngân sách; lập lại kế hoạch khi thay đổi yêu cầu.
- Hiển thị nguồn, giả định, tính khả thi và thông báo khi thiếu dữ liệu hoặc dịch vụ gặp lỗi.

## Công nghệ

- **Frontend:** React, TypeScript, Vite.
- **Backend:** Python, FastAPI, Pydantic.
- **AI và dữ liệu:** LangGraph, Gemini, openrouteservice và RAG cục bộ bằng SQLite FTS5/BM25.
- **Triển khai dự kiến:** Cloudflare Pages và Render trên gói miễn phí; hỗ trợ chạy local.

Repo có backend spike `/api/v1` và frontend React dùng dữ liệu mẫu. **Sprint 2 chỉ tập trung đồ án**, hạn chung **03/11/2026**: ghép luồng nhập, lập lịch, tính chi phí và sửa yêu cầu. [Sáu issue và file Word cá nhân](docs/planning/sprint-02/assignments/README.md) là bộ giao việc hiện hành; [kế hoạch ngắn](docs/planning/SPRINT_02.md) giữ các yêu cầu chung.

## Tài liệu

- [Gói chuẩn bị Sprint 2 và lịch bàn giao](docs/planning/SPRINT_02.md)
- [Sáu issue được giao và file Word cá nhân](docs/planning/sprint-02/assignments/README.md)
- [Checklist nghiệm thu Sprint 2](docs/planning/sprint-02/ACCEPTANCE.md)
- [Đặc tả Frontend v1 & User Flow (P0-03)](docs/architecture/frontend-spec-v1.md)
- [Hướng dẫn Frontend Prototype (React)](frontend/README.md)
- [Phân công và tiến độ (WORKBOARD)](docs/planning/WORKBOARD.md)
- [Phạm vi MVP v1](docs/scope/mvp-v1.md)
- [Thiết kế hệ thống v1](docs/architecture/system-design-v1.md)
- [Hợp đồng API v1 (/api/v2)](docs/architecture/api-contract-v1.md)
- [Danh mục nguồn dữ liệu du lịch v0 (P0-05)](docs/data/source-inventory-v0.md)
- [Ghi chú đồ thị LangGraph v0 (P1-02)](docs/architecture/agent-handoff-v0.md)
- [Hướng dẫn chạy backend spike](backend/README.md)
- [Seminar Testing and Maintenance](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance)

