# SE214 — Các xác nhận và điều kiện vận hành

> Cập nhật **29/11/2026** (Sprint 3 — đồng bộ PR `#25`, `#26` và lịch báo cáo chính thức **08:00 sáng Thứ Ba, 22/12/2026**); kế hoạch bắt đầu **13/10/2026**. Đây là nơi duy nhất theo dõi G-01–G-04. Từ Sprint 3 trở đi, tiến độ task được điều phối trên Jira (`SCRUM`), còn [WORKBOARD](WORKBOARD.md) và [SPRINT_02](SPRINT_02.md) được đóng băng làm hồ sơ lịch sử Sprint 1–2. Giữ trạng thái theo bằng chứng thực tế; phân công/lịch không tự xác nhận nhận việc, tài khoản hay hoàn thành.

## Xác nhận đang theo dõi

| ID | Owner | Mốc nội bộ | Đầu ra/điều kiện xác nhận | Trạng thái |
| --- | --- | --- | --- | --- |
| G-01 | Quốc Hướng | Theo dõi từ 13/10, chốt ngày 29/11, trước nộp chính thức | Lưu thông báo hiện hành: **lịch báo cáo chính thức là `08:00 sáng Thứ Ba, ngày 22/12/2026`**; tiếp tục theo dõi quy cách/hạn nộp hồ sơ trên LMS/email và rubric đánh giá A4 chi tiết tại `SCRUM-35` (Sprint 5). | **Đã chốt lịch báo cáo `08:00 Thứ Ba 22/12/2026` (29/11/2026) — tiếp tục rà quy cách nộp/rubric tại `SCRUM-35`** |
| G-02 | Quốc Hướng | 13/10, cập nhật 29/11 | Đủ 6 thành viên đã nhận phân công 2 mảng (Frontend: Quang Huy, Thu An; Backend: Hướng, Đức Huy, Nguyễn Huy, Khánh Hưng), hoàn tất Sprint 2 (`9120add`, 69 pytest + 6 Playwright E2E) và đang chốt Sprint 3 (**`7/9` hạng mục `Done`**: `SCRUM-25`, `26`, `27`, `28`, `29`, `30`, `38`; còn `SCRUM-39` của Thu An & `SCRUM-31` diễn tập Seminar). | **Đã xác nhận (29/11/2026)** |
| G-03 | Quốc Hướng | Kiểm 13/10, xác minh 21–29/11 | Đủ 6/6 thành viên đã chấp nhận lời mời cộng tác (`Write`/`Admin`, 0 lời mời treo) trên cả 2 private repos (`SE214-MultiAgent-Travel` & `SE214-Seminar-Testing-Maintenance`); GitHub Actions chạy pass xanh trên cả 2 repo với gói Free tier (spending limit `0 USD`, chạy trực tiếp trên `ubuntu-latest` < 1 phút/run). | **Đã xác nhận (29/11/2026)** |
| G-04 | Nguyễn Huy & Quốc Hướng (Quang Huy phần Frontend) | Kiểm trước live/deploy/benchmark | Đối chiếu trần `RequestBudget` (`app/core/budget.py`) & `ResourceLedgerV2` (`<=32` HTTP, `<=6` search/POI queries, `<=5` model calls, `<=16.000` tokens, `90s`) + `PlanAdmissionController` (`<=2` concurrent plans) khớp giới hạn Free Tier của Gemini AI Studio (`GeminiTextModel`, không gắn billing) và HeiGIT/ORS Standard Free (`OrsCatalog` qua gateway `https://api.heigit.org` — đã smoke live Hà Nội → Ninh Bình `200 OK` trong `3,4s` / `5` HTTP calls ngày 27/11). `LLMPlanningAgentV2` (PR `#25`) & adapter `OrsCatalog`/`GeminiTextModel` (PR `#26`) đã nối trực tiếp vào `CoordinatorPlanServiceV2` trên `develop`; frontend sẵn sàng SPA Cloudflare Pages Free (`PR #23`). | **Đã nối Adapter & Guardrails `0đ` (PR `#25`+`#26`, 29/11/2026) — chờ smoke Gemini thật & deploy thử Render/Pages ở `SCRUM-34`** |

