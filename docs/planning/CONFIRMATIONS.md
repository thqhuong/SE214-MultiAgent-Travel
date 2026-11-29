# SE214 — Các xác nhận và điều kiện vận hành

> Cập nhật **26/11/2026** (Sprint 3 — đồng bộ PR `#21`..`#23`); kế hoạch bắt đầu **13/10/2026**. Đây là nơi duy nhất theo dõi G-01–G-04. Từ Sprint 3 trở đi, tiến độ task được điều phối trên Jira (`SCRUM`), còn [WORKBOARD](WORKBOARD.md) và [SPRINT_02](SPRINT_02.md) được đóng băng làm hồ sơ lịch sử Sprint 1–2. Giữ trạng thái theo bằng chứng thực tế; phân công/lịch không tự xác nhận nhận việc, tài khoản hay hoàn thành.

## Xác nhận đang theo dõi

| ID | Owner | Mốc nội bộ | Đầu ra/điều kiện xác nhận | Trạng thái |
| --- | --- | --- | --- | --- |
| G-01 | Quốc Hướng | Theo dõi từ 13/10, trước nộp chính thức | Lưu thông báo hiện hành về hạn nộp hồ sơ/code, rubric đánh giá A4, lịch vấn đáp (dự kiến khoảng 15/12) và thực hành (nếu có). Theo dõi tại `SCRUM-35` (Sprint 5). | **Chặn — chờ thông báo chính thức của giảng viên** |
| G-02 | Quốc Hướng | 13/10, cập nhật 26/11 | Đủ 6 thành viên đã nhận phân công 2 mảng (Frontend: Quang Huy, Thu An; Backend: Hướng, Đức Huy, Nguyễn Huy, Khánh Hưng), hoàn tất Sprint 2 (`9120add`, 69 pytest + 6 Playwright E2E) và đang hoàn thiện Sprint 3 (`5/9` hạng mục `Done`: `SCRUM-25`, `26`, `29`, `30`, `38`; còn lại `SCRUM-27`, `28`, `39`, `31`). | **Đã xác nhận (26/11/2026)** |
| G-03 | Quốc Hướng | Kiểm 13/10, xác minh 21–26/11 | Đủ 6/6 thành viên đã chấp nhận lời mời cộng tác (`Write`/`Admin`, 0 lời mời treo) trên cả 2 private repos (`SE214-MultiAgent-Travel` & `SE214-Seminar-Testing-Maintenance`); GitHub Actions chạy pass xanh trên cả 2 repo với gói Free tier (spending limit `0 USD`, chạy trực tiếp trên `ubuntu-latest` < 1 phút/run). | **Đã xác nhận (21/11/2026)** |
| G-04 | Nguyễn Huy & Quốc Hướng (Quang Huy phần Frontend) | Kiểm trước live/deploy/benchmark | Đối chiếu trần `ResourceLedgerV2` (`<=32` HTTP, `<=6` POI queries, `<=5` model calls, `<=16.000` tokens, `90s`) & `PlanAdmissionController` (`<=2` concurrent plans) khớp giới hạn Free Tier của Gemini AI Studio (gói Free, không gắn billing) và HeiGIT/ORS Standard Free. Cấu hình backend giữ fail-closed `Settings(environment="production", data_mode="live")` trả `503 PROVIDER_UNAVAILABLE` khi chưa có adapter/secret thật; frontend đã hoàn tất cấu hình SPA Cloudflare Pages Free qua PR `#23` (`SCRUM-29`); môi trường dev/test/eval dùng `data_mode="fixture"` có nhãn nguồn `snapshot` để bảo đảm **chi phí 0đ tuyệt đối**. | **Khóa Guardrails `0đ` & sẵn sàng SPA Cloudflare Pages (26/11/2026) — phần credential live Render/HeiGIT/Gemini mở khi `SCRUM-27` hoàn tất** |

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
  - Repo đồ án: Workflow `CI — Multi-Agent Travel Planner` (`Backend — Ruff & Pytest` + `Frontend — Typecheck & Vite Build`), các lượt trên `develop` đều pass xanh: PR `#20` (`#43924235184` 29s / `#43924432009` 31s), PR `#21` (`#44783100875` 25s / `#44783224764` 27s), PR `#22` (`#44897124299` 31s), PR `#23` (`#44912436234` 28s) và `develop` push sau hợp nhất `#22`+`#23` @ `e36e498` (run [`#45671651615`](https://github.com/thqhuong/SE214-MultiAgent-Travel/actions/runs/45671651615), `Frontend` 22s + `Backend` 28s, `success`).
  - Repo seminar: Workflow `CI — Seminar Testing & Maintenance Verification`, PR `#1` run [`#39211373295`](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance/actions/runs/39211373295) (`develop`, 19/10/2026) hoàn tất trong `12s` (`success`).

### 2. Gate G-04 — Checklist Free Tier & Guardrails 0 đồng

| Dịch vụ | Chính sách Free Tier & Giới hạn tham chiếu | Cơ chế bảo vệ trong mã nguồn (`0đ`, không lộ secret) | Trạng thái tại `26/11/2026` |
| --- | --- | --- | --- |
| **Gemini API (Google AI Studio)** | Gói Unpaid Free Tier, không liên kết Cloud Billing trả phí; model call chỉ dùng khi có `LLMPlannerPortV2` cấu hình ngoài repo. | `ResourceLedgerV2` giới hạn cứng `model_calls <= 5`, `total_tokens <= 16.000`, `external_http_calls <= 32`, `warm_deadline_seconds = 90`; khi thiếu cấu hình/hết quota (`ProviderNotConfigured`, `ProviderQuotaExhausted`) hạ cấp về heuristic kèm cảnh báo `MODEL_UNAVAILABLE` (không bật paid tier). | **Sẵn sàng guardrails** (chờ adapter `SCRUM-27` / `SCRUM-28` để smoke live) |
| **HeiGIT / OpenRouteService** | Standard Free key (không gắn thẻ thanh toán); giới hạn 6 POI queries/request, radius `<= 2km` / `<= 50km²`. | `UnconfiguredLiveCatalog` fail-closed trả `503 PROVIDER_UNAVAILABLE` ở chế độ `live` nếu chưa có adapter; `ResourceLedgerV2.record_poi_query()` chặn cứng `<= 6` queries/request; không bao giờ tráo dữ liệu `fixture` thành `live`. | **Blocked live an toàn** (chờ adapter `SCRUM-27` + key local của Nguyễn Huy) |
| **Render Free (Backend)** | Render Free Web Service (`0 USD`, không thẻ thanh toán bắt buộc); filesystem tạm và cold start tách khỏi warm latency. | `project/backend/Dockerfile` chạy độc lập, index/fixture đóng gói read-only trong image; không giữ state giữa request; `PlanAdmissionController(max_concurrent_plans=2)` bảo vệ RAM instance miễn phí (`429 REQUEST_LIMIT_REACHED`, `Retry-After: 5`). | **Sẵn sàng đóng gói** (deploy sau khi `SCRUM-27` nối adapter) |
| **Cloudflare Pages Free (Frontend)** | Static SPA hosting (`0 USD`, unlimited bandwidth free tier). | Đã cấu hình SPA qua PR `#23` (`SCRUM-29`): root `frontend`, lệnh build `npm run build` → `dist`, `frontend/public/_redirects` (`/* /index.html 200`), `VITE_API_BASE_URL` trong `.env.example` đặt origin HTTPS backend lúc build và không chứa API key hay secret. | **Đã cấu hình SPA (PR `#23`) — sẵn sàng deploy thử khi mở cổng live** |

## Snapshot lịch sử quyền repo — kiểm ngày 13/10/2026

- Đối chiếu GitHub REST API lúc **08:32 ngày 13/10/2026 (UTC+7)**: tại thời điểm đó mới có `thqhuong` (Admin) và `dhuyy-06` (Write ở repo đồ án); bốn lời mời còn lại (`phamhuy273`, `by-hung`, `WuyWuy`, `HaBinhLam`) ở trạng thái chờ chấp nhận. Đến ngày **21/11/2026**, toàn bộ các lời mời này đã được chấp nhận đầy đủ.

## Điều kiện artifact trước live và benchmark

- Theo [provider policy v1](../data/provider-policy-v1.md), lưu capability/limits/nguồn/freshness/attribution trên account thật trước live; nguồn corpus/catalog rõ quyền sử dụng. Nguồn thiếu quyền giữ chưa nhập, không biến fixture thành dữ liệu thực.
- Trước benchmark, theo [protocol](../evaluation/protocol-v1.md) khóa 12 cases, oracle, facts, corpus/index, gold, cấu hình/model/commit và manifest có hash (`SCRUM-30`). Hướng kiểm bằng chứng; chưa đủ artifact thì kiểm fake harness/giao thức, chưa công bố kết quả benchmark.
- Live smoke kiểm miền/vùng ít dữ liệu, mode, quota và độ trễ có ngày; báo riêng benchmark. Giá/clock/nguồn chưa đủ căn cứ thể hiện estimate/unavailable đúng contract.
- Xác nhận kết quả bằng link/file/log an toàn, che key/PII. Hướng cập nhật đúng G-ID; chi tiết thử nghiệm kỹ thuật gắn requirements/checks trong [traceability](../srs/traceability-v1.md), không mở thêm cấp duyệt.
