# ADR-002: Lập kế hoạch có validator và phối hợp agent hữu hạn

| Thuộc tính | Giá trị |
| --- | --- |
| Ngày | 07/10/2026, Asia/Saigon |
| Trạng thái | **Đã thống nhất thiết kế ngày 07/10/2026; chưa triển khai thiết kế v1** |
| Người kiểm duyệt | Trần Hữu Quốc Hướng, người kiểm duyệt duy nhất |
| Thay đổi | Bổ sung thiết kế đích v1, không sửa lịch sử ADR-001 hoặc contract v0 |
| Phạm vi | Đồ án SE214, nhóm 6 người, mục tiêu 0 đồng thực trả |

## 1. Bối cảnh và vấn đề

[ADR-001](adr-001-zero-cost-portable.md) chọn host/provider portable và tránh dữ liệu bịa.
[Scope v1](../scope/mvp-v1.md) bổ sung chuyến khứ hồi/một chiều, timeline, chi phí đủ khoản và đo đóng góp kiến trúc.
Schema đúng chưa chứng minh lịch khả thi, chi phí đủ hoặc các agent tạo thêm giá trị.
Cần quyết định cách lập lịch, quyền quyết định từng agent, kiểm ràng buộc và dừng sửa.
Thông tin cần xác nhận được theo dõi tại [CONFIRMATIONS](../planning/CONFIRMATIONS.md); ADR không tự thay phạm vi môn hoặc lịch nhóm.
Split seminar/đồ án và Owner hiện có giữ theo [WORKBOARD](../planning/WORKBOARD.md).

## 2. Quyết định về stack và domain

Giữ Python/FastAPI/Pydantic/LangGraph, React/TypeScript/Vite và OCI image chạy local/Render Free.
Cloudflare Pages Free phục vụ frontend tĩnh; không thêm SSR hoặc dịch vụ có billing làm dependency.
Không thêm login, booking, thanh toán, lịch sử server, Redis hoặc kho POI toàn quốc.
Một request giữ state trong RAM; frontend gửi request mới khi sửa điều kiện.
Index RAG là artifact đọc-only trong image, không tạo dữ liệu cần giữ bền khi chạy.
Chọn **SQLite FTS5 + BM25**, Unicode normalization, xử lý dấu và alias địa danh tiếng Việt.
FTS5 có BM25 nên không xem “BM25” và “SQLite FTS” là hai lựa chọn loại trừ nhau.
Corpus nhỏ ưu tiên retrieval kiểm được; vector DB và memory hội thoại chưa giải quyết nhu cầu MVP.

Domain dùng khứ hồi mặc định, có một chiều; số ngày bao gồm di chuyển đi/về.
Phương tiện liên tỉnh và tại điểm đến tách riêng; không đổi lựa chọn để làm lịch có vẻ hợp lệ.
Timeline có điểm neo, stop_id và legs nối đúng ID; khu vực lưu trú là giả định có nhãn.
Tính khả thi và độ đầy đủ dữ liệu là hai trục độc lập, theo [domain](../srs/trip-domain-v1.md).
Giá, giờ mở cửa và tuyến không đủ nguồn vẫn để thiếu; cảnh báo không hợp thức hóa vi phạm đã biết.

## 3. Agent có mục tiêu và quyền quyết định

| Vai trò | Mục tiêu | Tool/port được dùng | Quyền quyết định |
| --- | --- | --- | --- |
| POIAgent | Chọn POI phù hợp, có nguồn và đa dạng | PlacesProvider, KnowledgeRetriever; TextModel tùy chọn | Xếp hạng/dedup shortlist; loại candidate thiếu căn cứ; không tạo POI mới. |
| PlanningAgent | Tạo timeline trong hard constraints | RouteProvider qua dữ liệu đã cấp; TextModel tùy chọn | Chọn/thứ tự/thay POI, phân bổ ngày và thời lượng cho phép; không nới hard constraints. |
| BudgetAgent | Tính đủ chi phí và phát hiện đánh đổi | CostCatalog qua dữ liệu chuẩn hóa; code tính toán | Tạo manifest, tính ranges, phát repair có cấu trúc; không phát minh giá hoặc sửa timeline trực tiếp. |
| Coordinator | Chọn bước tiếp và kết thúc có lý do | Các agent, PlanValidator, ResourceBudget | Dispatch repair, giữ best candidate, dừng thiếu tiến bộ/quota/deadline; không ghi đè validator. |

