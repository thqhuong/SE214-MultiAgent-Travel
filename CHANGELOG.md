# Changelog — SE214 Multi-Agent Travel Planner

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- Backend `/api/v2` (issue #11): `capabilities`, `places/search`, `plans` theo contract v1; bộ dữ liệu mẫu địa danh/POI/chặng có nhãn fixture; bộ dựng kế hoạch tạm `DraftPlanService` thay được bằng luồng Coordinator; ví dụ JSON tại `backend/examples/v2/`.
- Upgraded GitHub Actions CI workflow supporting automated Python backend tests and Node/Vite frontend builds.
- Added Dev Company repository standards (PR template, issue templates, Dependabot, CONTRIBUTING).

### Fixed
- API `/api/v2`: kiểm giới hạn di chuyển trên các chặng đã biết dù còn chặng thiếu thời gian; giữ khoản chiều về không áp dụng cho chuyến một chiều; trả lỗi đầu vào 422 khi ngày cuối chuyến vượt phạm vi lịch hỗ trợ.

---

## [0.1.0-sprint1] - 2026-10-19

### Added
- **Frontend Prototype v1**: React + TypeScript + Vite SPA interface for travel planning.
  - Interactive trip request form with group size, days (1–5), budget, and province selection.
  - Timeline schedule view with day-by-day itineraries and activity cards.
  - Budget breakdown cards with per-person and total cost estimation.
  - Replan control bar and disambiguation modal for flexible route adjustment.
- **Architecture & Domain v1**:
  - `system-design-v1.md`: Coordinator, POI, Planning, and Budget agent multi-agent architecture.
  - `trip-domain-v1.md`: Domain semantics for Vietnam travel, transport legs, and budget items.
  - `api-contract-v1.md`: Specification of `/api/v2` endpoints and error schemas.
  - `adr-002-planning-and-agent-design.md`: ADR on LangGraph coordination and zero-cost constraints.
- **Backend Spike**: 20 unit tests verifying Pydantic models, coordinator heuristics, and cost validation.