## Kiểm chứng chi tiết Gate G-03 & G-04 (21–26/11/2026)

### 1. Gate G-03 — Quyền repo & GitHub Actions Free Tier (`$0.00`)

Đối chiếu trực tiếp qua GitHub CLI / REST API lúc **21/11/2026 (UTC+7)**:

| Thành viên | GitHub | Repo đồ án (`SE214-MultiAgent-Travel`) | Repo seminar (`SE214-Seminar-Testing-Maintenance`) |
| --- | --- | --- | --- |
| Quốc Hướng | `thqhuong` | **Admin** (đã xác nhận) | **Admin** (đã xác nhận) |
| Quang Huy | `phamhuy273` | **Collaborator** (đã chấp nhận) | **Collaborator** (đã chấp nhận) |
| Khánh Hưng | `by-hung` | **Collaborator** (đã chấp nhận) | **Collaborator** (đã chấp nhận) |
| Nguyễn Huy | `WuyWuy` | **Collaborator** (đã chấp nhận) | **Collaborator** (đã chấp nhận) |
| Thu An | `HaBinhLam` | **Collaborator** (đã chấp nhận) | **Collaborator** (đã chấp nhận) |
| Đức Huy | `dhuyy-06` | **Collaborator** (đã chấp nhận) | **Collaborator** (đã chấp nhận) |

- **Lời mời còn treo (`GET /repos/{owner}/{repo}/invitations`):** `0` trên cả 2 repo (toàn bộ 5 lời mời gửi ngày 13/10/2026 đã được chấp nhận).
- **Bằng chứng CI GitHub Actions pass xanh (0đ spending limit):**
  - Repo đồ án: Workflow `CI — Multi-Agent Travel Planner` (`Backend — Ruff & Pytest` + `Frontend — Typecheck & Vite Build`), các lượt trên `develop` đều pass xanh: PR `#20` (`#43924235184` / `#43924432009`), PR `#21` (`#44783100875` / `#44783224764`), PR `#22` (`#44897124299`), PR `#23` (`#44912436234`), PR `#24` (`#45672188011`), PR `#25` (`#45968149808`), PR `#26` ([`#46248334003`](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/runs/46248334003)) và `develop` push sau hợp nhất `#25`+`#26` @ `62d6c54` (run [`#46248407755`](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/runs/46248407755), `Backend 24s` + `Frontend 22s`, `success`).
  - Repo seminar: Workflow `CI — Seminar Testing & Maintenance Verification`, PR `#1` run [`#39211373295`](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance/actions/runs/39211373295) (`develop`, 19/10/2026) hoàn tất trong `12s` (`success`).

### 2. Gate G-04 — Checklist Free Tier & Guardrails 0 đồng

