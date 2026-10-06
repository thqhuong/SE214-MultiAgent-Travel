# SE214 — Bảng triển khai và giao việc (project + seminar)

> Khởi tạo 04/10/2026; **Quốc Hướng chốt phân công 4 người seminar / 2 người đồ án ngày 06/10/2026**. Phân công đã được trưởng nhóm quyết định; trạng thái nhận việc vẫn chờ từng thành viên phản hồi. Bảng trong repo `project/` là nguồn phân công/trạng thái chung cho cả đồ án và seminar; các bản nháp do AI dựng chưa phải bằng chứng nhóm đã hoàn thành. Mốc 20/10 (seminar) và khoảng 15/12 (đồ án) chỉ là giả định nội bộ cho đến khi có thông báo hiện hành của giảng viên.

**Bắt đầu ngay tối 06/10:** xem [Sprint 1 — 06–18/10](SPRINT_01.md) để biết đầu ra đầu tiên của từng người và tiêu chí review; [tin nhắn phổ biến nhóm](SPRINT_01_KICKOFF.md) để Hướng gửi sau khi kiểm. Kế hoạch giữ nguyên Owner/ID bên dưới, không tự đổi trạng thái nhận việc hoặc hoàn thành. Ngày 19/10 là bước kiểm seminar sẵn sàng sau sprint.

## Bản thiết kế v1 đề xuất ngày 07/10

Theo yêu cầu Quốc Hướng, AI đã tự chọn phương án sửa tài liệu để review trên branch riêng. [DESIGN_V1_REVIEW](DESIGN_V1_REVIEW.md) là điểm bắt đầu; [Scope v1](../scope/mvp-v1.md), [domain/API](../srs/trip-domain-v1.md), [ADR-002](../architecture/adr-002-planning-and-agent-design.md) và [evaluation](../evaluation/protocol-v1.md) là thiết kế đích **chờ Hướng duyệt**. Code spike vẫn theo `/api/v1`; contract mới dùng `/api/v2`. Không đổi Owner, trạng thái nhận việc, phân công 4 seminar/2 đồ án, lịch nội bộ hoặc quy tắc Hướng kiểm duyệt duy nhất.

Sau khi bản sửa được duyệt, khép đầu ra trong các task hiện có: P0-01 scope/truy vết; P0-02 timeline/hard-soft; P0-04 manifest/công thức chi phí; P0-05 nguồn/capability; P1-01 ADR/DI/contract v2; P1-02 cơ chế phối hợp/repair; P1-03 provider policy; P1-04 validator tests; P1-05 FTS5/RAG; P1-06 UI hai chiều status/feasibility. Bản nháp spike 17/10 tiếp tục dùng v0; không ép hoàn thiện v1 trước seminar. Những đầu ra bổ sung phải được Hướng cân tải trong task hiện có trước khi owner cam kết; tài liệu mới không tự tăng tải hoặc đóng task.

## Quyết định nền không mở lại nếu không có blocker

- Nhóm **6 người** đã được giảng viên chấp nhận; Trần Hữu Quốc Hướng là trưởng nhóm **và người kiểm duyệt duy nhất của toàn nhóm**.
- Giai đoạn chuẩn bị seminar: **Quốc Hướng, Đức Huy, Nguyễn Huy, Khánh Hưng tập trung seminar**; **Quang Huy và Thu An tập trung đồ án**. Sau seminar, cả sáu chuyển trọng tâm sang đồ án. Quang Huy sở hữu **backend và DevOps**; Thu An sở hữu dữ liệu/RAG và luồng LangGraph. Vai trò này không yêu cầu bốn người làm seminar chạy thêm task đồ án trước 19/10, ngoài việc điều phối/review ngắn của Hướng.
- Demo đồ án nhận điểm đến trên **toàn Việt Nam**; 2–3 địa điểm chỉ là bộ nghiệm thu sâu, không phải whitelist. Điểm xuất phát có thể cùng/khác tỉnh; phương tiện do người dùng chọn hoặc hệ thống gợi ý.
- Stack: React/TypeScript/Vite; Python/FastAPI/Pydantic/LangGraph; HeiGIT/openrouteservice làm nguồn POI/tuyến chính; Gemini đúng Free tier; RAG cục bộ nhỏ; Cloudflare Pages Free và Render Free. Cloud Run chỉ là host thay thế tùy chọn, không là phụ thuộc runtime. **Không phát sinh chi phí thực trả**; chưa xác minh tài khoản thì chưa bật demo công khai.
- Nội dung thực hành hiện chưa được giảng viên giao rõ: **không tạo task, deadline hoặc phân công 6 lab** từ đề cương 2023. Khi có thông tin mới, trưởng nhóm tái lập lịch.

