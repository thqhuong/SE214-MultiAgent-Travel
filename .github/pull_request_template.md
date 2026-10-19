## 🎯 Pull Request Overview

### 📌 Module / Scope
- [ ] `backend`: FastAPI / LangGraph / Agents (Coordinator, POI, Planning, Budget) / RAG
- [ ] `frontend`: React / TypeScript / Vite / Timeline / Budget cards
- [ ] `docs`: Architecture (v1), domain model, evaluation protocols
- [ ] `ci`: GitHub Actions / Docker / Zero-cost deployment

### 📋 Sprint & Ownership
- **Sprint**: Sprint 1 (13–20/10) / Sprint 2 / Sprint 3 / Sprint 4 / Sprint 5
- **Task Owner**: [Quốc Hướng / Đức Huy / Nguyễn Huy / Quang Huy / Thu An / Khánh Hưng]
- **Task ID**: [e.g. S-01, P0-01, P0-02, P0-03...]

---

## 🔍 Detailed Description

Briefly describe the implementation, technical design choices, and changes introduced:

---

## 🛡️ Zero-Cost & Safety Gates Check

- [ ] **No Secret Leaks**: No API keys (Gemini, ORS) committed to code.
- [ ] **Zero-Cost Constraint**: Operates strictly within Free tiers (Gemini Free, ORS Free, Cloudflare Pages/Render Free).
- [ ] **Automated Tests**:
  - Backend: `pytest` passed (20+ tests).
  - Frontend: `npm run build` passed without TypeScript errors.
- [ ] **Review**: Aligned with Backend Lead (Quoc Huong) or Frontend Lead (Quang Huy).
