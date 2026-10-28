> **Lịch sử tại commit 7490b1c, trước khi giao issue Sprint 2 ngày 28/10/2026.** Không dùng bảng dưới để giao việc hiện hành. Xem [Sprint 2](SPRINT_02.md) và [WORKBOARD](WORKBOARD.md). Các trạng thái cũ được giữ để đối chiếu.

# SE214 — Bảng triển khai và giao việc (project + seminar)

> Khởi tạo 04/10/2026; đồng bộ tài liệu **14/10/2026**, giữ phân công và trạng thái theo bản **13/10/2026**. Ngày bắt đầu kế hoạch là **13/10/2026** theo quyết định mới nhất của Quốc Hướng. Phân công: **Frontend — Quang Huy + Thu An; Backend — Quốc Hướng + Đức Huy + Nguyễn Huy + Khánh Hưng**. Giữ 26 ID toàn kế hoạch: 22 task S/P ở đây và 4 task G tại [CONFIRMATIONS](CONFIRMATIONS.md). File và lịch dự kiến không chứng minh thành viên đã nhận việc hoặc hoàn thành.

**Nguồn triển khai:** [MVP v1](../scope/mvp-v1.md) đã thống nhất 07/10 → [domain](../srs/trip-domain-v1.md) → [API contract v1](../architecture/api-contract-v1.md), đích `/api/v2`. Mã hiện tại vẫn là spike `/api/v1`; v0 dùng cho đối chiếu mã/migration. P0/P1 bên dưới là tiếp nhận, kiểm khoảng cách và triển khai v1, không viết lại thiết kế đã thống nhất. Phân công hiện hành chỉ giao **Sprint 1 — 13–20/10** tại [Sprint 1](SPRINT_01.md), [bản Word tuần này](SPRINT_TUAN_13_20_10_2026.docx) và [tin ngắn gửi kèm](SPRINT_01_KICKOFF.md). [Bản Word toàn kỳ cũ](PHAN_CONG_SE214_20261013.docx) được giữ để tham khảo; bản tuần này được ưu tiên cho Sprint 1. Việc các tuần sau sẽ tính tiếp sau sprint này.

## Vai trò, tải và cách theo dõi

- Quốc Hướng là trưởng nhóm. Mỗi task có một Owner, tự kiểm phần mình và bàn giao đầu ra cùng cách xem/chạy, bằng chứng và phần còn thiếu; thành viên trao đổi trực tiếp khi bàn giao interface.
- Dự kiến **10–12 giờ/người/tuần**, gồm seminar, đọc tài liệu, code/test, bàn giao và sửa sau trao đổi. Đây là căn cứ phân tải; G-02 giữ xác nhận capacity thực tế từng người.
- Sprint 1: Đức Huy, Nguyễn Huy, Khánh Hưng chuẩn bị **nội dung lý thuyết để lên slide**; Hướng làm phần còn lại, **thiết kế và ghép slide**, demo/dự phòng, diễn tập và hoàn thiện bản trình bày. Quang Huy, Thu An làm prototype/mock frontend v1 có nhãn, tự kiểm flow/khớp UI và bàn giao. Phân công đồ án sau seminar sẽ chốt sau sprint này.
- Kiểm thử, dữ liệu/AI và triển khai thuộc Frontend/Backend tương ứng. Chưa có đầu bài thực hành hiện hành nên chưa tạo task/deadline lab từ đề cương 2023.
- Phạm vi v1: địa danh bất kỳ tại Việt Nam, 1–5 ngày, 1–10 người, ngân sách cả nhóm; một chiều/khứ hồi và phương tiện liên tỉnh/nội vùng riêng. Bộ ca đánh giá không giới hạn địa danh sản phẩm.
- `Chưa nhận`: chưa xác nhận nhận việc; `Đang làm`: đã nhận và thực hiện; `Chờ duyệt`: đầu ra chính sẵn sàng; `Xong`: tiêu chí đầu ra đã đạt và có bằng chứng; `Chặn`: thiếu thông tin/quyền bên ngoài. Giữ trạng thái hiện có khi cập nhật kế hoạch.
- Quy ước Git: nhánh task và PR về `develop`, kèm ID/đầu ra/cách kiểm; `main` nhận bản đã review. CI online/live/deploy theo điều kiện G-03/G-04; fixture/local tiến hành trước. [CONFIRMATIONS](CONFIRMATIONS.md) là nơi duy nhất theo dõi deadline chính thức, capacity, quyền repo và tài khoản dịch vụ.