## Cách đọc và cập nhật board

`Chưa nhận` = owner chưa xác nhận; `Đang làm` = có người nhận và đang thực hiện; `Chờ duyệt` = đầu ra chính đã sẵn sàng gửi Hướng; `Xong` = Hướng đã xác nhận tiêu chí; `Chặn` = cần thông tin/quyền truy cập bên ngoài. Đây là **nhãn theo dõi đầu ra chính**, không phải quy trình bắt buộc cho từng bản nháp hoặc tin Zalo. Trong bảng bên dưới, **task mặc định Chưa nhận** cho đến khi thành viên trả lời; G-01 và G-03 ngoại lệ vì đang chờ thông báo/quyền truy cập. Bản nháp AI không tự động đổi trạng thái.

**Quy tắc duyệt chốt ngày 06/10:** bảng chỉ ghi **Owner**; mặc định **Quốc Hướng là người kiểm duyệt duy nhất**. Owner gửi thẳng đầu ra và cách kiểm tra cho Hướng; Hướng yêu cầu sửa hoặc xác nhận `Xong`. Với task Hướng tự làm, Hướng tự kiểm tra tiêu chí và lưu bằng chứng trước khi chốt. Các thành viên vẫn có thể trao đổi/góp ý khi cần; việc này không phải một bước duyệt bắt buộc.

Chưa dùng GitHub Issues/Projects làm bảng chính; bảng này là nguồn theo dõi hiện tại. Nếu nhóm chuyển sang công cụ khác, giữ **ID, người phụ trách, đầu ra và mốc nội bộ** để không mất ngữ cảnh và tránh hai bảng trạng thái cùng phải cập nhật. Mọi người trao đổi tự nhiên về giờ có thể dành cho SE214 và các hạn môn khác; **chưa có dữ liệu giờ rảnh thì không coi ngày trên bảng là cam kết đã cân tải**. Khi đầu ra chính sẵn sàng, owner gửi file/link hoặc cách chạy thẳng cho Hướng review. Hướng cập nhật board khi có thay đổi đáng kể, không phải sao chép từng tin Zalo. Nếu một người bị dồn hai việc đường găng, nhóm điều chỉnh mốc/người làm sau khi trao đổi.

**Quy ước Git khởi động:** lấy `develop` làm nhánh tích hợp, tạo nhánh riêng cho task và mở PR về `develop` kèm ID, đầu ra và cách kiểm tra. `main` chỉ nhận bản đã review qua PR. Đây là quy ước nhóm, chưa được GitHub Free cưỡng chế trên các repo private; không coi việc mở PR là đã được duyệt. Có thể push tài liệu/mã khi workflow còn **chỉ `workflow_dispatch`**; không bấm chạy Actions, bật trigger tự động hoặc deploy trước khi kiểm cổng 0 đồng G-03/G-04.

**Quyền repo kiểm lại ngày 06/10:** cả hai repo private hiện chỉ có `thqhuong` là collaborator đã hoạt động. Lời mời `dhuyy-06` (Đức Huy) gửi ngày 05/10 vào cả hai repo vẫn **chưa được chấp nhận**; bốn username còn lại Quốc Hướng sẽ bổ sung. Link repo/board chỉ xem được sau khi thành viên nhận quyền tương ứng. Không gọi G-03 hoàn thành trước khi đủ sáu người xác nhận truy cập.

