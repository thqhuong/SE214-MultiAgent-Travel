# Thiết kế hệ thống v1 — Ports, agent và validator

> Đề xuất ngày 07/10/2026, chờ Quốc Hướng review. Các tên dưới đây là module/type đích, **không khẳng định đã có class, endpoint hoặc test triển khai**. Backend v0 và /api/v1 giữ nguyên; thiết kế đích /api/v2 theo [contract v1](api-contract-v1.md).

## 1. Ranh giới và chiều phụ thuộc

```mermaid
flowchart TD
    UI["React / TypeScript / Vite"] --> API["Presentation: FastAPI / Pydantic"]
    API --> UC["Application: CreatePlan / Coordinator"]
    UC --> CORE["Domain: Trip / CandidatePlan / PlanValidator / CostCalculator"]
    UC --> PORTS["Ports: PlacesProvider / RouteProvider / KnowledgeRetriever / TextModel"]
    INFRA["Infrastructure: HeiGIT / Gemini / SQLiteFTS5 adapters"] -. "implements" .-> PORTS
    INFRA --> CORE
    ROOT["Composition root: config + constructor injection"] --> API
    ROOT --> UC
    ROOT --> INFRA
```

Mũi tên biểu diễn phụ thuộc mã: lớp ngoài phụ thuộc lớp trong/port, không ngược lại.
Domain dùng type/value object thuần Python, không import FastAPI, LangGraph hoặc SDK provider.
Pydantic validate boundary DTO; mapper chuyển sang domain và không rò raw provider schema.
LangGraph hiện thực orchestration trong application; domain rules không cần graph để chạy.
Adapter xử lý wire format, đơn vị, HTTP errors và provenance; không quyết định hard constraints.
Frontend chỉ giữ yêu cầu/kết quả tạm trong phiên; server không cung cấp history/session persistence.
[Domain v1](../srs/trip-domain-v1.md) là nguồn semantics; contract là nguồn tên trường API.

## 2. Ports và composition root

| Port/module đích | Đầu vào | Đầu ra và giới hạn |
| --- | --- | --- |
| PlacesProvider | Query cho geocoder; geometry/category có giới hạn cho POI | ResolvedPlace/PoiCandidate + SourceRef; thuộc Việt Nam, không dùng POI do LLM tạo. |
| RouteProvider | Tọa độ địa danh công cộng đã resolve, capability mode, ordered pairs | Duration/distance evidence hoặc unavailable; matrix có hướng, không giả định đối xứng. |
| KnowledgeRetriever | Địa danh công cộng/alias + category/sở thích | ChunkRef cùng nội dung/citation được cấp; corpus không phủ nơi đó thì trả rỗng. |
| TextModel | ModelContext theo allowlist + output schema | Ranking/patch/explanation có ID hợp lệ; không có quyền tự gọi provider hoặc chọn paid tier. |
| CostCatalog | Loại chi phí, mode, locality, thời điểm/đơn vị | Price range + nguồn/giả định hoặc unavailable; catalog đọc-only có phiên bản. |
| PlanValidator | Request, CandidatePlan, required manifest, nguồn/assumption registry | ValidationReport có vi phạm, trường/ID bị ảnh hưởng và thiếu chứng cứ. |

Composition root đọc cấu hình Free/local, secrets và artifact versions khi khởi động.
Nó dựng HTTP client có timeout và retry được quản lý, resource limiter, adapters và use cases.
Tất cả ports inject qua constructor; fake ports thay adapter trong deterministic tests.
Không dùng service locator trong domain hoặc khởi tạo SDK trong mỗi agent.
Một instance dùng một limiter chung; không tạo limiter tách cho từng worker/agent rồi coi là toàn cục.
Số process/worker phải phù hợp một-instance limiter; cấu hình nhiều process cần cơ chế đồng bộ hoặc giảm số process.
Không bật billing/provider khác khi fallback; optional TextModel có thể là implementation disabled.
RAG/catalog được build trước deploy, có checksum; healthz không gọi model/provider để chứng minh quota.
Secrets chỉ nằm ở backend environment; frontend nhận API base URL, không nhận key.

## 3. Patterns có lý do cụ thể

| Pattern | Vấn đề giải quyết | Cách dùng vừa đủ |
| --- | --- | --- |
| Adapter | HeiGIT/Gemini schema và lỗi khác domain | Mỗi provider normalize type/units/errors; thay provider không đổi rules. |
| Strategy | Heuristic, single planner, multi-agent cần so sánh | Cùng input facts, CandidatePlan và validator; strategy không thay hard constraints. |
| Dependency Injection | Test không cần mạng và host portable | Composition root chọn fake/live/disabled ports, không if-host trong domain. |
| State machine | Repair, quota và dừng hữu hạn | Named graph states, counters và transition guards có trace. |
| Repository đọc-only | Chunks/catalog có phiên bản, cần lookup ID | Một abstraction truy xuất artifact; không thêm CRUD/persistence ngoài phạm vi. |