## Lịch triển khai

Sprint 1 là chặng đang giao việc. Lịch Sprint 2–5 và các điểm kiểm P0/P1 được giữ như **khung tham khảo cũ, chưa giao việc cho các tuần sau**; Quốc Hướng sẽ lập tiếp sau Sprint 1. Các mốc seminar dự kiến 20/10, đóng băng tính năng 10/12 và báo cáo/vấn đáp khoảng 15/12 vẫn giữ nguyên.

| Sprint | Thời gian | Đầu ra qua mốc |
| --- | --- | --- |
| 1 | **13–20/10** | Seminar sẵn sàng, diễn tập 18/10, kiểm bản sẵn sàng 19/10; frontend có prototype/mock v1 ngày 17/10. Seminar **20/10 dự kiến**. |
| 2 — P2 | **21/10–03/11** | Khép tiếp nhận P0/P1; frontend→API→POI→Planning→Budget→validator→kết quả/sửa bằng fixture tái lập. Chuẩn bị facts/oracle đánh giá; live smoke khi G-04 đạt. |
| 3 — P3 | **04–17/11** | MVP v1, guardrails và E2E; khóa cases/facts/corpus/gold/config/manifest trước benchmark. |
| 4 — P4 | **18/11–01/12** | Đánh giá theo protocol, giữ ca lỗi, sửa và regression; live smoke/host portability báo riêng. |
| 5 — P5 | **02–10/12** | Báo cáo, bàn giao, vấn đáp/demo; **đóng băng tính năng 10/12**. |
| Dự phòng | **11–15/12** | Sửa lỗi thiết yếu, kiểm gói nộp và diễn tập cuối; đồ án **khoảng 15/12 dự kiến**. |

20/10 và khoảng 15/12 chưa là hạn được giảng viên xác nhận. G-01 cập nhật khi có thông báo. Ngày 23/24/26/29/10 tiếp tục là điểm kiểm P0/P1, không chặn frontend đọc contract v1 ngay từ sprint 1.

## Sprint 1 — phần việc và tài liệu của đủ sáu người

| Owner | Mảng | ID | Đầu ra và cách đọc |
| --- | --- | --- | --- |
| **Quốc Hướng — trưởng nhóm** | Backend | S-01/S-02/S-07/S-08/S-09/S-10; G-01–G-03 | Chốt outline/phân vai, viết nội dung còn lại, thiết kế và ghép slide 15/10, demo và dự phòng 16/10; diễn tập 18/10, hoàn thiện bản trình bày 19/10. Đọc outline/theory/demo README và tổng quan v1. |
| **Đức Huy** | Backend | S-03 | Lý thuyết testing: verification/validation, cấp/mục đích test, regression, phân vùng/biên. Đọc outline phần 1→theory phần 1→nguồn tương ứng; bàn giao nội dung slide, bảng ít nhất 5 ca input/expected/rủi ro, ghi chú nói và trích dẫn. |
| **Nguyễn Huy** | Backend | S-04 | Lý thuyết maintenance/refactor: các loại bảo trì, tác động/quy trình thay đổi và refactor giữ hành vi. Đọc outline phần 3→theory phần 3→nguồn tương ứng; bàn giao nội dung slide, ví dụ trước/sau, ghi chú nói và trích dẫn. |
| **Khánh Hưng** | Backend | S-05/S-06 | Lý thuyết automation/CI và chất lượng/độ đo: AAA, test doubles/pyramid/flaky test; CI/delivery/deployment; Clean Code/smell/debt/coverage. Đọc outline phần 2/4→theory phần 2/4→nguồn tương ứng; bàn giao nội dung slide, ví dụ, ghi chú nói và trích dẫn. |
| **Quang Huy** | Frontend | P1-06 | Figma mobile/desktop, component form/lịch/chi phí/nguồn; nháp 17/10. Đọc scope v1→domain phần đầu vào/trạng thái/chi phí→contract response; nhận flow của Thu An. |
| **Thu An** | Frontend | P0-03 | Flow nhập→xem→sửa, validation và mock request/response/lỗi; nháp 17/10. Đọc scope v1→domain→contract request/response/error và [brief P0-03](../clarifying_md/Thu_An_Sprint1.md); bàn giao bảng trường/trạng thái, ít nhất 2 request và 4 tình huống phản hồi/mock cho Quang Huy. |