**Nhịp trao đổi đã chốt:** cập nhật tự nhiên trên **Zalo khoảng 3 ngày/lần**, **Google Meet 2 tuần/lần** vào các Chủ nhật **18/10, 01/11, 15/11, 29/11 và 13/12** (2026). Không yêu cầu mẫu tin nhắn, giờ báo cáo cố định hay Daily Scrum hằng ngày. Buổi Meet dùng để xem kết quả, tháo vướng và chọn ưu tiên tiếp theo; nếu hy hữu không họp được, Quốc Hướng báo nhóm rồi dời sang ngày gần nhất. Blocker gấp báo ngay. Xem [TEAM_RHYTHM.md](TEAM_RHYTHM.md) để biết trọng tâm từng chặng.

## Giao ngay cho từng người (06–19/10)

| Người | Trọng tâm | Việc trước mắt | Sau seminar |
| --- | --- | --- | --- |
| **Quốc Hướng — trưởng nhóm** | Seminar và điều phối chung | G-01–G-03; S-01 outline; S-09/S-10 diễn tập và kiểm bản sẵn sàng. Kiểm duyệt đầu ra chính toàn nhóm, tháo blocker cho hai người làm đồ án. | Chốt P0-01/P1-01 và review chung. |
| **Nguyễn Lê Đức Huy** | Seminar — testing/CI | S-03 chiến lược test; S-05 automation/CI. | P0-02 quy tắc lập lịch; P1-04 test Planning Agent. |
| **Nguyễn Huy** | Seminar — demo/maintenance | S-02 chạy và kiểm lại demo nền; S-04 bảo trì/refactor; S-08 kịch bản dự phòng dùng cùng demo. | P0-03 flow/wireframe; P1-06 Figma rồi frontend. |
| **Phạm Viết Quang Huy** | Đồ án — **backend/DevOps** | G-04 kiểm điều kiện 0đ; P1-07 tiếp nhận FastAPI/schema/provider ports, cách chạy local/Docker và cấu hình môi trường; phối hợp ranh giới API với Thu An. | P1-03 provider live; sở hữu backend, CI và deploy/chuyển host. |
| **Nguyễn Ngọc Thu An** | Đồ án — dữ liệu/RAG/LangGraph | P0-05 bản nháp nguồn/giấy phép; P1-02 tiếp nhận spike LangGraph, nối các node qua contract v0 và test fake. | P1-05 corpus RAG; hoàn thiện POI/provenance và điều phối agent. |
| **Trần Lê Khánh Hưng** | Seminar — nguồn/chất lượng/slide | S-06 nguồn và độ đo; S-07 ghép slide. | P0-04 quy tắc chi phí; Budget Agent và hỗ trợ tích hợp/test agent. |

Mỗi người chỉ cần nhắn trên Zalo rằng mình nhận được việc nào, có đủ thời gian làm không và đang vướng gì; **không có mẫu phản hồi bắt buộc**. Hướng ghi `Đang làm` khi owner xác nhận đã bắt đầu. Quang Huy và Thu An không có task hoặc lượt nói seminar trong phân công này. **P0-01–P0-04, P1-01 và P1-03–P1-06 chuyển sang sau seminar**; trước 19/10 chỉ ưu tiên nền backend/agent và bảng nguồn ngắn. Mốc 17/10 của hai spike là để xem bản nháp, chưa phải nghiệm thu toàn bộ P1. Nếu hạn seminar thật thay đổi, Hướng điều chỉnh các mốc sau seminar cùng nhau.

**Điểm bàn giao giữa hai người làm đồ án:** Quang Huy giữ FastAPI, schema, provider adapter, health/error và môi trường chạy; Thu An giữ state/node LangGraph, xử lý dữ liệu/nguồn và RAG. Dùng [API contract v0](../architecture/api-contract-v0.md) và [ADR-001](../architecture/adr-001-zero-cost-portable.md) hiện có để làm spike; thay đổi contract phải trao đổi và gửi Hướng review. Thu An gọi provider qua interface và điều phối logic ở tầng agent/domain; route handler của Quang Huy chuyển input/output theo schema. Test dùng fake; chạy live/deploy theo G-03/G-04. Bản contract đầy đủ sẽ được duyệt ở P1-01 sau seminar.

