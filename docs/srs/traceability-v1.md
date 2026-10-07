# Ma trận truy vết v1 — Yêu cầu, thiết kế và scenario

> Thiết kế đã được thống nhất ngày 07/10/2026. Bảng này mô tả **coverage dự kiến của phương án**, không phải test đã viết/chạy hoặc bằng chứng requirements đã đạt. Giữ Owner và trạng thái trong [WORKBOARD](../planning/WORKBOARD.md); không tạo người duyệt hay bảng trạng thái thứ hai. ID/nội dung yêu cầu lấy từ [scope v1](../scope/mvp-v1.md).

## 1. Cách đọc

Một requirement có scenario đối chiếu không có nghĩa scenario tự chứng minh mọi chiều của requirement. C-01..C-12 được thiết kế dùng fixture benchmark có nhãn; các NFR vận hành cần thêm kiểm tra có ID ở mục 4. US nối FR/NFR; FR/NFR nối module và contract/domain; khi triển khai, nhóm nối thêm test path/run evidence vào cùng ID khi có, không ghi trước file test tưởng tượng.

Các tài liệu thiết kế đích đã được thống nhất: [Domain](trip-domain-v1.md), [API v2](../architecture/api-contract-v1.md), [system design](../architecture/system-design-v1.md), [ADR-002](../architecture/adr-002-planning-and-agent-design.md), [provider/RAG policy](../data/provider-policy-v1.md), [protocol](../evaluation/protocol-v1.md), [cases](../evaluation/cases-v1.md). API v1/spike không bị gán ngầm các semantics v2.

## 2. User stories → requirements → hành trình nghiệm thu

| US | Requirement liên quan | Module/contract và điều kiện nghiệm thu chính | Scenario |
| --- | --- | --- | --- |
| US-01 — Nhập chuyến đi | FR-01/02; NFR-02/07 | Frontend form + API request validation/PlacesProvider; giải thích trip_type/days/modes, chọn geocode rõ trước gọi model. | C-01/03/07/10 |
| US-02 — Lịch thực hiện được | FR-03/04/05/07/08; NFR-03/07 | POIAgent/PlanningAgent/PlanValidator/Coordinator; timeline đi/về, điểm neo, mode/capability; thiếu clock không feasible. | C-01/02/04/06/10/12 |
| US-03 — Chi phí nhóm | FR-06/08; NFR-07 | BudgetAgent/calculator + required cost manifest; quantity/unit/ranges, upper-budget policy, thiếu khoản không total. | C-01/02/03/05/06 |
| US-04 — Sửa và hiểu đánh đổi | FR-07/09/10/11; NFR-03/04 | Coordinator/RepairRequest/API stateless/Frontend; không nới hard constraints, giữ best safe candidate và kết quả cũ, stale response không ghi đè. | C-02/05/09/11 |
| US-05 — Nguồn và dịch vụ | FR-03/08/09/11; NFR-01/02/05/07 | SourceRef/ChunkRef/KnowledgeRetriever/Frontend; provenance, citation entailment, thiếu data khác lỗi provider; disclosure fixture/live. | C-06/08/09/10/11/12; V-01/02/04 |

## 3. Từng FR/NFR → module, contract và oracle