| Dịch vụ | Chính sách Free Tier & Giới hạn tham chiếu | Cơ chế bảo vệ trong mã nguồn (`0đ`, không lộ secret) | Trạng thái tại `29/11/2026` |
| --- | --- | --- | --- |
| **Gemini API (Google AI Studio)** | Gói Unpaid Free Tier, không liên kết Cloud Billing trả phí; `GeminiTextModel` đọc key từ `SE214_GEMINI_API_KEY` (qua header `x-goog-api-key`) và chỉ kích hoạt ở chế độ `live`. | `LLMPlanningAgentV2` (`PR #25`) + `GeminiTextModel` (`PR #26`) nối vào `CoordinatorPlanServiceV2`; `ResourceLedgerV2` & `RequestBudget` giữ `model_calls <= 5`, `total_tokens <= 16.000`, `external_http_calls <= 32`, `warm_deadline_seconds = 90`; khi thiếu cấu hình/hết quota (`ProviderNotConfigured`, `ProviderQuotaExhausted`, `ProviderUnavailable`, `ProviderTimeout`) hạ cấp an toàn về heuristic kèm cảnh báo `MODEL_UNAVAILABLE`. | **Đã nối `LLMPlanningAgentV2` + `GeminiTextModel` (PR `#25`–`#26`); chờ smoke key thật ở `SCRUM-34`** |
| **HeiGIT / OpenRouteService** | Standard Free key (không gắn thẻ thanh toán); gateway `https://api.heigit.org` (geocode Pelias `/pelias/v1/search`, POI `/openpoiservice/v0/pois` tối đa 5 category groups, directions `/openrouteservice/v2/directions/{profile}`). | `OrsCatalog` (`PR #26`) fail-closed về `UnconfiguredLiveCatalog` (`503 PROVIDER_UNAVAILABLE`) nếu thiếu `SE214_ORS_API_KEY`; `RequestBudget` chặn cứng `<= 6` search queries/request và `<= 32` HTTP calls; ánh xạ 429/403 quota -> `503 PROVIDER_QUOTA_EXHAUSTED`, timeout -> `504 PROVIDER_TIMEOUT`. Nguyễn Huy đã smoke live Hà Nội → Ninh Bình `200 OK` trong `3,4s` (`5` HTTP calls) ngày 27/11. | **Đã tích hợp `OrsCatalog` & smoke live 27/11 (`PR #26`); giữ fail-closed nếu thiếu env key** |
| **Render Free (Backend)** | Render Free Web Service (`0 USD`, không thẻ thanh toán bắt buộc); filesystem tạm và cold start tách khỏi warm latency. | `project/backend/Dockerfile` chạy độc lập, index/fixture đóng gói read-only trong image; không giữ state giữa request; `PlanAdmissionController(max_concurrent_plans=2)` bảo vệ RAM instance miễn phí (`429 REQUEST_LIMIT_REACHED`, `Retry-After: 5`). | **Sẵn sàng đóng gói & deploy thử ở `SCRUM-34`** |
| **Cloudflare Pages Free (Frontend)** | Static SPA hosting (`0 USD`, unlimited bandwidth free tier). | Đã cấu hình SPA qua PR `#23` (`SCRUM-29`): root `frontend`, lệnh build `npm run build` → `dist`, `frontend/public/_redirects` (`/* /index.html 200`), `VITE_API_BASE_URL` trong `.env.example` và `VITE_USE_MOCK=false` (`PR #26`) đọc origin HTTPS backend lúc build, không chứa API key hay secret. | **Đã cấu hình SPA (PR `#23` + `#26`) — sẵn sàng deploy thử ở `SCRUM-34`** |

## Snapshot lịch sử quyền repo — kiểm ngày 13/10/2026

- Đối chiếu GitHub REST API lúc **08:32 ngày 13/10/2026 (UTC+7)**: tại thời điểm đó mới có `thqhuong` (Admin) và `dhuyy-06` (Write ở repo đồ án); bốn lời mời còn lại (`phamhuy273`, `by-hung`, `WuyWuy`, `HaBinhLam`) ở trạng thái chờ chấp nhận. Đến ngày **21/11/2026**, toàn bộ các lời mời này đã được chấp nhận đầy đủ.

## Điều kiện artifact trước live và benchmark

- Theo [provider policy v1](../data/provider-policy-v1.md), lưu capability/limits/nguồn/freshness/attribution trên account thật trước live; nguồn corpus/catalog rõ quyền sử dụng. Nguồn thiếu quyền giữ chưa nhập, không biến fixture thành dữ liệu thực.
- Trước benchmark, theo [protocol](../evaluation/protocol-v1.md) khóa 12 cases, oracle, facts, corpus/index, gold, cấu hình/model/commit và manifest có hash (`SCRUM-30`). Hướng kiểm bằng chứng; chưa đủ artifact thì kiểm fake harness/giao thức, chưa công bố kết quả benchmark.
- Live smoke kiểm miền/vùng ít dữ liệu, mode, quota và độ trễ có ngày; báo riêng benchmark. Giá/clock/nguồn chưa đủ căn cứ thể hiện estimate/unavailable đúng contract.
- Xác nhận kết quả bằng link/file/log an toàn, che key/PII. Hướng cập nhật đúng G-ID; chi tiết thử nghiệm kỹ thuật gắn requirements/checks trong [traceability](../srs/traceability-v1.md), không mở thêm cấp duyệt.