## Việc cần xác nhận trước khi gọi đây là lịch cam kết

| ID | Owner | Hạn nhắc nội bộ | Đầu ra/điều kiện xong | Trạng thái |
| --- | --- | --- | --- | --- |
| G-01 | Quốc Hướng | Theo dõi hằng tuần từ 06/10 | Quốc Hướng xác nhận ngày 04/10 **chưa có thông báo chính thức** về hạn/thời lượng/định dạng. Khi có, lưu link/ảnh thông báo mới nhất về hạn, rubric, thời lượng và định dạng seminar/đồ án; trước đó tuyệt đối không ghi mốc nội bộ thành hạn của giảng viên. | Chặn — chờ thông báo |
| G-02 | Quốc Hướng | 06/10 | Mỗi người phản hồi giờ SE214/tuần, kỹ năng muốn nhận, hạn môn khác, repo/Figma/API có truy cập hay không; Hướng chốt hoặc điều chỉnh bảng giao việc. | Chưa nhận |
| G-03 | Quốc Hướng | 06/10, điều chỉnh theo lúc nhận đủ username | Hai repo GitHub đã có `main`/`develop` và hiện **PRIVATE**. Cần đủ 6 người nhận lời mời, kiểm lại quy ước PR/branch, quota và spending limit GitHub Actions để giữ 0đ. Kiểm lại 06/10: mới có Hướng hoạt động, lời mời Đức Huy vẫn chờ chấp nhận; bốn username khác chưa có. Không chạy Actions private trước khi xác minh cổng chi phí; workflow có file hoặc được push chưa có nghĩa CI đã chạy. | Chặn — chờ quyền truy cập và kiểm Actions |
| G-04 | Quang Huy | 10/10 — kiểm bước đầu | Checklist **trên tài khoản thật**, đã che thông tin nhạy cảm: Render Free không thêm phương thức thanh toán, Cloudflare Pages Free, HeiGIT Standard key, Gemini Free/no paid billing; nếu không đáp ứng thì ghi rõ Chặn và dùng local/fake cho phát triển. Có thể kiểm từng dịch vụ khi cần, không phải tạo mọi tài khoản ngay; không đưa key vào repo. | Chưa nhận |

## Seminar — chuẩn bị 04–19/10, mục tiêu giả định 20/10