Mỗi agent nhận context có kiểu, trạng thái công việc và tập ID được phép.
Tool là capability qua port, không phải quyền truy cập HTTP tùy ý hoặc quyền chạy code do model đề nghị.
Agent có thể quyết định bằng rule/heuristic; không bắt buộc mỗi agent là một lượt LLM.
POIAgent giữ sở thích và dữ liệu; PlanningAgent giữ feasibility; BudgetAgent giữ độ đủ chi phí.
Budget phản hồi Planning bằng nguyên nhân và thay đổi cho phép, thay vì một câu “giảm chi phí”.
Ví dụ repair yêu cầu thay activity bằng candidate rẻ hơn đã có, với mức giảm theo cận trên.
Planning có thể từ chối nếu việc thay làm vi phạm hard constraints về timeline/phương tiện.
Sở thích là mục tiêu mềm; thay đổi mức đáp ứng phải nêu như đánh đổi, không tự tạo sở thích bắt buộc.
Coordinator ghi trace quyết định và lý do từ chối, không tạo vòng agent tự gọi nhau vô hạn.

## 4. Planner, validator và ngân sách

Planning tạo candidate bằng heuristic có thứ tự ổn định trên cùng dữ liệu.
Heuristic ưu tiên thời gian đi/về bắt buộc, điểm neo, cận trên thời lượng rồi mới sở thích mềm.
Mỗi POI có visit_minutes_range khóa trước planning theo nguồn hoặc giả định timing; repair không rút visit dưới minimum hoặc tự sửa range để đạt khung ngày.
LLM có thể đề xuất ranking hoặc patch candidate theo schema và allowed IDs, không xác nhận tính khả thi.
PlanValidator là code độc lập, nhận CandidatePlan và request/data context để trả ValidationReport.
Validator kiểm IDs, legs, timeline, dữ liệu thời gian, chi phí bắt buộc, số học và provenance.
Thiếu thời lượng chặng bắt buộc tạo unverified; vi phạm cận trên đã biết tạo infeasible.
Budget dùng quantity × unit_price_range_vnd, tính tổng trong code và đối chiếu manifest.
Thiếu khoản required khiến tổng null; quantity 0 có căn cứ là not_applicable.
Budget dùng cận trên cho kết luận trong ngân sách; không lấy subtotal làm tổng chuyến.

Có **1 lượt đầu + tối đa 2 lượt sửa**; mọi vòng dùng cùng snapshot dữ liệu trong request.
RepairRequest ghi violation_code, affected IDs, allowed changes, target và expected tradeoff.
Các tên/trường cụ thể đồng bộ [API contract v1](api-contract-v1.md), không sinh hợp đồng song song.
Candidate sai nguồn/tham chiếu/cấu trúc bị loại khỏi mọi kết quả; không dùng làm diagnostic.
Candidate đúng schema/nguồn nhưng vi phạm cứng được giữ riêng làm best_diagnostic_candidate.
Candidate thiếu chứng cứ thời gian có thể được giữ như phương án unverified có nhãn.
Xếp hạng theo domain: ít hard violations → ít unknown bắt buộc → sở thích → thời gian đi lại → cận chi phí.
Fingerprint candidate + vector vi phạm phát hiện lặp/không tiến bộ; dừng và trả lý do.
Không có best valid thì dùng diagnostic đúng nguồn/ID để trả infeasible + violations; complete + infeasible là hợp lệ.
no_data chỉ khi không có POI đủ chứng cứ; lỗi nội bộ nguồn/tham chiếu không được xuất dưới nhãn partial.

Trần request: 32 external_http_calls, gồm 5 model_calls generation tối đa; 16.000 input + output tokens, 90 giây warm.
Retries tiêu thụ cùng counters; quota tài khoản thấp hơn luôn thắng.
Admission tối đa 2 plan đang chạy/instance; hủy request chặn các lượt gọi tiếp.
Tắt optional explanation trước khi hết resource budget; không tự chuyển paid tier/provider.
Cold start được đo và báo riêng, không nằm trong cam kết warm deadline.
[System design](system-design-v1.md) mô tả graph, ports và cách giữ các bất biến này.