Ba owner lý thuyết gửi dàn ý **13/10**, nội dung nháp **14/10**, bản sẵn sàng để Hướng đưa vào slide **15/10**; mỗi phần có ý chính, ví dụ ngắn tự viết, ghi chú nói và nguồn đã đọc. Dự kiến mỗi người khoảng 4–5 slide nội dung, Hướng cân lại khi ghép. Hướng nhận góp ý/sửa **16–17/10**; ba người tập trình bày phần mình và sửa sau diễn tập, không nhận chạy demo, Actions hoặc ghép deck.

Frontend chỉ làm nháp tuần này: **17/10** bàn giao nháp, **18/10** Quang Huy/Thu An tự kiểm flow và khớp UI, **19/10** sửa và bàn giao nháp cuối sprint. Tách `status` khỏi `feasibility`, ngân sách cả nhóm và phương tiện intercity/local. Mock dùng contract v1 và nhãn dữ liệu giả lập; API v2 vẫn là thiết kế đích. Quang và An trao đổi flow/component/request-response trong sprint; chưa giao tích hợp API live hoặc deploy.

## Seminar — hạn nội bộ từ 13/10

| ID | Owner | Hạn nội bộ | Đầu ra và điều kiện kiểm | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| S-01 | Quốc Hướng | 13/10 | Outline/phân vai nháp: 5 phần 9+8+7+5+1 phút, tổng 30 phút theo yêu cầu trưởng nhóm; hỏi đáp riêng. Nội dung Testing and Maintenance, điều chỉnh theo thông báo thật. | G-01 cho quy định chính thức; draft làm ngay | Chưa nhận |
| S-02 | Quốc Hướng | 13/10 | Tiếp nhận và chuẩn bị demo chung: lệnh cài/chạy, suite xanh, ca fail→fix tái hiện; lưu bằng chứng trên máy trình bày. | G-03 chỉ cho CI online nếu cần | Chưa nhận |
| S-03 | Đức Huy | 14/10 nháp; 15/10 bàn giao | Lý thuyết verification/validation, unit/integration/E2E/regression, phân vùng/biên; ý chính cho khoảng 4–5 slide, bảng ít nhất 5 ca test tự viết gồm input/expected/rủi ro, ghi chú nói và nguồn đã đọc. | S-01; đọc nguồn và soạn song song với demo | Chưa nhận |
| S-04 | Nguyễn Huy | 14/10 nháp; 15/10 bàn giao | Lý thuyết các loại bảo trì, impact/change process, refactor giữ hành vi; ý chính cho khoảng 4–5 slide, ví dụ trước/sau, ghi chú nói và nguồn đã đọc. | S-01; đọc nguồn và soạn song song với demo | Chưa nhận |
| S-05 | Khánh Hưng | 14/10 nháp; 15/10 bàn giao | Lý thuyết AAA/test doubles/pyramid/flaky test; phân biệt CI/delivery/deployment bằng ví dụ hoặc sơ đồ. Bàn giao cùng S-06; không yêu cầu chạy demo/Actions. | S-01; phối hợp S-06 | Chưa nhận |
| S-06 | Khánh Hưng | 14/10 nháp; 15/10 bàn giao | Lý thuyết Clean Code/smell/debt/statement-branch coverage/độ ổn định; nguồn và giới hạn diễn giải số đo. Cùng S-05 khoảng 4–5 slide, ghi chú nói và ví dụ tự viết có nhãn. | S-01/S-05; đọc nguồn phần mình | Chưa nhận |
| S-07 | Quốc Hướng | 15/10 | Nội dung còn lại, thiết kế và ghép slide nháp đủ phần nói, thống nhất hình/copy/credit; tiếp nhận lý thuyết từ ba owner. Báo cáo riêng chỉ khi có yêu cầu giảng viên. | S-03–S-06 | Chưa nhận |
| S-08 | Quốc Hướng | 16/10 | Kịch bản fail→fix→pass và dự phòng offline của chính demo S-02; kiểm tái chạy trên máy trình bày. | S-02 | Chưa nhận |
| S-09 | Quốc Hướng | 18/10 | Bốn người diễn tập 30 phút có thao tác/chuyển người; ghi thời gian/lỗi/việc sửa. Hai frontend không có lượt nói seminar. | S-07/S-08 | Chưa nhận |
| S-10 | Quốc Hướng | 19/10 | File mở được, bản sẵn sàng; chỉ nộp theo hạn/định dạng thật và lưu bằng chứng sau nộp. | S-09; G-01 cho nộp chính thức | Chưa nhận |

