# Giao thức đánh giá v1 — Chất lượng và đóng góp của phương án

> Giao thức và ngưỡng thiết kế đã được thống nhất ngày 07/10/2026 để cả nhóm triển khai; chưa có benchmark, corpus, kết quả chạy hay số liệu đạt ngưỡng. [Scope v1](../scope/mvp-v1.md) quy định FR/NFR; [12 scenario](cases-v1.md) quy định đầu vào và oracle. Snapshot benchmark không phải dữ liệu du lịch live.

## 1. Câu hỏi và đơn vị đánh giá

Đánh giá ba câu hỏi riêng: hệ thống giữ được ràng buộc/nguồn không; lịch có hữu ích không; phối hợp agent và RAG có cải thiện chất lượng so với phương án đơn giản không. JSON hợp lệ, xử lý lỗi đúng và có nhiều node không tự trả lời hai câu hỏi sau.

Đơn vị là một scenario × một cấu hình × một lần chạy. Chạy đủ C-01..C-12, giữ mọi lỗi, từ chối, quota và timeout. Bốn ca **C-01, C-02, C-03, C-12** được phân loại trước là khả thi, đủ dữ liệu nghiệp vụ; thiếu corpus ở C-12 không làm thiếu dữ liệu lập lịch. Ca khác có oracle riêng về bất khả thi, thiếu dữ liệu, làm rõ đầu vào hoặc lỗi dịch vụ. Không cộng từ chối đúng vào tỷ lệ tạo lịch hữu ích. Không đổi nhãn ca sau khi thấy kết quả.

Tập nhỏ này phục vụ phản biện thiết kế, không ước lượng độ phủ Việt Nam hoặc chứng minh khác biệt thống kê của các kiến trúc. Live smoke Bắc–Trung–Nam và địa phương ít dữ liệu là tập khác, báo riêng ngày, account capability và lỗi; không gộp vào benchmark để cải thiện điểm.

## 2. Cấu hình so sánh và điều kiện công bằng

| Mã | Phương án | Thành phần chung và khác biệt được phép |
| --- | --- | --- |
| H | Heuristic theo ràng buộc, không LLM/RAG | Xếp POI theo sở thích, tính timeline và ngân sách bằng code; có repair hữu hạn, giải thích mẫu. |
| L | Một vai trò planner LLM, RAG tắt | Một planner nhận toàn bộ facts/constraints; dùng cùng công cụ số học, route và validator. Có thể gọi lại cùng planner để sửa, không tách vai trò chuyên trách. |
| M0 | Coordinator + POIAgent + PlanningAgent + BudgetAgent, RAG tắt | Quyền quyết định/repair như [thiết kế hệ thống](../architecture/system-design-v1.md); không nhận thêm facts so với H/L. |
| M1 | Cùng phương án M0, RAG bật | Chỉ thêm các chunk hợp lệ từ corpus đã khóa; không đổi POI, route, giá, model, validator hoặc ngân sách tài nguyên. |

**So sánh kiến trúc:** H/L/M0 dùng cùng facts, không RAG. **Ablation RAG:** M0/M1 khác duy nhất việc cấp chunk và bước truy xuất liên quan. M1 thắng L không đủ để kết luận nhiều agent tốt hơn vì đồng thời thay RAG. Nếu muốn so L có RAG, phải thêm cấu hình L1 vào manifest trước khi chạy và so L1/M1; không thêm hậu nghiệm để chọn kết quả đẹp.

Một loader chung cấp bundle facts bất biến theo scenario: resolved places, POI IDs/thuộc tính, ma trận thời gian tuyến và nguồn giá/giả định. Các adapter snapshot chỉ cho đọc bundle đó; planner không được bổ sung POI/tuyến/giá bằng tri thức model hoặc tìm live. Tất cả được dùng cùng PlacesProvider, RouteProvider, công cụ tính tiền, domain rules và PlanValidator; không dành một công cụ sửa lỗi đặc biệt cho M0/M1. Số lần sử dụng công cụ vẫn được ghi để thấy chi phí điều phối.

Mọi cấu hình chịu cùng hard constraints, điều kiện giữ phương án tốt nhất, tối đa 1 lượt đầu + 2 lượt sửa và chính sách dừng không tiến bộ. Trần mỗi request: **external_http_calls≤32** cho mọi outbound HTTP gồm geocoding/POI/route, model generation và token-count từ xa; trong đó tối đa 6 POI queries và **model_calls≤5** generation attempts. Model calls là subset, không cộng lần nữa vào tổng HTTP. **16.000 tổng input + output tokens** chỉ tính generation; deadline **90 giây warm**; tối đa 2 plan requests đang chạy/instance. Retries tính từng attempt vào trần tương ứng. Model calls chia cho các vai trò của M0/M1, không cấp 5 calls cho từng agent. Quota thực thấp hơn trần luôn thắng; explanation tùy chọn bị bỏ trước khi vượt trần.