| ID | Owner | Hạn nội bộ | Đầu ra và tiêu chí qua mốc | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| S-01 | Quốc Hướng | 06/10 | Outline 5 phần, **30 phút trình bày theo yêu cầu Quốc Hướng ngày 06/10** (9+8+7+5+1; hỏi đáp riêng, chưa là thời lượng chính thức), phần nói cho 4 người và ghi chú lý thuyết/nguồn; khớp phạm vi “Testing and Maintenance”. Bản nội dung cập nhật chưa thay bằng chứng duyệt/nhận việc. | G-01 để chốt quy định; draft không chờ thông báo | Chưa nhận |
| S-02 | Nguyễn Huy | 07/10 | Tiếp nhận demo độc lập với đồ án: lệnh cài/chạy, test pass, ca fail→fix có thể tái hiện, workflow CI và hướng dẫn để Hướng kiểm lại. Link run Actions chỉ yêu cầu sau khi G-03 xác minh cổng 0 đồng. | G-03 cho Actions online; demo local không chờ G-03 | Chưa nhận |
| S-03 | Đức Huy | 10/10 | Nền tảng/verification/validation, nguyên tắc kiểm thử, unit/integration/E2E và mục đích regression; phân vùng tương đương/giá trị biên gắn rủi ro cụ thể. Ít nhất 2 ví dụ chạy được và giải thích test bảo vệ lỗi gì; nguồn trích dẫn; tách rõ minh họa và test đã có. | S-02 | Chưa nhận |
| S-04 | Nguyễn Huy | 10/10 | Bốn loại bảo trì trọng tâm và ghi chú phân loại theo nguồn hiện hành; phân tích tác động/quy trình thay đổi; ca refactor trước/sau có test bảo vệ, hình/đoạn code và giới hạn ví dụ. Không gọi đổi tên đơn thuần là cải thiện chất lượng nếu không có lý do. | S-02 | Chưa nhận |
| S-05 | Đức Huy | 10/10 | Automation/AAA, test doubles/test pyramid, flaky test và CI/CD gắn cùng demo; pipeline chạy gì/khi nào fail, bằng chứng local; link CI chỉ khi có run thật sau G-03. Phân biệt CI, continuous delivery và continuous deployment. | S-02; G-03 chỉ cho Actions online | Chưa nhận |
| S-06 | Khánh Hưng | 11/10 | Danh mục nguồn có link/ngày truy cập/tác giả đúng; Clean Code, code smell, technical debt, statement/branch coverage và độ ổn định/thời gian test được diễn giải đúng. Đối chiếu phát biểu với nguồn/demo; không ghi số đo chưa chạy là kết quả thật. | S-01, S-03 đến S-05 | Chưa nhận |
| S-07 | Khánh Hưng | 12/10 | Ghép slide nháp thống nhất, credit nguồn; phân vai nói cho 4 người seminar; báo cáo chỉ tạo theo định dạng khi G-01 xác nhận có yêu cầu. | S-03 đến S-06 | Chưa nhận |
| S-08 | Nguyễn Huy | 16/10 | Bổ sung vào hướng dẫn của S-02: script fail→fix→pass và phương án chạy local khi mạng/GitHub lỗi, có thể tái chạy theo hướng dẫn. Không dựng demo thứ hai cho task này. | S-02, S-05 | Chưa nhận |
| S-09 | Quốc Hướng | 18/10 | Dùng buổi Google Meet đầu tiên để 4 người seminar diễn tập kịch bản 30 phút, tính cả thao tác/chuyển người trong từng phần; hỏi đáp riêng, điều chỉnh khi có thời lượng chính thức. Ghi điều cần sửa; mỗi người hiểu phần mình và cả buổi. Hai người đồ án báo ngắn tiến triển/blocker, không cần lượt nói seminar. Hạn chế thêm nội dung mới sau 18/10. | S-07, S-08; G-01 để cân thời lượng thật | Chưa nhận |
| S-10 | Quốc Hướng | 19/10 — mốc sẵn sàng nội bộ | Kiểm file mở được, đúng tên/định dạng **nếu đã có thông báo thật**. Chỉ nộp theo hạn/yêu cầu giảng viên đã xác nhận và lưu bằng chứng sau khi nộp; nếu chưa có thông báo thì giữ bản sẵn sàng, không ghi đã nộp. | S-09; G-01 cho việc nộp chính thức | Chưa nhận |

## Đồ án — nền tảng trước seminar, hoàn thiện P0/P1 sau seminar

Trước 19/10, Quang Huy và Thu An tiếp nhận **mã/đặc tả v0 đã có**, ưu tiên P1-07/P1-02 và bản nguồn ngắn P0-05. Chưa cần UI, corpus lớn hay đầy đủ agent. Các ngày 23–29/10 bên dưới là dự kiến sau seminar; nếu seminar chưa hoàn tất thì điều chỉnh ở Meet, không ép bốn người làm đồng thời cả hai mảng.

Với Thu An, ưu tiên nguồn hợp lệ và luồng graph chạy được trước. P1-05 chỉ cần danh mục nguồn, một tài liệu mẫu được phép dùng và test truy xuất nhỏ; đóng gói corpus/index rộng hơn ở P2. Nếu P1-02 hoặc quyền nguồn bị chặn, Hướng cân lại RAG thay vì dồn thêm việc cùng tuần.