## P0/P1 — khung cũ để lập kế hoạch sau sprint này

Giữ ID, owner và mốc kiểm cũ để đối chiếu. **Tuần này chỉ giao bản nháp P0-03/P1-06 ngày 17/10**; phần đầy đủ ngày 23/24/26/29/10 sẽ được lập lại sau Sprint 1. Bảng dưới chưa là giao việc các tuần sau.

| ID | Mảng | Owner | Hạn nội bộ | Đầu ra và điều kiện kiểm | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| P0-01 | Backend | Quốc Hướng | 23/10 | Tiếp nhận scope/domain v1, ghi khoảng cách spike→MVP và thứ tự triển khai; đối chiếu 5 US/11 FR/7 NFR. | Scope v1; G-02 | Chưa nhận |
| P0-02 | Backend | Đức Huy | 24/10 | Tiếp nhận domain timeline, anchors/legs/locked dwell/break, 1–5 ngày và mode; ít nhất 3 ví dụ tính tay cho test/oracle. | Domain/contract v1 | Chưa nhận |
| P0-03 | Frontend | Thu An | 17/10 nháp; 19/10 hoàn thành | Đặc tả flow/validation/UI states & fixtures chuẩn contract v1. Bàn giao: PR #3, [frontend-spec-v1.md](../architecture/frontend-spec-v1.md), [THU_AN_SPRINT_01_DELIVERABLE.md](./THU_AN_SPRINT_01_DELIVERABLE.md), 13 fixtures tại `frontend/src/fixtures/`. | Scope/domain/contract v1; phối hợp P1-06 | **Hoàn thành (19/10)** |
| P0-04 | Backend | Khánh Hưng | 24/10 | Required cost manifest, quantity/unit/ranges theo người/phòng/đêm/bữa; ví dụ missing≠zero, tổng null khi thiếu và upper-budget policy. | Domain/contract v1 | Chưa nhận |
| P0-05 | Backend | Quốc Hướng | 24/10 | Đối chiếu provider policy v1, danh mục nguồn/giấy phép/provenance/freshness; bàn giao nguồn hợp lệ cho POI và RAG nhỏ. Tham khảo đầu vào: [source-inventory-v0.md](../data/source-inventory-v0.md) (Thu An, 19/10). | Provider policy v1 | Chưa nhận |
| P1-01 | Backend | Quốc Hướng | 26/10 | Kiểm ranh giới API/graph/ports/validator và kế hoạch migration `/api/v2` theo ADR/contract đã có; đồng bộ các owner, Mermaid cần thiết. | P0-01/P0-03/P0-04/P0-05; system design v1 | Chưa nhận |
| P1-02 | Backend | Quốc Hướng | 29/10 | Coordinator nối POI/Planning/Budget/validator qua fixture; trace state/repair, độc lập kiểm ID/nguồn; kiểm tiếp nhận trước luồng đủ P2. Tham khảo đầu vào: [agent-handoff-v0.md](../architecture/agent-handoff-v0.md) (Thu An, 19/10). | P1-01; đầu ra P1-03/P1-04/P0-04 | Chưa nhận |
| P1-03 | Backend | Nguyễn Huy | 29/10 | Ports/provider geocode/POI/route/TextModel; POI shortlist có provenance, registry/evidence, fake contract test; live sau G-04. | P1-07; contract/provider policy v1 | Chưa nhận |
| P1-04 | Backend | Đức Huy | 29/10 | Heuristic Planning và kiểm timeline: anchors/legs/visit ranges/break/constraints; unit/contract test và oracle tính tay, không cần API live. | P0-02; P1-01 | Chưa nhận |
| P1-05 | Backend | Khánh Hưng | 29/10 | Một tài liệu hợp lệ, index SQLite FTS5/BM25 nhỏ, truy xuất/citation và ca rỗng. Ưu tiên Budget trên đường găng P2, giữ corpus tối thiểu. | P0-05; cân với P0-04/Budget | Chưa nhận |
| P1-06 | Frontend | Quang Huy | 17/10 nháp; 19/10 hoàn thành | Figma/component mobile/desktop theo v1, copy tiếng Việt, nguồn/giả định và UI states; quyền xem/cách chạy/build, bàn giao cho An. Bàn giao: [QUANG_HUY_SPRINT_01_DELIVERABLE.md](./QUANG_HUY_SPRINT_01_DELIVERABLE.md), `bun run build` exit code 0, 7 components React. | Flow P0-03 nháp; contract v1 ngay từ sprint 1 | **Hoàn thành (19/10)** |
| P1-07 | Backend | Nguyễn Huy | 29/10 | Schema/API v2 capabilities/search/plans/error, local/Docker/config, API bàn giao An; giữ hành vi spike v1 khi migration; CI/deploy theo cổng. | P1-01; G-03/G-04 cho online | Chưa nhận |

