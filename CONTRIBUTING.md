# Contributing to SE214 Multi-Agent Travel Planner

Welcome to the **SE214 Multi-Agent Travel Planner** project repository (UIT HK5).

---

## 👥 Team Structure & Ownership

The team operates in two primary functional divisions:
- **Frontend Division**:
  - **Phạm Viết Quang Huy**: UI/Components, Figma fidelity, schedule/budget displays, frontend build.
  - **Nguyễn Ngọc Thu An**: User flow, input validation, API v2 client integration, E2E tests.
- **Backend Division**:
  - **Trần Hữu Quốc Hướng (Team Leader)**: System architecture, Coordinator agent, LangGraph, PlanValidator, project orchestration.
  - **Nguyễn Lê Đức Huy**: Heuristics, Planning Agent, timeline verification.
  - **Nguyễn Huy**: API v2 contracts, POI registry, external providers infrastructure.
  - **Trần Lê Khánh Hưng**: Budget Agent, cost calculation, SQLite FTS5/BM25 lightweight RAG.

---

## 🌿 GitFlow & Branching Model

- **`main`**: Production baseline. Tagged with SemVer (`vX.Y.Z`).
- **`develop`**: Integration branch for current active sprints.
- **Feature Branches**:
  - `feat/<task-id>-<description>`
  - `fix/<task-id>-<description>`
  - `docs/<task-id>-<description>`

---

## 📝 Commit Conventions

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/):
```
<type>(<scope>): <summary in English>
```
Scopes: `backend`, `frontend`, `agents`, `docs`, `ci`, `planning`.

---

## 🧪 Local Quality Gates

Before opening a PR:
```bash
# Backend checks:
cd backend
python -m pytest -q
ruff check app tests

# Frontend checks:
cd ../frontend
npm run build
```
Ensure all 20+ backend tests pass and frontend builds with 0 TypeScript errors.