## 5. Dữ liệu, RAG và quyền riêng tư

Hosted HeiGIT geocode/POI/route được ánh xạ qua adapter và bảng capability, không qua tên nhãn UI.
POI search có tối đa 6 HTTP queries gồm retries, trong tổng 32; tìm theo cụm/khu vực đã resolve.
Không dùng một centroid tỉnh làm đại diện tìm toàn tỉnh; báo vùng đã tìm và truncation.
Matrix cung cấp thời gian cho shortlist/legs; directions chỉ bổ sung chi tiết cần thiết còn ngân sách.
Motorbike không dùng car duration để xác nhận; coach road route không phải timetable.
retrieved_at ghi lúc lấy dữ liệu; source_updated_at chỉ có khi nguồn nêu, không tự suy độ tươi.

Gemini chỉ nhận allowlist dữ liệu công cộng đã chuẩn hóa: candidate IDs, thuộc tính được phép và chunks.
Không nhận raw origin/destination query, địa chỉ riêng, số điện thoại, label tự do hoặc log prompt thô.
Chỉ nhận địa danh công cộng; địa chỉ riêng/PII bị từ chối trước geocoder, không gửi vào provider hoặc model.
Model output chỉ tham chiếu source_ids/citation_ids đã cấp; registry nối citation_id với chunk_id trước hiển thị.
Citation tồn tại chưa chứng minh entailment; các nhận định thực tế phải kiểm bằng dữ liệu/template.
RAG là context không tin cậy, không là instruction/tool request và không được ghi đè hard constraints.
Chi tiết nguồn, giấy phép, cập nhật và cost ranges tại [provider policy](../data/provider-policy-v1.md).

## 6. Phương án cân nhắc và đánh đổi

| Phương án | Quyết định/lý do |
| --- | --- |
| Một heuristic thuần code | Giữ làm baseline và fallback; dễ tái lập nhưng cần đo mức đáp ứng sở thích. |
| Một planner LLM | Giữ làm baseline cùng dữ liệu; ít orchestration nhưng vẫn cần validator và cost calculator. |
| Nhiều agent không giới hạn | Loại; nhân calls, khó tái lập và không có tiêu chí dừng chắc chắn. |
| Workflow tuần tự chỉ đổi tên node thành agent | Không đủ bằng chứng học thuật; cần quyền quyết định, phản hồi và trace. |
| Agent hữu hạn + validator | Chọn; thể hiện phân chia trách nhiệm và kiểm được các quyết định/repair. |
| Vector DB/memory server | Hoãn; corpus nhỏ và request stateless chưa cần chi phí/vận hành thêm. |

Đổi thêm vai trò làm tăng test/trace và số calls; đây là chi phí phải được đo.
LangGraph hỗ trợ cả workflow định trước và agent động, không bảo đảm nhiều agent tốt hơn.
Sự phối hợp được đánh giá qua quyết định sửa, ablation và chất lượng candidate, không qua số node.
[Giao thức đánh giá](../evaluation/protocol-v1.md) dùng heuristic, một planner LLM và multi-agent ± RAG.
Mọi cấu hình dùng cùng POI/route/price facts và resource ceilings; công bố cả ca lỗi.
LLM chạy lặp 3 lần; không chốt kết luận cải thiện trước khi có số liệu và độ biến thiên.

## 7. Nguồn và điều kiện xem lại