## Sprint 2–5 — khung tham khảo cũ, chưa giao việc

Các đầu ra dưới đây lưu phương án toàn kỳ đã bàn trước đây. Quốc Hướng sẽ tính tiếp sau Sprint 1; thành viên hiện chỉ thực hiện phần 13–20/10 trong bản Word tuần này.

| Owner | Mảng | Sprint 2 — P2 | Sprint 3 — P3 | Sprint 4 — P4 | Sprint 5 — P5 |
| --- | --- | --- | --- | --- | --- |
| **Quốc Hướng** | Backend | Gap v1/spike, nối Coordinator→POI→Planning→Budget→validator, fixture xuyên suốt và trace repair. | Validator chung; ledger HTTP/model/tokens/deadline; tối đa 2 repair, dừng không tiến bộ, giữ best-safe; runner H/L/M0/M1. | Khóa manifest/oracle trước chạy; điều phối benchmark, tổng hợp gate/kết quả/giới hạn, quyết định kiến trúc. | Tổng hợp báo cáo scope/kiến trúc/điều phối/kết luận; tổng hợp bàn giao và demo/vấn đáp. |
| **Đức Huy** | Backend | Heuristic anchors đi/về/lưu trú, dwell/break/travel cap; tests tính tay và oracle timeline. | Một chiều/khứ hồi 1–5 ngày, dữ liệu thiếu; repair giữ hard constraints/dwell minimum; cấu hình H và planner L trên facts chung. | Kiểm timeline độc lập với validator tự báo; Planning/repair/proposal bị chặn; sửa và regression. | Viết Planning/heuristic/time validator; bàn giao fixtures/lệnh test và giải thích quyết định. |
| **Nguyễn Huy** | Backend | API v2/schema/capabilities/search/error; geocode/POI/route shortlist có provenance; fake tests và endpoint bàn giao An. | Bounded search/dedup/capability, timeout/retry/admission; Docker/CI/Free deploy; snapshot facts và lỗi provider. | Quota/deadline/admission/counters/log an toàn; live smoke riêng, cold/warm và chuyển host. | Viết API/provider/POI/CI/deploy; bàn giao config che key, lệnh chạy/local fallback. |
| **Quang Huy** | Frontend | Timeline stops/legs, chi phí nhóm/nguồn/giả định; component fixtures v1, build local và bàn giao An. | Responsive/accessibility; partial/no_data/infeasible/unverified, tổng null/khoản thiếu; deploy Free khi đạt cổng. | UI 12 ca/ảnh kiểm; thay API URL; chấm rubric độc lập trên output ẩn cấu hình. | Viết Figma/UI/build/deploy; bàn giao quyền xem/source/ảnh demo, luyện giải thích trạng thái. |
| **Thu An** | Frontend | Client v2/capabilities/search; tạo/sửa bằng full request, giữ kết quả cũ khi lỗi; validation/client tests. | Lỗi 422/429/503/504, cancel/stale response; E2E thành công/thiếu/lỗi/replan; nhãn fixture. | E2E 12 ca, quota/timeout/cold start và giữ kết quả cũ; chấm rubric độc lập, lưu điểm ban đầu/lý do thống nhất. | Viết flow/API integration/E2E; bàn giao lệnh chạy, demo và xử lý lỗi người dùng. |
| **Khánh Hưng** | Backend | Budget manifest/calc quantity/unit/ranges, missing-vs-zero; test group/room/night/meal; đóng gói RAG FTS5 tối thiểu. | Budget repair/upper-budget; không bỏ nghĩa vụ chi phí; RAG normalization/BM25/citation/abstention; cost fixtures/retrieval gold. | Budget coverage/source-supported claims/recall/abstention; M0/M1 cùng facts; sửa và regression, giữ corpus khóa. | Viết Budget/RAG/công thức/giả định/license; bàn giao corpus/index/test/evidence, chuẩn hóa trích dẫn. |