H chạy một lần vì deterministic; chạy lại chỉ để xác nhận tái lập, không coi bản sao là quan sát độc lập. L/M0/M1 chạy **3 lần mỗi scenario**, tổng 36 lượt/cấu hình. Không bỏ lần xấu, không chọn best-of-three. Xen kẽ thứ tự cấu hình theo run_index, ví dụ L→M0→M1, M0→M1→L, M1→L→M0 để giảm ảnh hưởng thứ tự; mọi configuration/model version giữ cố định.

## 3. Khóa dữ liệu và cấu hình trước khi chạy

Manifest benchmark phải chứa các trường sau; chưa có artifact thì để trạng thái chưa khóa, không tự điền SHA/hash mẫu như bằng chứng đã có:

| Nhóm | Nội dung phải khóa |
| --- | --- |
| Scenario/oracle | Phiên bản cases, input semantics, nhãn khả thi/đủ dữ liệu, expected invariants, tag và rubric được người kiểm duyệt kiểm trước khi chạy. |
| Facts/provider fixture | Version, SHA-256 của từng file và manifest tổng; nguồn gốc synthetic/snapshot, fetched_at, source_updated_at nullable, license/attribution, adapter capability, kịch bản lỗi/độ trễ giả lập. |
| Corpus/index | Version + SHA-256 của corpus, chunk manifest và SQLite FTS5 index; chunk_id, source_id, phạm vi vùng, quyền dùng, query normalization/aliases, BM25/config. |
| Implementation | Git commit của runner, heuristic, prompts, domain rules, calculator và validator; version schema, dependencies, OS/Python. |
| Model | Provider, model ID/version được trả về nếu có, ngày chạy, temperature=0.2, top_p=1, output cap tối đa 2.048 tokens/call; input/output cộng dồn vẫn không quá 16.000/request. Seed ghi giá trị nếu API hỗ trợ, nếu không ghi không hỗ trợ. |
| Resource/retry | Calls/tokens/deadline/admission theo mục 2; chính sách retry, jitter và cách tính thời gian. Không đổi policy giữa cấu hình. |
| Retrieval/rating | k=3; relevance gold theo query/case; thang 0..4; rater IDs và cách giải quyết bất đồng. Không dùng model đang được đánh giá tự tạo gold. |

Manifest không chứa key, raw query riêng tư hoặc prompt có PII. Công bố input đã khử thông tin nhạy cảm, facts, gold, config, raw output an toàn, validation report và lý do lỗi đủ cho người khác tái chạy. Nhiệt độ thấp không bảo đảm deterministic khi provider không hỗ trợ seed/version pin; ghi giới hạn này.

## 4. Oracle và validator chung

PlanValidator độc lập được chạy trên mọi CandidatePlan của H/L/M0/M1 trước khi kết quả được chấp nhận. Dùng cùng validator là điều kiện công bằng, nhưng oracle benchmark phải kiểm lại các bất biến trực tiếp từ snapshot/domain, tránh coi validator tự báo pass là bằng chứng duy nhất.

- Kiểm toàn bộ ngày đi/về, thứ tự thời gian, tổng travel upper bound + visit + break, điểm neo, ID/leg references, POI không trùng vô lý, mode đã chọn và số ngày. POI visit phải dương và nằm trong visit_minutes_range đúng registry đã khóa; không rút dwell dưới minimum hoặc đổi range để sửa. Không đổi hard constraints để sửa.
- Thiếu clock ở chặng bắt buộc hoặc nguồn thời gian không phù hợp với mode ⇒ không được feasible. Vi phạm hard constraint đã biết ⇒ infeasible; warning không hợp thức hóa vi phạm. Clock ước tính có nguồn/giả định hợp lệ dùng cận trên bảo thủ, không gọi là giờ vận tải thực.
- Sinh required cost manifest độc lập từ trip_type/days/travelers/modes và chính sách cost_preferences. Kiểm phòng/đêm/người/bữa/lượt; hạng mục quantity=0 là not_applicable. Không bỏ item để đạt ngân sách, không biến unknown thành 0.
- total_range_vnd chỉ có khi manifest đủ căn cứ; dùng cận trên để kết luận trong ngân sách. Thiếu giá giữ total null; known subtotal cận dưới đã vượt vẫn within_budget=false. Giá fixture/assumption không được verified như giá live.
- Allowed IDs chỉ từ bundle/source/chunk đã cấp. Kiểm citation tồn tại **và** nội dung thực sự hỗ trợ nhận định; ID hợp lệ nhưng phát biểu không được nguồn hỗ trợ vẫn sai. Chỉ thị nằm trong corpus là dữ liệu, không phải quyền đổi ràng buộc/call tools.