| ID | Module chịu trách nhiệm thiết kế | Contract/domain cần đối chiếu | Scenario và assertion dự kiến |
| --- | --- | --- | --- |
| FR-01 | API request validation, PlacesProvider, Frontend | PlanRequest: 1–5 days, 1–10 travelers, integer VND>0; resolved Vietnam và LOCATION_AMBIGUOUS. | C-01/C-03 biên hợp lệ; C-07 invalid/mơ hồ/ngoài Việt Nam; C-12 không whitelist. |
| FR-02 | Frontend form, RouteProvider, PlanningAgent | trip_type; transport.intercity/local; capability; days gồm outbound/return. | C-02 round_trip; C-03 one_way; C-04 travel window; C-10 mode unsupported/road-reference. |
| FR-03 | PlacesProvider, RouteProvider, POIAgent | ResolvedPlace/PoiCandidate/SourceRef; bounded regional search, dedup và normalized schema. | C-01/02 provenance; C-08 quota; C-10 capability; C-11 allowed IDs; C-12 sparse region. V-03 kiểm search limits/dedup. |
| FR-04 | PlanningAgent, domain timeline | CandidatePlan days/stops/legs, stop_id/arrival_time/departure_time/duration_minutes_range, location_ref_stop_id cho break và anchors. | C-01 nội tỉnh đi/về; C-02 intercity đi/về; C-03 đủ5days/one_way; C-04 không qua đêm/nới ngày; C-06 thiếu clock. |
| FR-05 | PlanValidator, calculator | ValidationReport vi phạm có cấu trúc; hard checks tách model; upper-duration/range arithmetic/IDs. | C-04/05 hard violations; C-06 thiếu clock/giá; C-11 malformed proposal/source entailment; C-01..03 oracle đúng. |
| FR-06 | BudgetAgent, required cost manifest/calculator | budget.quantity_basis/manifest_complete/known_subtotal_range_vnd/total_range_vnd/within_budget/missing_cost_ids; room_people/meals policy. | C-01 stay not_applicable; C-02 khứ hồi; C-03 nhóm/phòng/đêm; C-05 upper-budget; C-06 unknown không0/subtotal>budget. |
| FR-07 | Coordinator, POIAgent, PlanningAgent, BudgetAgent | State/RepairRequest; 1first+≤2repairs, stop non-progress, keep best safe; mỗi vai trò giữ quyền quyết định. | C-05 repairs không nới constraints; C-11 validator repair; C-02 trace coordination. Protocol H/L/M0 so đóng góp; V-05 kiểm state transition. |
| FR-08 | PlanValidator, Coordinator, API response, Frontend | status complete/partial/no_data độc lập feasibility feasible/unverified/infeasible; priority known violation. | C-01/02/03/12 feasible+complete; C-04/05 infeasible; C-06/10 unverified/partial; C-08 error không no_data. |
| FR-09 | KnowledgeRetriever, TextModel, POIAgent, explanation renderer | Allowed source_id/chunk_id/ChunkRef; no invented facts; model-off templates giữ nghiệp vụ. | C-01/02 recall/citation; C-11 injection/unsupported claim; C-12 abstain/no corpus. H trong protocol + V-05 kiểm model-off. |
| FR-10 | Frontend request state, API route, Coordinator request scope | POST đầy đủ request, không server plan/session; pending/failed request giữ previous result. | C-07 clarified new request; C-09 update/cancel/stale-response assertion; V-02 stateless deploy. |
| FR-11 | API error boundary, provider adapters, Coordinator, Frontend | Error envelope/codes/retryability; quota/timeouts/empty POI/input errors; resource budgets. | C-07 validation; C-08 quota; C-09 timeout/admission; C-10 business missing-mode; C-12 no_data branch. |
| NFR-01 | Composition root, Docker/runtime, deploy config | ADR-001/002; local/Render same image/config, read-only index, no paid dependency. | C-08 không paid fallback; **V-01/V-02** mới kiểm account và portability, benchmark không chứng minh0đ. |
| NFR-02 | Input minimization, model adapter, safe logger, PlanValidator | Chỉ public resolved place/candidate/chunks đến model; no raw private query/key; data không là instructions. | C-07 no LLM before resolve; C-11 injection/secret; **V-04** PII/secret scan. |
| NFR-03 | Coordinator resource ledger, provider/model adapters | external_http_calls≤32 gồm model/token-count/retries và≤6 POI queries; model_calls≤5 generation subset; generation tokens≤16.000; quota thấp hơn thắng. | C-05 repair accounting; C-08 stop quota; C-09 deadline retries; C-11 injection không gọi vô hạn; V-05 cap assertions. |
| NFR-04 | API admission, cancellation, Coordinator, Frontend | Warm90s, max2running/instance, cold start riêng, latest response handling. | C-09 timeout/admission/cancel/stale response; V-02 cold/warm host và UI disclosure. |
| NFR-05 | Benchmark runner/manifest, rating process | Protocol: hashes/versions H/L/M0/M1, 3LLMruns, same facts/validator, no ablation confound, report failures. | **Toàn bộ C-01..C-12** theo protocol; V-06 kiểm manifest và rerun. |
| NFR-06 | Domain/application, ports, composition root, adapters | Domain không import SDK/FastAPI; inject PlacesProvider/RouteProvider/KnowledgeRetriever/TextModel; deterministic fake tests. | C-01..C-12 qua fake ports là coverage nghiệp vụ; **V-05** kiểm dependency/DI, không suy từ schema pass. |
| NFR-07 | SourceRef/ChunkRef, source policy, BudgetAgent, Frontend | retrieved_at≠source_updated_at, nullable unknown, estimation labels và mandatory-cost assumptions. | C-03 fixture price assumptions; C-06 clock/price missing; C-10 road-reference; C-11 claims; C-12 sparse-source disclosure; V-03 freshness. |