## Đánh giá, nghiệm thu và bàn giao

Các nội dung đánh giá toàn kỳ dưới đây là yêu cầu thiết kế/khung tham khảo, chưa giao thực hiện trong sprint tuần này.

- Chuẩn bị fixtures, expected invariants/oracle từ **Sprint 2**; cuối **Sprint 3** khóa cases/facts/corpus/gold/model/config/manifest trước benchmark. Theo [12 cases](../evaluation/cases-v1.md), [protocol](../evaluation/protocol-v1.md) và [traceability](../srs/traceability-v1.md), giữ cùng facts/calculator/validator cho H/L/M0/M1.
- Sprint 4: H chạy 12 ca một lần; L/M0/M1 mỗi cấu hình 12 ca × 3 = **120 lượt danh nghĩa tổng cộng**. Giữ mọi lỗi/quota/timeout; useful success chỉ trên các ca đủ dữ liệu theo protocol. Quang Huy và Thu An chấm độc lập ẩn cấu hình. Live smoke báo riêng.
- Giới hạn v1: tổng HTTP≤32 gồm model/token-count/retries; model generation≤5 là tập con, tokens≤16.000; warm deadline 90 giây, tối đa 2 plan đồng thời; ≤6 POI queries, tối đa 2 repair, quota thực thấp hơn thắng. Owner kiểm counters không reset khi repair.
- Coverage: Hướng FR-05/07 và NFR-03/06; Đức Huy FR-04/05; Nguyễn Huy FR-01/02/03/11 và V-01/02/03/04; Hưng FR-06/09; Quang Huy/Thu An FR-01/02/08/10/11 và UI/E2E; cả nhóm cung cấp bằng chứng NFR-05/07. Đối chiếu V-01–V-06 ngoài benchmark về tài khoản, host, provider, privacy, DI/resource và tái lập; các ID này không tạo bảng trạng thái thứ hai.
- Owner bàn giao đầu ra chính cùng lệnh/cách kiểm và kết quả thật cho Hướng; code có test phù hợp, tài liệu có nguồn/giả định. Fixture/estimate/live phân biệt rõ. Chưa có bằng chứng thì giữ trạng thái phù hợp; ngày kế hoạch không tự đóng task.
- Tiếp tục triển khai local/fake khi chờ tài khoản; live/deploy/CI online theo CONFIRMATIONS. Mỗi người viết báo cáo phần mình và luyện vấn đáp; từ 11/12 ưu tiên sửa thiết yếu và kiểm gói nộp.

## Nhật ký bằng chứng khởi tạo — snapshot lịch sử 04/10/2026