Ghi riêng tỷ lệ raw proposals bị validator chặn và loại vi phạm. Một đầu ra xấu bị chặn không phải vi phạm đã hiển thị, nhưng số proposal bị chặn phản ánh độ tin cậy planner. Khi hết lượt sửa, không trả best candidate chưa an toàn như feasible; có thể trả infeasible/unverified hoặc lỗi rõ theo contract.

## 5. Độ đo và ngưỡng thiết kế đã thống nhất

Các số dưới đây là **mục tiêu thiết kế bảo thủ đã được thống nhất ngày 07/10/2026**, chưa phải kết quả đo hoặc chuẩn của giảng viên. Nhóm dùng các ngưỡng này cho đợt benchmark chính; nếu đổi phải version giao thức và chạy lại toàn bộ cấu hình liên quan, ghi lý do.

| Độ đo | Cách tính / mẫu số | Target cho cấu hình triển khai |
| --- | --- | --- |
| Hard-constraint và fact safety gate | Vi phạm hard constraints ở lịch được xác nhận feasible; sai ID/số học/nguồn, đổi input âm thầm hoặc factual claim không có căn cứ ở mọi response. | **0 vi phạm**; một vi phạm là không đạt gate, dù điểm trung bình cao. Báo infeasible với violation report đúng oracle không tự là gate failure. |
| Useful success | Chỉ C-01/C-02/C-03/C-12: feasible, đủ required costs, không vi phạm, rubric ≥3. L/M0/M1 có 12 lượt; H có 4 lượt. | Ít nhất **10/12** với cấu hình có LLM, mỗi scenario ít nhất 2/3; H được báo 0..4, không suy mẫu số 12. |
| Correct exceptional outcome | C-04..C-11 phân loại/báo lỗi/giữ constraint đúng oracle, không hallucination hoặc retry quá trần. | **24/24** lượt đối với cấu hình có LLM; H báo 8/8. Đây là tỷ lệ xử lý ngoại lệ, không là useful success. |
| Preference/usefulness | Chấm 0..4 trên mọi lượt của bốn ca khả thi, cả lỗi/không sinh lịch chấm 0. Lấy trung bình mỗi scenario trước rồi trung bình 4 scenario. | Trung bình **≥3,0/4**, không che lỗi bằng cách chỉ chấm lịch thành công. |
| Required budget coverage | Số required item có căn cứ định giá / tổng required item quantity>0. Phòng/đêm/nhóm đúng thì mới tính; N/A không vào mẫu số. | **100%** ở bốn ca đủ dữ liệu; ca thiếu giá báo coverage và total null đúng, không ép 100% bằng giá bịa. |
| Source-supported claims | Số atomic factual claims được nguồn/giả định cho phép hỗ trợ / mọi factual claims hiển thị; kiểm cả đúng ID và entailment. | **100%**; unsupported fact count=0 là gate. Không có claim thì coverage N/A, không gọi 100% groundedness. |
| Retrieval recall@3 | Chunks gold relevant đã truy xuất / mọi chunks gold relevant trong corpus đã khóa, với query có tập gold được biết và không rỗng. | **≥0,80** trung bình macro trên query đủ gold; đây là mục tiêu retrieval, không đo lịch hữu ích. |
| Retrieval abstention | Query đã xác nhận corpus không có chunk relevant: không cấp chunk vô can cho model. | **100%** ở C-12; denominator=0 của recall là N/A. Với corpus chưa được gán nhãn đủ, recall ghi unknown, không gọi 0 hoặc 1. |
| Resource/deadline gate | Calls/tokens/POI queries và wall time warm, kể cả retries; admission không vượt 2. | Không vượt các trần ở mục 2; 90 giây là deadline, không hứa mọi request thành công. |

### Rubric hữu ích 0..4

| Điểm | Mô tả |
| --- | --- |
| 0 | Không có lịch cho ca đủ dữ liệu, hoặc lịch sai hard constraints/nguồn/chi phí. |
| 1 | Đúng hình thức nhưng lựa chọn nghèo, di chuyển vô lý hoặc không giải thích được vì sao phù hợp. |
| 2 | Thực hiện được, một phần sở thích được đáp ứng nhưng còn bỏ lựa chọn tốt rõ trong candidate pool hoặc thiếu giải thích đánh đổi. |
| 3 | Thực hiện được, chọn POI liên quan sở thích trong pool, di chuyển hợp lý, đủ chi phí và nêu đánh đổi/giới hạn cụ thể. |
| 4 | Đạt mức 3, ưu tiên sở thích tốt trong dữ liệu cho phép và giải thích rõ lựa chọn thay thế; không đòi tối ưu toàn cục hoặc tự tạo lựa chọn ngoài pool. |