| ID | Owner | Hạn nội bộ | Đầu ra và tiêu chí qua mốc | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| P0-01 | Quốc Hướng | 23/10, sau seminar | Chốt scope v1, 3–5 user stories, in/out MVP, 2–3 hành trình nội/liên tỉnh và điều kiện chấp nhận. Bản nháp AI không thay việc Hướng kiểm tra và chốt. | G-02; scope v0 hiện có | Chưa nhận |
| P0-02 | Đức Huy | 24/10, sau seminar | Quy tắc lập lịch 1–5 ngày, ràng buộc cứng/mềm, ca thiếu POI/không đủ ngân sách; ít nhất 3 ví dụ input→kết quả mong đợi cho test. | P0-01 nháp | Chưa nhận |
| P0-03 | Nguyễn Huy | 24/10, sau seminar | User flow nhập→xem→đổi điều kiện; wireframe Figma mobile/desktop; trạng thái chờ cold start, thiếu POI, quota, giá chưa xác minh. Link Figma và quyền xem. | P0-01 nháp | Chưa nhận |
| P0-04 | Khánh Hưng | 24/10, sau seminar | Bảng chi phí: hạng mục nào có nguồn giá thật, hạng mục nào chỉ ước tính/chưa có; đơn vị VND, công thức không ra số âm, ví dụ ngân sách thấp. Đây là nền cho Budget Agent, tách khỏi việc backend/DevOps của Quang Huy. | P0-01 nháp | Chưa nhận |
| P0-05 | Thu An | 12/10 bản ngắn; 24/10 hoàn thiện | Bản ngắn liệt kê nguồn POI/tuyến và nguồn RAG có quyền tái sử dụng; bản đủ có giấy phép, attribution, độ tươi và 2–3 nơi khác vùng để nghiệm thu sâu, không giới hạn phạm vi sản phẩm. Thiếu quyền nguồn thì ghi Chặn, chưa thu thập corpus. | Scope v0 | Chưa nhận |
| P1-01 | Quốc Hướng | 26/10, sau seminar | Hoàn thiện ADR stack 0đ, sơ đồ Mermaid và contract input/output dựa trên hai spike; kiểm nội dung và bằng chứng trước khi ghi `Xong`. Chỉ đổi stack nếu có blocker kiểm chứng. | P0-01, P0-04, P0-05; bản nháp P1-02/P1-07 | Chưa nhận |
| P1-02 | Thu An | 17/10 bản nháp; 29/10 khép P1 | Tiếp nhận spike LangGraph hiện có, Coordinator→ít nhất 2 node chuyên trách→schema hợp lệ; test fake tái lập, không cần credential. Ghi rõ phần giả lập và phần còn thiếu; phối hợp Quang Huy nối API. Đối chiếu lại sau khi P1-01 được duyệt. | ADR/contract v0 cho spike; P1-01 cho bản đủ | Chưa nhận |
| P1-03 | Quang Huy | 29/10, sau seminar | Tích hợp/kiểm adapter HeiGIT geocoding/POI/route và bảng thử Bắc–Trung–Nam, nơi ít dữ liệu, mode nội-liên tỉnh, quota/429, số call/yêu cầu, nguồn/attribution. Test live chỉ khi có key hợp lệ và cổng 0đ đã xác minh. | G-04 cho API live; P1-07; contract v0 | Chưa nhận |
| P1-04 | Đức Huy | 29/10, sau seminar | Unit/contract tests cho Planning Agent với fixture giả, không POI trùng, lịch 1–5 ngày, vòng sửa hữu hạn; không phụ thuộc API live. | P0-02, P1-01 | Chưa nhận |
| P1-05 | Thu An | 29/10, sau seminar | Danh mục nguồn/corpus RAG có quyền tái sử dụng, trích dẫn và phạm vi vùng; một tài liệu mẫu hợp lệ, test truy xuất nhỏ và thông báo khi thiếu tài liệu. Corpus/index đóng gói hoàn thiện ở P2. Không scrape/lưu dữ liệu chưa rõ giấy phép. | P0-05 | Chưa nhận |
| P1-06 | Nguyễn Huy | 29/10, sau seminar | Prototype Figma có thể duyệt, copy tiếng Việt và các trạng thái lỗi/nguồn; chưa cần code frontend khi contract chưa ổn. | P0-03, P1-01 | Chưa nhận |
| P1-07 | Quang Huy | 17/10 bản nháp; 29/10 khép P1 | Tiếp nhận backend FastAPI/schema/provider ports và test đang có; kiểm health/error, lệnh local, biến môi trường và hướng dẫn Docker. Build image khi có daemon; ghi blocker nếu chưa build được. Chuẩn bị cấu hình CI/deploy portable theo ADR, chạy online chỉ sau G-03/G-04; chưa cần deploy ở mốc bản nháp. | ADR/contract v0; G-03/G-04 cho online | Chưa nhận |