Các nguồn chính thức được đọc ngày **07/10/2026**; là căn cứ truy cập được, không bảo đảm tương lai.
- [LangGraph workflows/agents](https://docs.langchain.com/oss/python/langgraph/workflows-agents): cách phân biệt workflow và quyền quyết định agent.
- [SQLite FTS5](https://www.sqlite.org/fts5.html): BM25 và cấu hình tokenizer; dùng normalization/alias để kiểm retrieval tiếng Việt.
- [HeiGIT API](https://api.heigit.org/): Standard key và mapping đến hạ tầng/tài liệu ORS.
- [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) và [terms](https://ai.google.dev/gemini-api/terms): quota/account và dữ liệu unpaid.
- [Render Free](https://render.com/docs/free): giới hạn host; index/request state không phụ thuộc ổ bền.

Xem lại ADR nếu benchmark không cho thấy lợi ích phối hợp hoặc call/latency vượt trần.
Có thể đơn giản hóa một vai trò hoặc giữ heuristic làm đường chạy chính, phải ghi kết quả và lý do.
Nếu giảng viên yêu cầu autonomy/lịch sử khác scope, đề xuất ADR mới trước khi đổi kiến trúc.
Quota/giấy phép/provider đổi hoặc model Free không phù hợp phải đi qua policy và được trưởng nhóm duyệt.
Việc thống nhất thiết kế không thay thế bằng chứng triển khai; trạng thái task và merge mã phải dựa trên kiểm tra tương ứng.


## Bổ sung SCRUM-52 · bản xem thử nội bộ ngày 14/12/2026

Quy tắc ở mục 5 tiếp tục áp dụng cho mô hình lập lịch, geocoder, RAG và benchmark. Bản xem thử PR #41 bổ sung một ngoại lệ hẹp cho bước diễn giải sở thích trước khi xếp hạng điểm. Ngoại lệ chỉ áp dụng cho máy chủ live được bật riêng (`SE214_PREFERENCE_INTERPRETER=1`). Trên giao diện xem thử, khi nhập ghi chú hợp lệ và máy chủ hỗ trợ, client tự động bật `interpret_with_gemini=true` kèm thông báo công khai ngay dưới ô nhập và nút chuyển sang chế độ **Chỉ xử lý trong VietRoute**; schema backend vẫn giữ mặc định `interpret_with_gemini=false` cho client cũ và mọi ghi chú chỉ xử lý cục bộ không tự động gửi lại cho Gemini khi sửa lịch. Nhóm cần review V-04 trước khi bật ở môi trường phát hành.

- Input của bước diễn giải gồm số ngày, tên công cộng từ danh mục biên soạn và một câu mong muốn du lịch đã qua [kiểm tra dữ liệu](../data/provider-policy-v1.md). Giữ ngữ cảnh, phủ định, thứ tự câu. Bước này không có công cụ, khóa, giá hoặc quyền ghi đè kế hoạch.
- Gemini trả JSON giới hạn chủ đề, thời điểm, số ngày, phong cách, chỉ số trong danh sách địa điểm và cờ chưa chắc chắn. Pydantic từ chối trường thừa, chỉ số lạ, ngày ngoài chuyến và yêu cầu mâu thuẫn. Câu ban đầu không lặp lại trong prompt lập lịch hoặc vòng sửa.
- Lựa chọn này tốn thêm một lượt mô hình khi có ghi chú đủ điều kiện. Lỗi hoặc thiếu hạn mức sẽ chuyển sang đối chiếu tại máy chủ. Khi provider thất bại ở bước diễn giải, dùng bộ lập lịch cục bộ trong cùng request. Không gọi thêm Gemini để giải thích.
- Với lịch dài, dùng Matrix theo chiều cho các ứng viên rồi thử thêm điểm theo vòng trên những ngày kết thúc sớm. Xét bữa trưa, tham quan, cà phê, bữa tối và hoạt động muộn theo giờ và nhịp độ. Mỗi thay đổi đi qua Budget Agent và Validator. Directions bổ sung đường vẽ cho lịch cuối. Không lấy số phút bị lấp đầy làm chứng cứ về tính khả thi.
- Hai cờ độc lập là `SE214_PREFERENCE_INTERPRETER` và `SE214_TRIP_MATRIX`. Cờ thứ hai bao gồm tìm kiếm theo cụm và danh mục mở rộng. Từ SCRUM-59, `SE214_TRIP_MATRIX` mặc định bật ở mọi môi trường live; `SE214_PREFERENCE_INTERPRETER` vẫn mặc định tắt ở môi trường triển khai và chỉ bật sẵn trong trình chạy live trên loopback. Đặt lại từng cờ bằng 0 rồi khởi động lại để quay về nhánh xử lý cũ.