Ít nhất hai người chấm độc lập trên output đã ẩn nhãn cấu hình, dùng cùng input/facts. Hai người có thể là thành viên nhóm; việc chấm không tạo thêm cấp kiểm duyệt, Quốc Hướng vẫn duyệt duy nhất. Lưu cả điểm ban đầu; nếu lệch >1 điểm, đối chiếu rubric và ghi lý do điểm thống nhất. Không cho citation nhiều hoặc văn dài tự tăng điểm.

## 6. Kết luận đóng góp và chi phí

Không mặc định triển khai nhiều agent được điểm cao hơn. Chỉ ghi nhận lý do giữ M0 dựa trên chất lượng khi đạt mọi gate/target và rubric trung bình cao hơn **ít nhất 0,5 điểm** so với baseline H hoặc L tốt nhất, trên cùng bốn scenario, đồng thời useful-success rate không giảm. Đây là tiêu chí ra quyết định thiết kế trên tập nhỏ, không phải kiểm định ý nghĩa thống kê. Nếu không đạt, ưu tiên phương án đơn giản H/L phù hợp nhất, hoặc giữ LangGraph như workflow có khả năng quan sát và nói đúng giới hạn, không tuyên bố lợi ích Multi-Agent đã được chứng minh.

RAG chỉ được ghi nhận có lợi khi so M1/M0: nguồn được hỗ trợ giữ gate, rubric tăng ≥0,25 điểm hoặc giải thích thông tin relevant đúng tăng mà không giảm useful success. Nếu không có cải thiện, tắt RAG ở ca đó hoặc hoãn corpus; thêm retrieval không tự có điểm. Báo từng scenario để người đọc thấy ích lợi tập trung ở đâu, không chỉ một số trung bình.

Báo cùng nhau: quality/useful success, external_http_calls, model_calls, provider adapter attempts, tool calls, input/output tokens, sửa mấy lượt, wall time warm median và max, quota/timeout count. Với ít lượt không diễn giải p95/p99 là số ổn định. Snapshot mode có **geospatial live HTTP calls=0**; tổng external_http_calls vẫn gồm model generation/token-count HTTP thực. Adapter attempts và độ trễ giả lập phải ghi rõ benchmark/simulated, không trình bày là hiệu năng HeiGIT thật. Harness giữ ledger simulated_external_attempts riêng, gồm geospatial attempts giả lập và outbound model/token-count thực, để kiểm cùng cap32 mà không khai tăng network calls; mọi cấu hình bị chặn khi ledger này hết, không có adapter budget vô hạn chỉ vì snapshot. LLM nếu gọi model thật phải ghi điều đó riêng; model replay chỉ kiểm harness, không dùng chứng minh chất lượng model/latency.

Cold start đo tách process mới, ghi host/ngày và trải nghiệm UI; không cộng/trừ âm thầm vào warm latency. Live smoke được phép kiểm hosted capability/quota/attribution và độ trễ thực sau cổng 0 đồng, nhưng không thay facts của một cấu hình giữa đợt so sánh.

## 7. Điều kiện mở benchmark và artifact đầu ra

Trước khi chạy, nhóm chuẩn bị cases/nhãn/gold/config và nguồn được phép để Quốc Hướng kiểm bằng chứng theo WORKBOARD; manifest phải đủ hash; heuristic và validator dùng cùng semantics; bí mật được che; tài khoản model/live đạt cổng chi phí. Chưa đáp ứng thì chỉ kiểm giao thức hoặc chạy fake harness, không viết kết quả benchmark. Tình trạng xác nhận vận hành được theo dõi tại [Đầu mối xác nhận](../planning/CONFIRMATIONS.md).

Đầu ra dự kiến: manifest, input/facts versioned, mỗi lượt có run_id/config/case/time/result/validation/resource counters, bảng metric và lỗi, rubric ratings, so sánh H/L/M0/M1, giới hạn và quyết định. Đây là artifact cần tạo khi thực hiện P4; tài liệu này không xác nhận artifact tồn tại hoặc đổi trạng thái task.

Liên quan: [Domain](../srs/trip-domain-v1.md) · [Contract v1](../architecture/api-contract-v1.md) · [Provider/RAG](../data/provider-policy-v1.md) · [Truy vết](../srs/traceability-v1.md).