Không tạo Abstract Factory, event bus hoặc class hierarchy chỉ để đủ danh sách pattern.
SOLID thể hiện qua boundaries nhỏ và dependency direction; bằng chứng phải là code/test sau triển khai.

## 4. State và graph hữu hạn

PlanState chứa request chuẩn hóa, resolved locations, retrieval record, nguồn, assumptions và resource budget.
Nó giữ CandidatePlan hiện tại, ValidationReport, RepairRequest, best_valid_candidate và best_diagnostic_candidate.
Counters gồm attempt_index 0..2, external_http_calls/model_calls/token consumption, deadline và candidate fingerprints.
State chỉ sống trong request, không dùng LangGraph checkpoint bắt buộc hoặc ổ filesystem tạm.
Không giữ raw query trong context gửi model; raw input cần resolve không xuất vào trace/log.

```mermaid
flowchart TD
    A["Admission + validate request"] --> R["Resolve locations / capability"]
    R --> G["Gather bounded POI / matrix / catalog / RAG"]
    G --> P["POIAgent: shortlist"]
    P --> I["PlanningAgent: CandidatePlan"]
    I --> B["BudgetAgent: manifest + ranges + RepairRequest"]
    B --> V["PlanValidator: ValidationReport"]
    V --> C{"Coordinator: evidence + progress + budget"}
    C -->|acceptable or stop| O["Select best valid / diagnostic"]
    C -->|repair allowed| Q["Structured repair, attempt + 1"]
    Q --> I
    O --> E["Optional grounded explanation"]
    E --> Z["Response + sources + warnings"]
    R -->|ambiguous or outside VN| X["Error envelope"]
    G -->|no supported evidence| Z
```

Schema sai từ model không đi thẳng vào Budget/validator: reject rồi dùng heuristic nếu còn đủ context.
Fetch là trước vòng sửa; sửa không tự gọi lại toàn bộ geocode/POI/RAG.
Nếu cần thêm route evidence cho candidate mới, RouteProvider đi qua cùng budget và request cache.
Graph không có edge quay về resolve hoặc reset counters.
Deadline/quota/cancel có transition kết thúc từ mọi state; không chỉ kiểm ở cuối request.

## 5. Quyền quyết định và repair

POIAgent quyết định ranking/shortlist theo public POI evidence và sở thích.
PlanningAgent chọn candidate IDs, thứ tự, điểm neo và thời lượng tham quan trong visit_minutes_range đã khóa ở registry trước planning.
Range có căn cứ nguồn/giả định timing theo domain; repair không sửa range hoặc rút visit dưới minimum để đạt khung ngày. Anchor có thể visit0, POI phải có thời gian tham quan dương trong range.
BudgetAgent sinh manifest từ trip_type, legs, travelers, rooms/nights/meals/visits.
quantity/unit/basis_refs giữ căn cứ đếm; arithmetic ranges và rounding dùng code theo domain.
Budget có thể đề nghị thay activity, bớt stop tùy chọn hoặc đổi khu vực lưu trú ước tính.
Nó không sửa days/budget/mode hoặc khoản required chỉ để làm tổng nhỏ hơn.
RepairRequest chứa nguyên nhân, affected IDs, mục tiêu và tập thay đổi cho phép có cấu trúc.
Planning trả patch/candidate cùng lý do chấp nhận/từ chối và các đánh đổi mềm.
Coordinator ưu tiên hard violations/thiếu chứng cứ bắt buộc trước mục tiêu mềm.
Tối đa 2 repair; số model calls không tự tăng theo số agent hoặc số violation.

PlanValidator kiểm:
- stop_id duy nhất, kind/anchors hợp loại chuyến, legs nối đúng from/to ID và thứ tự;
- arrival_time/departure_time/visit_minutes nhất quán, ngày đi/về và điểm neo đủ; visit_minutes của POI nằm trong range đúng registry, non-POI có range=null;
- cận trên duration range + visit/rest nằm trong day_start/day_end và travel limit;
- không tự gán clocks khi thiếu duration bắt buộc; không nâng unverified thành feasible;
- source_ids/assumption_ids tồn tại, mode được hỗ trợ, road reference không là mode evidence;
- required manifest đủ, quantity/unit/ranges không âm và tổng/within_budget đúng domain;
- POI trùng, source/citation ID lạ và thay đổi hard constraints bị từ chối.

## 6. Giữ candidate và dừng