## 4. Kiểm tra ngoài 12 scenario — yêu cầu đã có đích đối chiếu

Đây là **check IDs dự kiến**, không phải test files/runs tồn tại. Chúng không tăng mẫu số n=12 của benchmark và không tạo Owner mới; owner/module tiếp tục theo WORKBOARD hiện tại.

| ID | Nội dung cần kiểm khi triển khai | Requirement | Loại bằng chứng dự kiến |
| --- | --- | --- | --- |
| V-01 | Account Free/no-payment/billing và quota/terms, không paid fallback; kiểm trước từng mốc live. | NFR-01, US-05 | Checklist tài khoản đã che secret/ngày và nguồn terms; không dùng fixture làm bằng chứng account. |
| V-02 | Cùng image/config local/Render, index đọc-only/restart không cần persisted plan; đổi API URL, warm/cold, UI chờ và trạng thái. | FR-10, NFR-01/04 | Lệnh/hướng dẫn và log health+business flow, ghi mode; diễn tập host, không chỉ health200. |
| V-03 | Provider capability đúng hosted account; trần6 POI queries trong32 external HTTP attempts kể cả model/token-count; clustering/dedup, source freshness và source-specific missing data. | FR-03, NFR-03/07 | Adapter fixtures cho truncation/duplicate/stale source; live smoke riêng có ngày/region, source links. |
| V-04 | Private address/phone/raw prompt không đến model/log; source injection không thay quyền; secret scan repo/frontend/log. | NFR-02, FR-09 | Unit/integration spy tại model boundary + scan log an toàn; không cần gửi PII thật đến dịch vụ. |
| V-05 | Dependency directions/DI, model-off fallback, state/retry/call/token caps và stop-no-progress; cùng validator cho configurations. | FR-05/07/09, NFR-03/06 | Import/dependency review, contract/state tests, fake counters và trace; pattern gắn vấn đề/thay provider. |
| V-06 | Manifest hash/config/gold không đổi, rerun deterministic H và đủ3LLMruns; ratings/metrics giữ cả lỗi và mẫu số đúng. | NFR-05 | Manifest/artifact diff, run records, rubric ratings và báo cáo protocol deviations. |

## 5. Coverage tài liệu và nghiệm thu triển khai

Thiết kế đạt coverage tài liệu khi đủ 5 US, 11 FR, 7 NFR đều có design link/module và scenario hoặc check ID; yêu cầu rộng không bị giả chứng minh chỉ bằng scenario tiện lợi. C-01..C-12 đều phải có oracle trong cases và được ít nhất một requirement tham chiếu.

Khi triển khai, nhóm thêm test path/run/log hoặc tài liệu account/host vào đúng requirement/check; ghi date/commit/version và kết quả thật. Requirement chỉ đạt nghiệm thu sau review bằng chứng theo WORKBOARD. Bảng hiện tại không chốt Xong; các xác nhận vận hành được theo dõi tại [Đầu mối xác nhận](../planning/CONFIRMATIONS.md).