## Quyền sở hữu sau seminar

Sau seminar, **cả 6 người cùng làm đồ án**. P2–P5 dưới đây là **mốc kỹ thuật tham khảo**, không phải các buổi họp hoặc lời hứa tiến độ cứng. Đầu P2 dùng để khép P0/P1 còn thiếu, rồi tích hợp luồng đầu tiên; không đợi cả bộ tài liệu xong mới trao đổi bản nháp. Chặng 2 tuần và lịch Meet ở [TEAM_RHYTHM.md](TEAM_RHYTHM.md); nếu thực tế lệch, nhóm điều chỉnh board thay vì giữ hai lịch mâu thuẫn.

| Pha | Owner | Nhóm triển khai và điểm bàn giao |
| --- | --- | --- |
| P2, 21/10–03/11: vertical slice | Quang Huy backend; Thu An LangGraph | Thu An POI/provenance/RAG → Đức Huy Planning → Khánh Hưng Budget → Thu An điều phối LangGraph → Quang Huy API/provider; Nguyễn Huy client thử/UI tối thiểu. Có ít nhất một ca API live có nguồn, test fake tái lập và trace. |
| P3, 04–17/11: MVP | Nguyễn Huy frontend; Quang Huy backend/DevOps; Thu An agent | Các owner hoàn thiện phần mình; Khánh Hưng hỗ trợ tích hợp/test agent. Quốc Hướng kiểm ranh giới/UX và quyết định merge. Deploy Free chỉ sau G-03/G-04; local demo tiếp tục dùng khi thiếu tài khoản. |
| P4, 18/11–01/12: đánh giá | Khánh Hưng rubric/Budget; Quang Huy latency/deploy | Đức Huy test logic; Nguyễn Huy E2E; Thu An chất lượng dữ liệu/RAG/agent; Quang Huy reliability và chuyển host. Quốc Hướng kiểm an toàn, scope và báo cáo sai lệch. Giữ nguyên bộ 12 ca, không chọn lại để làm đẹp tỷ lệ. |
| P5, 02–10/12: báo cáo/vấn đáp | Quốc Hướng | Mỗi người viết phần mình và gửi Hướng duyệt. Quang Huy bàn giao hướng dẫn chạy/deploy; Thu An tài liệu dữ liệu/agent; Khánh Hưng biên tập; cả 6 luyện nói và xử lý demo lỗi. Ngày 10/12 là **mốc đóng băng nội bộ**, trước mục tiêu đồ án khoảng 15/12 vẫn chưa được giảng viên xác nhận. |

## Quy tắc nghiệm thu và bàn giao

Với v1 sau review, P2 tích hợp theo domain/contract v2 và PlanValidator; P3 bổ sung UI hiển thị giả định, tính khả thi và dữ liệu thiếu; P4 dùng [12 ca v1](../evaluation/cases-v1.md), baseline cùng dữ liệu và ablation RAG theo [protocol](../evaluation/protocol-v1.md). Đây là cập nhật tiêu chí đích, không phải bằng chứng đã đạt và không đổi Owner hay hạn nội bộ của P2–P5.