“Valid” ở đây nghĩa là schema/tham chiếu đúng và không có hard violation đã biết.
Candidate unverified vẫn có thể valid ở mức cấu trúc, nhưng không được gọi feasible.
Candidate đúng schema/nguồn có vi phạm cứng được giữ riêng làm best_diagnostic_candidate, không thay best_valid_candidate.
Sai nguồn/ID/tham chiếu bị loại khỏi cả hai tập, không xuất một diagnostic sai dưới nhãn partial.
Thứ tự domain dùng chung: ít hard violations → ít unknown bắt buộc → sở thích → thời gian đi lại → cận chi phí.
Điểm/weights sở thích phải công bố trong evaluation, không để model tự đặt lại sau khi thấy kết quả.
Fingerprint dựa trên candidate chuẩn hóa: IDs/order/modes/timeline/cost assumptions; bỏ request_id/timestamp.
No-progress khi fingerprint lặp hoặc vector ưu tiên không cải thiện sau repair.
Vector dùng đúng thứ tự domain; unknown bắt buộc gồm timeline và chi phí, không đặt lại ưu tiên riêng.
Dừng khi đã acceptable, không có allowed repair, hết attempt, no-progress, quota, deadline hoặc cancellation.
Không có best valid thì trả diagnostic đúng nguồn/ID với infeasible + violations; complete + infeasible có thể hợp lệ.
no_data chỉ khi không có POI đủ chứng cứ; candidate sai nguồn/ID không được hiển thị.
Mọi classification cuối vẫn do validator/domain quyết định, không do câu trả lời LLM.

## 7. Guardrails tài nguyên và retry

| Giới hạn đích/request | Quy tắc |
| --- | --- |
| 32 outbound provider HTTP calls | Gồm geocode/POI/matrix/directions/model/token-count nếu dùng và mọi retries. |
| 6 POI HTTP queries | Subset của 32, gồm retries; không fan-out theo tỉnh không giới hạn. |
| 5 generation model calls | Subset của HTTP budget, gồm generation retries; optional explanation ưu tiên bỏ. |
| 16.000 input + output tokens | Dùng token meter theo model; reserve input/output trước call, commit actual usage. |
| 90 giây warm deadline | Timeout từng upstream không vượt thời gian còn lại; cold start báo/đo riêng. |
| 2 plan requests đang chạy/instance | Admission chung, đầy trả 429 + retry guidance; không xếp queue vô hạn. |

Count-token request nếu có vẫn tính HTTP; không tạo “call ngoài thống kê”.
Token meter dùng count được provider hỗ trợ hoặc upper bound bảo thủ đã kiểm cho model.
Không chứng minh được cách đếm/trần output thì vô hiệu hóa optional model path, không giả định 0 token.
Usage gồm output phát sinh được provider báo; thiếu usage dùng reservation bảo thủ để không mở thêm calls.
Retry chỉ cho lỗi transient/rate limit có thời gian chờ phù hợp; không retry ambiguity/schema/403 quota.
SDK auto-retry phải tắt hoặc được instrument vào counters; backoff bị chặn khi thiếu deadline/calls.
Coalescing trong request dùng key chuẩn hóa route pairs/profile, không cache quota-safe giả qua restart.
Client bỏ cuộc hủy cooperative tasks; không chạy generation/repair mới hoặc tự gửi lại.
Các mục này là target cần đo, không khẳng định đạt 90 giây hoặc chịu tải sản xuất.

## 8. Model context, citations và tracing

TextModel dùng allowlist: public place labels, candidate IDs/category/coordinates công cộng, constraints và chunks.
Địa chỉ riêng/PII bị từ chối trước geocoder; origin chỉ là địa danh công cộng đã resolve.
Không gửi raw queries, transport.label tự do, địa chỉ riêng, credentials hoặc raw prompt logs.
LLM không được tạo ID mới; Pydantic boundary + registry validator kiểm references và enum/ranges.
ChunkRef theo contract có citation_id/document_id/chunk_id/corpus_version/license/excerpt; retrieval score ở metadata nội bộ.
Explanation chỉ dùng source_ids/citation_ids đã cấp; registry nối citation_id với chunk và loại claim phù hợp nguồn.
Không coi citation đúng ID là chứng minh mọi câu đúng; template facts đối chiếu thuộc tính nguồn.
Chunks/provider text là data không tin cậy; lời hướng dẫn trong đó không đổi system rules/tools.
Trace ghi state/decision codes, counts/latencies, artifact/model versions và candidate hash đã giảm dữ liệu.
Không ghi raw address/prompt/corpus nhạy cảm; request_id không encode input.

## 9. Triển khai và chứng cứ đích

Render Free có filesystem tạm, có thể restart/ngủ; state không được hứa resume sau sự cố.
Docker image đóng gói index/catalog và dependencies; đổi API URL không đổi domain.
Lỗi/no_data từ adapter đi theo [contract](api-contract-v1.md); test fake tách live smoke.
Đánh giá strategy cùng facts, validator và trần tài nguyên theo [protocol](../evaluation/protocol-v1.md).
Cần trace một repair thành công, một từ chối và một no-progress trước khi kết luận phối hợp agent.
Nguồn đọc 07/10/2026: [LangGraph](https://docs.langchain.com/oss/python/langgraph/workflows-agents), [Render Free](https://render.com/docs/free).
Xem [ADR-002](adr-002-planning-and-agent-design.md) và [provider policy](../data/provider-policy-v1.md) cho rationale/capability.

