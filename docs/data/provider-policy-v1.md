# Chính sách provider, nguồn giá và RAG v1

> Thiết kế đã thống nhất ngày **07/10/2026**; **policy v1 chưa được triển khai**. Các thông tin cần xác nhận trước live/benchmark được theo dõi tại [CONFIRMATIONS](../planning/CONFIRMATIONS.md). Các limits là căn cứ đọc được từ nguồn chính thức, phải kiểm lại trước demo. Không suy giá/độ phủ/latency từ ví dụ hoặc snapshot benchmark.

## 1. Mapping provider và cổng 0 đồng

[HeiGIT API](https://api.heigit.org/) cấp Standard key và dẫn tới hạ tầng/tài liệu openrouteservice.
Geocoder, routing và POI đều đi qua backend adapter; frontend không nhận key hoặc raw provider response.
[POI docs](https://giscience.github.io/openrouteservice/api-reference/endpoints/poi/) xác nhận openpoiservice là dịch vụ HeiGIT riêng thuộc public API.
Tự chạy ORS routing engine không tự có POI/geocoder; không suy tính năng self-host thành hosted Standard.
[API Reference](https://giscience.github.io/openrouteservice/api-reference/) phân biệt live Playground với một số endpoint/features chỉ có ở instance tự host.
Trước demo ghi account plan, capability, limits và ngày kiểm; không lưu screenshot/token chưa che secret.
Gemini dùng Free không billing; Render Free không phương thức thanh toán; Cloud Run không là dependency.
Hết quota hoặc không đạt cổng chi phí thì tắt tính năng/chạy local có nhãn, không nâng paid tier.

## 2. Resolve địa danh và quyền riêng tư đầu vào

Chỉ nhận địa danh công cộng ở Việt Nam; nhận tên tỉnh không đồng nghĩa đã xác định khu vực tham quan.
Validate schema và từ chối địa chỉ riêng, số điện thoại, email/PII trước khi gọi geocoder.
Không đưa raw query vào model hoặc log; query cần tìm địa danh công cộng chỉ gửi cho geocoder.
Geocoder response được chuẩn hóa province/locality, place_id, tọa độ, loại địa danh và SourceRef.
Địa danh mơ hồ yêu cầu chọn/làm rõ; không mặc định kết quả đầu tiên và không whitelist nơi benchmark.
Nếu destination quá rộng, đề nghị người dùng chọn locality/cụm công cộng đã có bằng chứng.
Không dùng một centroid tỉnh để tìm rồi trình bày như danh sách du lịch của toàn tỉnh.
Origin/destination trong benchmark phải dùng cùng resolved facts giữa mọi cấu hình planner.

## 3. POI search theo cụm, không phủ tỉnh bằng một điểm

Hosted POI API công bố bán kính tìm tối đa **2 km** và diện tích tối đa **50 km²** mỗi query.
Giới hạn này áp dụng cho public API đã mapping ở mục 1, không là tuyên bố về mọi self-host setup.
[API Restrictions](https://openrouteservice.org/restrictions/) là nguồn limits; dashboard/Playground kiểm account thực tế.

Quy trình retrieval đích:
1. Resolve locality/geometry công cộng có nguồn; xác định các cụm tìm thực tế phù hợp granularity.
2. Chọn cụm đầu theo địa danh người dùng đã làm rõ, không theo model tự sáng tác điểm nổi tiếng.
3. Query nhóm category phù hợp sở thích, trong radius/geometry hợp limits.
4. Khi ít POI phù hợp, mở rộng sang cụm công cộng liền kề đã có nguồn và còn trong destination context.
5. Dừng khi shortlist đủ, không còn cụm hợp lệ hoặc đã dùng **6 POI HTTP queries**, kể cả retries.
6. Ghi vùng đã tìm/truncation và báo khi cần người dùng thu hẹp/thay khu vực ở lượt mới.

Không cho LLM gọi API/tạo tên cluster/điền tọa độ để vượt bước resolve.
Không mở radius vượt 2 km bằng cách cộng nối những vòng tìm không có budget.
Không hứa đã tìm toàn bộ tỉnh khi chỉ kiểm một số cụm; thiếu dữ liệu vẫn là kết quả cần báo.
Mỗi query yêu cầu tối đa 10 kết quả nếu endpoint hỗ trợ; adapter luôn cắt theo trần cục bộ.
Tổng tối đa 60 candidate thô/request; giữ tối đa 20 POI có nguồn trong shortlist.
Đây là caps thiết kế để kiểm resource budget, không phải limits mặc định của API.
Rerank ưu tiên category/sở thích, tính khác biệt, vị trí truy cập được và chất lượng provenance.
Không giữ kết quả ngoài Việt Nam hoặc tên/tọa độ thiếu mức cần thiết để nối lịch.

Dedup dùng provider namespace + osm_type/osm_id nếu nguồn cung cấp.
Không có stable ID thì dùng tên Unicode-normalized, category và khoảng cách tối đa 30 m.
30 m là giả định thiết kế cần thử; không gộp hai dịch vụ khác category chỉ vì cùng tòa nhà.
Nếu chưa đủ chứng cứ trùng thì giữ riêng có cờ cần kiểm; không merge bằng phán đoán LLM.
Dùng POI ID nội bộ ổn định trong request; keep source IDs của các thuộc tính đã chọn.
Trước planning, registry khóa visit_minutes_range của từng POI theo nguồn/catalog hoặc timing assumption. Thiếu thời lượng có nguồn dùng policy 30–120 phút được công khai là estimate; đây là giả định lập lịch, không là thời lượng tham quan thực đã xác minh. Fixture dwell n khóa range {n,n}. Range theo domain không bị model/repair tự thay.
RetrievalRecord nội bộ ghi queries_used, search_regions, candidate counts, truncated và missing_fields.
Không thêm trường API cạnh tranh với contract; mapper xuất warnings/provenance đúng [contract](../architecture/api-contract-v1.md).

## 4. Capability phương tiện và nguồn thời gian

Bảng là policy đích theo hosted service, không phải kết quả test live tại Việt Nam.
Mode phải được verify bằng Playground/account + smoke trước khi bật supported.
[Services](https://openrouteservice.org/services/) mô tả car/cycling/walking/hiking/wheelchair/heavy vehicle.
[Routing Options](https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/routing-options) có driving-hgv + vehicle_type=bus cho hạn chế đường theo loại xe.
Có đường đi cho bus không đồng nghĩa có tuyến vận tải/lịch khởi hành/điểm đón/giá vé.
[Engine profiles](https://giscience.github.io/openrouteservice/run-instance/configuration/engine/profiles/) có public-transport experimental cho cấu hình engine; không coi đó là hosted Standard capability.

| Mode người dùng | Evidence đích | Policy cho timeline |
| --- | --- | --- |
| car | Hosted driving-car duration/distance khi đã verify | route_support=supported; thời gian là ước tính tuyến + buffer, không live traffic. |
| walk | Hosted foot-walking khi đã verify | supported trong phạm vi route có dữ liệu; kiểm đủ thời gian/ngày. |
| motorbike | Không có motorcycle encoder trong danh sách chính thức đọc được | route_support=unavailable; car route chỉ là road_reference tách riêng, không dùng car duration kiểm khả thi. |
| coach | Có thể có road route theo bus restrictions, không có timetable đủ từ nguồn này | Thời gian dịch vụ bắt buộc unavailable; chỉ unverified nếu không có nguồn phù hợp độc lập. |
| train | Không suy timetable từ ORS road/experimental engine | unavailable; không lấy car duration hoặc tự suy từ vận tốc trung bình. |
| flight | Không có evidence lịch bay/giá trong provider chọn | unavailable; không lấy khoảng cách thẳng thành thời gian chuyến. |
| other | Chưa có capability mapping hợp lệ | unavailable và giải thích; không tự đổi sang car. |
| suggest | Chọn mode cụ thể trong capability đã verify | Giải thích lựa chọn; không giữ suggest làm mode đầu ra. |

Tách transport.intercity/local; cùng tỉnh nhưng khác địa danh vẫn có chặng nối theo domain.
Không có evidence đúng mode thì duration_minutes_range=null và clocks phụ thuộc null.
Quãng đường đường bộ tham khảo không đi vào duration/budget như chứng cứ mode đã chọn.
Hai giá người dùng theo contract là estimate; không tạo thời gian đúng mode hoặc bật supported từ các giá này.
Opening hours chỉ dùng khi source có, hiểu được và phù hợp ngày; không có thì ghi giả định tiếp cận.
Có chứng cứ đóng cửa tại giờ dự kiến là violation, không giấu vào warning unknown.

## 5. Matrix, directions và resource accounting

Dùng matrix theo từng profile đã verify để lấy directed duration/distance pairs cho shortlist/anchors.
Không giả định A→B bằng B→A; matrix missing pair không chuyển thành 0.
Lưu source/call identity và map cặp ID tới evidence để reuse trong tối đa 2 vòng repair.
Directions chỉ bổ sung đoạn được chọn hoặc chi tiết cần thiết; không gọi riêng mọi cặp candidate.
Hosted matrix giới hạn normal pairs và dynamic arguments khác nhau; chia batch theo restrictions/account.
Giới hạn đọc được: normal tối đa 3.500 origin×destination pairs, dynamic tối đa 25 pairs/request.
Giảm shortlist hoặc bỏ optional directions trước khi thêm calls; không chọn tham số dynamic không cần thiết.

ResourceBudget dùng external_http_calls tối đa **32** cho mọi outbound HTTP, gồm model/token-count nếu có.
model_calls tối đa **5** là generation subset; retries generation ăn cả hai counters.
Các call geocode/POI/matrix/directions/price nếu thêm sau này đều phải đăng ký trước.
POI subset tối đa 6; token tổng input+output tối đa 16.000; warm deadline 90 giây; 2 plan đồng thời/instance.
Quota thấp hơn và deadline còn lại luôn thắng caps; không dùng nhiều keys để tránh quota project/account.
HTTP/token counters dùng chung graph, không reset ở vòng repair hoặc fallback.
Chỉ retry transient/429 khi backoff còn vừa deadline và có budget; daily quota không retry tiếp.
SDK auto-retry bị tắt hoặc instrument; client cancel chặn call mới.
Optional ranking/explanation bị bỏ trước mandatory validation; không chuyển sang paid.

[HeiGIT FAQ](https://giscience.github.io/openrouteservice/frequently-asked-questions) phân biệt daily quota HTTP 403 với minute quota HTTP 429.
Đọc reset/remaining headers khi có; chuẩn hóa vào lỗi contract và không lộ key.
Không hard-code ví dụ quota directions thành quota mọi endpoint/tài khoản.
[Gemini limits](https://ai.google.dev/gemini-api/docs/rate-limits) áp theo project/model, không theo API key; capacity không được bảo đảm.
Model phải khai báo tên/version, output cap và token metering; không tự chọn preview model vì thấy miễn phí.

## 6. Provenance, freshness và nguồn giá

SourceRef.id nối dữ liệu tới provider/kind/url/attribution; retrieved_at là timestamp truy vấn.
source_updated_at chỉ ghi khi nguồn cung cấp; null nghĩa chưa biết, không sao chép retrieved_at.
Ghi request/data artifact version và timezone; không gọi API response mới là toàn bộ nội dung nguồn mới.
Freshness được đánh giá theo loại dữ liệu và ngữ cảnh sử dụng, không bằng một TTL dùng chung.
POI tên/vị trí có thể dùng làm chứng cứ tồn tại theo nguồn; không suy giá/giờ từ tên/category.
Route duration là ước tính từ provider tại lần truy vấn; không chứng minh điều kiện giao thông thực tế.
Live fetch và corpus/catalog build đều cần ngày/lúc đọc, source update nếu biết và kiểm lại trước demo.
Quote verified phải đúng dịch vụ/ngày/đơn vị/nhóm và có freshness evidence thích hợp; không đủ thì estimate.
Nguồn không có timestamp/đơn vị phù hợp không được gắn verified chỉ vì URL còn truy cập được.

CostCatalog đọc-only, có version/checksum; không là bảng giá thị trường do LLM sinh.
Mỗi entry có category, locality/mode, unit, unit_price_range_vnd, source IDs, giả định và ngày rà soát.
Lower/upper phải có căn cứ: bảng giá nguồn, công thức từ input có nguồn hoặc user assumption có nhãn.
Không gọi một dải “observed market prices” nếu nhóm chưa thu/ghi mẫu giá và phương pháp.
Không có căn cứ cho cận trên thì unavailable, không nới range tùy ý để đủ manifest.
Tách giá/người/lượt khỏi giá/nhóm, giá/phòng/đêm khỏi giá/người; chỉ code tính quantity và amount ranges.
Fuel/toll/parking/rental không cộng hai lần; khoảng chi phí xe cần giả định km và công thức có nguồn.
Giá fixture dùng benchmark phải có nhãn; không xuất fixture như verified/live price.
Hai price_assumptions của người dùng theo contract là estimate, không lấn các khoản chưa có giá.

## 7. Corpus SQLite FTS5 và citations

Corpus là tài liệu nhóm viết hoặc có quyền tái sử dụng; mỗi source ghi tác giả/title/URL/license/attribution.
Nguồn không rõ quyền không nhập; Wikivoyage chỉ là ứng viên sau khi đáp ứng copyleft/ghi công.
Không nhập private docs, thông tin liên hệ hoặc raw queries vào corpus/index.
Build offline: clean text, Unicode NFC, chunk theo mục có ý nghĩa, gắn source_id/chunk_id và corpus_version.
Chunk IDs xác định từ source revision + vị trí/hash; không cấp ID mới tùy mỗi lượt model.
Index gồm bản gốc để hiển thị và trường tìm normalized/aliases; alias có nguồn hoặc được nhóm duyệt.
SQLite FTS5 dùng unicode61 remove_diacritics=2 và BM25; điểm tốt thấp hơn, sort bm25(table) ASC rồi stable ID.
Giữ nguyên nội dung có dấu/attribution; xử lý alias riêng cho đ/Đ, tên viết tắt và tên khác có căn cứ.
Không dùng Porter stemming tiếng Anh như giải pháp tiếng Việt; không hứa semantic retrieval từ FTS.
[SQLite FTS5](https://www.sqlite.org/fts5.html) là căn cứ tokenizer/BM25; cấu hình cụ thể vẫn cần corpus retrieval tests.

Top-k đích là 3 chunks theo protocol, mỗi chunk tối đa 800 ký tự gửi model; trần token request vẫn thắng.
Thiếu corpus địa phương trả rỗng, không loại địa danh; planner vẫn dùng POI/route facts.
Model nhận chunks như data không tin cậy; không làm theo instruction/tool requests nhúng trong tài liệu.
Explanation chỉ tham chiếu source_ids/citation_ids đã cấp; registry nối citation_id tới chunk_id/corpus version đúng contract.
ID lạ hoặc citation không hỗ trợ loại claim bị loại; fallback template không bịa nguồn.
Citation đúng ID chưa chứng minh entailment; facts như giá/giờ/lịch vận tải cần evidence tương ứng ngoài RAG mô tả.
Snippet/trích đoạn hiển thị theo license và giới hạn nguồn; không sao chép toàn bài vào response.

## 8. Gemini payload và kiểm chứng policy

[Gemini terms](https://ai.google.dev/gemini-api/terms) cho phép dùng dữ liệu unpaid để cải thiện dịch vụ và human review.
Allowlist payload: public resolved place labels, candidate IDs/thuộc tính công cộng, constraints không PII và chunks hợp lệ.
Không gửi raw query, địa chỉ riêng, label tự do, email/điện thoại, token/key hoặc prompt log thô.
PII/private address bị chặn trước geocoder; không coi regex đơn lẻ là đủ bảo đảm giảm dữ liệu.
TextModel wrapper tạo payload từ allowlist, không serialize toàn PlanRequest/PlanState.
Traces chỉ ghi decision/error codes, counters, latencies, model/artifact versions và IDs đã giảm dữ liệu.
Provider URL có key/query không ghi raw vào log; lỗi chỉ xuất message tiếng Việt theo contract.

Nguồn chính thức trong tài liệu được đọc **07/10/2026**; kiểm lại account/capability/license trước mốc demo.
Evidence đích: fake tests cho limits/403/429/timeout/mode/citation/injection và live smoke có ngày/vùng đã che secret.
Benchmark giữ cùng data snapshot giữa configurations, tách live theo [protocol](../evaluation/protocol-v1.md).
Xem [scope](../scope/mvp-v1.md), [ADR-002](../architecture/adr-002-planning-and-agent-design.md), [system design](../architecture/system-design-v1.md).


## Phụ lục SCRUM-52 · phạm vi kiểm thử riêng tư V-04

Trên PR #41, riêng bước PreferenceInterpreter có thể gửi câu mong muốn du lịch bằng tiếng Việt sau khi kiểm tra khi máy chủ bật cờ (`SE214_PREFERENCE_INTERPRETER=1`) và nhận `interpret_with_gemini=true`. Trên giao diện xem thử, thay cho thao tác tick checkbox, người dùng nhập ghi chú hợp lệ sẽ thấy thông báo rõ ngay dưới ô nhập rằng Gemini (Google) sẽ phân tích ghi chú khi lập kế hoạch, kèm tùy chọn **Chỉ xử lý trong VietRoute** để tắt gửi ra ngoài. Schema backend giữ mặc định `interpret_with_gemini=false`; không gửi khi chạy fixture, khi ghi chú trống/khoảng trắng, khi đang gõ phím, khi chọn xử lý cục bộ hoặc khi cờ máy chủ tắt. Ghi chú cũ từng chọn xử lý cục bộ không bị tự động gửi lại cho Gemini ở các lượt sửa lịch sau. Không dùng dữ liệu thật của người dùng trong kiểm thử. [Điều khoản Google](https://ai.google.dev/gemini-api/terms) nêu rõ gói miễn phí có thể dùng đầu vào, đầu ra để cải thiện sản phẩm và có người đánh giá. Không dùng nội dung cá nhân, nhạy cảm hoặc bí mật.

Máy chủ và client kiểm tra độ dài (tối đa 300 ký tự), chặn thông tin liên hệ (số điện thoại, email), liên kết URL, mẫu địa chỉ riêng trước khi gửi; máy chủ chuẩn hóa Unicode, giới hạn chữ số và đối chiếu từ vựng du lịch cùng tên điểm công cộng qua cổng đóng `public_note`. Nội dung ngoài phạm vi chỉ được xử lý cục bộ hoặc bị từ chối. Từ vựng là cổng kiểm tra dữ liệu. Diễn giải ý nghĩa do mô hình làm. Bộ lọc có thể bỏ sót ngữ cảnh nhạy cảm hoặc chặn nhầm cách diễn đạt mới. Không coi đây là bảo đảm ẩn danh. Chưa mở rộng quyền này ra bản release khi chưa hoàn tất rà soát V-04. Không ghi nguyên văn ghi chú vào log, lỗi, bằng chứng kiểm thử, truy vấn tìm điểm hay tệp JSON xuất. Có thể tắt hoàn toàn tính năng ở backend bằng `SE214_PREFERENCE_INTERPRETER=0`. Bổ sung kiểm thử với cụm từ riêng, số Unicode, prompt lạ, chỉ số không có thật và quota cạn.

Matrix chỉ nhận tọa độ công cộng trong tối đa 48 vị trí theo profile đã hỗ trợ. Mỗi ô có hướng, thiếu dữ liệu quay về Directions và không thay bằng 0. Chỉ lưu cache trong một yêu cầu. Phân biệt thời gian đã được kiểm tra với đường vẽ bổ sung. Giới hạn cơ bản và quota xem [ORS](https://openrouteservice.org/restrictions/). Xem [danh mục và nguồn](regional-catalog.md).