| Hạng mục | Bằng chứng đã có trong working tree | Chưa được phép kết luận |
| --- | --- | --- |
| P0/P1 tài liệu | [Phạm vi MVP](../scope/mvp-v0.md), [ADR-001](../architecture/adr-001-zero-cost-portable.md), [API contract v0](../architecture/api-contract-v0.md) là bản nháp có thể review. | Chưa có chữ ký/duyệt của cả nhóm, chưa có kết quả HeiGIT/Gemini live. |
| Backend P1 spike | [`backend/README.md`](../../backend/README.md) và mã FastAPI/Pydantic/LangGraph có fixture dev/test; Python 3.13 local **19 tests passed**, Ruff lint và format check pass. Mặc định live trả `503` vì chưa có adapter thật. | Chưa có HeiGIT/Gemini/RAG/replan/UI; Docker daemon trên máy khởi tạo chưa chạy nên chưa build image. Owner ở snapshot 04/10 là Khánh Hưng; snapshot 06/10 chuyển nền backend sang Quang Huy, graph sang Thu An. **Đây là phân công lịch sử**: từ 11/10 P1-07 thuộc Nguyễn Huy, P1-02 thuộc Hướng theo bảng hiện hành; trạng thái vẫn chờ nhận việc và Hướng duyệt. |
| Seminar S1 | Repo `seminar/` riêng đã có `outline.md`, `demo/` và workflow ở gốc repo. Trên máy khởi tạo: `python -m pytest -q` trong `seminar/demo` cho **11 passed**; chạy riêng `examples/bug_reproduction.py` cho **1 failed có chủ đích**. | Chưa có slide/báo cáo nộp, chưa chạy trên máy thứ hai, chưa có GitHub Actions run online; owner và người duyệt cuối chưa xác nhận. |
| Hai repo GitHub | Tại snapshot 04/10, `project/` và `seminar/` có remote, `main`/`develop` và đều **private**; thay đổi lúc đó còn ở local. Ngày 05/10 các bản nháp đã được push lên `develop`, có draft PR sang `main`. | Không suy CI đạt, các task đã được owner nhận hoặc cả nhóm đã đọc được tài liệu. Cần G-03 kiểm quyền và quota/spending limit private Actions trước khi chạy. |
| Dữ liệu/triển khai | Chưa thấy key/cấu hình provider trong repo; Docker CLI có nhưng daemon trên máy khởi tạo chưa chạy. | Không tuyên bố demo live, deploy, độ phủ toàn quốc hay điều kiện 0đ của tài khoản đã được xác minh. |

Khi owner nhận việc hoặc Hướng xác nhận kết quả, ghi ngày, link PR/run/biên bản vào đúng task; không xóa các giới hạn đã quan sát để làm đẹp tiến độ.

## Đối chiếu tài liệu và mã cục bộ — 14/10/2026

- [Word tuần 13–20/10](SPRINT_TUAN_13_20_10_2026.docx) và [PDF 6 trang](SPRINT_TUAN_13_20_10_2026.pdf) cùng phân công hiện hành. Đồng bộ S-03 với bảng ít nhất 5 ca test; P0-03 với ít nhất 2 request một chiều/khứ hồi và 4 tình huống phản hồi/mock. [Brief Thu An](../clarifying_md/Thu_An_Sprint1.md) giải thích gói bàn giao. Hai task giữ trạng thái `Chưa nhận` cho đến khi có xác nhận/bằng chứng.
- Đọc [`backend/app/main.py`](../../backend/app/main.py) thấy `/healthz` và hai endpoint `/api/v1`; [`planning_graph.py`](../../backend/app/agents/planning_graph.py) vẫn nối 4 node một lượt. `frontend/` hiện chỉ có `.gitkeep` trong các thư mục con, `seminar/slides/` chỉ có `.gitkeep`. Đây là bằng chứng cục bộ về phần nền, chưa xác nhận API v2, frontend MVP hoặc slide hoàn chỉnh.
- Local HEAD đồ án `a5e68bd`, seminar `a669abe`; các thiết kế v1 và nhiều thay đổi tài liệu hiện còn trong working tree. Bản local cần được chia sẻ đúng phiên bản khi giao việc; trạng thái GitHub, lời mời và CI được đối chiếu riêng tại CONFIRMATIONS. Lượt rà soát này chỉ đọc tài liệu/mã, không chạy test/build hoặc kiểm remote; các số test lịch sử ở trên giữ nguyên ngày kiểm ban đầu.