1. Với **đầu ra chính** cần chốt, owner gửi file/link hoặc cách chạy và kết quả thực tế thẳng cho Hướng; bản nháp trao đổi tự nhiên. Với code: test phù hợp và hướng dẫn chạy; với tài liệu: nguồn/giả định phân biệt rõ.
2. **Quốc Hướng là người kiểm duyệt duy nhất và chốt `Xong` cho mọi task**, kể cả phần Hướng tự làm sau khi tự kiểm tra bằng chứng. Nếu chưa có account, thông báo GV hoặc repo remote, ghi `Chặn` đúng nguyên nhân, không ghi `Xong` giả.
3. Đối với API/LLM, dữ liệu live phải có nguồn và thời điểm; fixture/replay phải dán nhãn là test. Giá, lịch xe và giờ mở cửa không có nguồn thì là “ước tính/chưa xác minh”.
4. Khi có thông báo giảng viên hoặc giờ rảnh thực tế khác giả định G-01/G-02, Hướng báo nhóm và điều chỉnh mốc, tải, owner sớm; việc gấp được xử lý ngay thay vì chờ kỳ Zalo tiếp theo. Phần thực hành sẽ được lập kế hoạch riêng sau khi có đầu bài thật.

## Nhật ký bằng chứng khởi tạo — snapshot lịch sử 04/10/2026

| Hạng mục | Bằng chứng đã có trong working tree | Chưa được phép kết luận |
| --- | --- | --- |
| P0/P1 tài liệu | [Phạm vi MVP](../scope/mvp-v0.md), [ADR-001](../architecture/adr-001-zero-cost-portable.md), [API contract v0](../architecture/api-contract-v0.md) là bản nháp có thể review. | Chưa có chữ ký/duyệt của cả nhóm, chưa có kết quả HeiGIT/Gemini live. |
| Backend P1 spike | [`backend/README.md`](../../backend/README.md) và mã FastAPI/Pydantic/LangGraph có fixture dev/test; Python 3.13 local **19 tests passed**, Ruff lint và format check pass. Mặc định live trả `503` vì chưa có adapter thật. | Chưa có HeiGIT/Gemini/RAG/replan/UI; Docker daemon trên máy khởi tạo chưa chạy nên chưa build image. Khánh Hưng là owner ở snapshot 04/10; từ 06/10 nền backend chuyển Quang Huy, graph chuyển Thu An theo P1-07/P1-02, vẫn chờ nhận việc và Hướng duyệt. |
| Seminar S1 | Repo `seminar/` riêng đã có `outline.md`, `demo/` và workflow ở gốc repo. Trên máy khởi tạo: `python -m pytest -q` trong `seminar/demo` cho **11 passed**; chạy riêng `examples/bug_reproduction.py` cho **1 failed có chủ đích**. | Chưa có slide/báo cáo nộp, chưa chạy trên máy thứ hai, chưa có GitHub Actions run online; owner và người duyệt cuối chưa xác nhận. |
| Hai repo GitHub | Tại snapshot 04/10, `project/` và `seminar/` có remote, `main`/`develop` và đều **private**; thay đổi lúc đó còn ở local. Ngày 05/10 các bản nháp đã được push lên `develop`, có draft PR sang `main`. | Không suy CI đạt, các task đã được owner nhận hoặc cả nhóm đã đọc được tài liệu. Cần G-03 kiểm quyền và quota/spending limit private Actions trước khi chạy. |
| Dữ liệu/triển khai | Chưa thấy key/cấu hình provider trong repo; Docker CLI có nhưng daemon trên máy khởi tạo chưa chạy. | Không tuyên bố demo live, deploy, độ phủ toàn quốc hay điều kiện 0đ của tài khoản đã được xác minh. |

Khi owner nhận việc hoặc Hướng xác nhận kết quả, ghi ngày, link PR/run/biên bản vào đúng task; không xóa các giới hạn đã quan sát để làm đẹp tiến độ.
