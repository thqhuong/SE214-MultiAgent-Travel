# SE214 — Bảng triển khai và giao việc (project + seminar)

> Khởi tạo 04/10/2026; rà soát khả năng chia sẻ repo 05/10/2026. Đây là **đề xuất giao việc của trưởng nhóm**, chưa phải xác nhận nhận việc của từng thành viên. Bảng trong repo `project/` là nguồn phân công/trạng thái chung cho cả đồ án và seminar; các bản nháp do AI dựng chưa phải bằng chứng nhóm đã hoàn thành. Mốc 20/10 (seminar) và khoảng 15/12 (đồ án) chỉ là giả định nội bộ cho đến khi có thông báo hiện hành của giảng viên.

## Quyết định nền không mở lại nếu không có blocker

- Nhóm **6 người** đã được giảng viên chấp nhận; Trần Hữu Quốc Hướng là trưởng nhóm **và người review chính/duyệt cuối công việc của năm thành viên còn lại**.
- Demo đồ án nhận điểm đến trên **toàn Việt Nam**; 2–3 địa điểm chỉ là bộ nghiệm thu sâu, không phải whitelist. Điểm xuất phát có thể cùng/khác tỉnh; phương tiện do người dùng chọn hoặc hệ thống gợi ý.
- Stack: React/TypeScript/Vite; Python/FastAPI/Pydantic/LangGraph; HeiGIT/openrouteservice làm nguồn POI/tuyến chính; Gemini đúng Free tier; RAG cục bộ nhỏ; Cloudflare Pages Free và Render Free. Cloud Run chỉ là host thay thế tùy chọn, không là phụ thuộc runtime. **Không phát sinh chi phí thực trả**; chưa xác minh tài khoản thì chưa bật demo công khai.
- Nội dung thực hành hiện chưa được giảng viên giao rõ: **không tạo task, deadline hoặc phân công 6 lab** từ đề cương 2023. Khi có thông tin mới, trưởng nhóm tái lập lịch.

## Cách đọc và cập nhật board

`Chưa nhận` = owner chưa xác nhận; `Đang làm` = có người nhận và đang thực hiện; `Chờ kiểm chéo` / `Chờ Hướng duyệt` = đầu ra chính đã sẵn sàng nhờ xem lại; `Xong` = người duyệt cuối đã xác nhận tiêu chí; `Chặn` = cần thông tin/quyền truy cập bên ngoài. Đây là **nhãn theo dõi đầu ra chính**, không phải quy trình bắt buộc cho từng bản nháp hoặc tin Zalo. Trong bảng bên dưới, **task mặc định Chưa nhận** cho đến khi thành viên trả lời; G-01 và G-03 ngoại lệ vì đang chờ thông báo/quyền truy cập. Bản nháp AI không tự động đổi trạng thái.

**Luồng duyệt:** với task của Đức Huy, Nguyễn Huy, Quang Huy, Thu An hoặc Khánh Hưng, người kiểm chéo (nếu có) rà kỹ thuật/nội dung trước, nhưng **Quốc Hướng là người review chính và chốt Done**. Nếu ô kiểm chéo là `—`, owner gửi thẳng Hướng. Với task do **Quốc Hướng** làm, người ghi ở vị trí duyệt cuối kiểm **độc lập** và xác nhận Done; Hướng không tự duyệt việc của mình. `Cả nhóm` ở task Hướng làm nghĩa là năm thành viên còn lại góp ý/xác nhận, không tính Hướng là reviewer của chính mình.

Chưa dùng GitHub Issues/Projects làm bảng chính; bảng này là nguồn theo dõi hiện tại. Nếu nhóm chuyển sang công cụ khác, giữ **ID, người phụ trách, đầu ra và mốc nội bộ** để không mất ngữ cảnh và tránh hai bảng trạng thái cùng phải cập nhật. Mọi người trao đổi tự nhiên về giờ có thể dành cho SE214 và các hạn môn khác; **chưa có dữ liệu giờ rảnh thì không coi ngày trên bảng là cam kết đã cân tải**. Khi đầu ra chính sẵn sàng, owner gửi file/link hoặc cách chạy để người liên quan góp ý; Quốc Hướng review cuối phần của năm thành viên khác, còn phần của Hướng do người khác duyệt độc lập. Hướng cập nhật board khi có thay đổi đáng kể, không phải sao chép từng tin Zalo. Nếu một người bị dồn hai việc đường găng, nhóm điều chỉnh mốc/người làm sau khi trao đổi.

**Quy ước Git khởi động:** lấy `develop` làm nhánh tích hợp, tạo nhánh riêng cho task và mở PR về `develop` kèm ID, đầu ra và cách kiểm tra. `main` chỉ nhận bản đã review qua PR. Đây là quy ước nhóm, chưa được GitHub Free cưỡng chế trên các repo private; không coi việc mở PR là đã được duyệt. Có thể push tài liệu/mã khi workflow còn **chỉ `workflow_dispatch`**; không bấm chạy Actions, bật trigger tự động hoặc deploy trước khi kiểm cổng 0 đồng G-03/G-04.

**Quyền repo ngày 05/10:** cả hai repo private hiện chỉ có `thqhuong` là collaborator đã hoạt động. Đã gửi lời mời `dhuyy-06` (Đức Huy) vào cả hai repo, **chưa được chấp nhận** tại thời điểm kiểm tra; bốn username còn lại Quốc Hướng sẽ bổ sung. Link repo/board chỉ xem được sau khi thành viên nhận quyền tương ứng. Không gọi G-03 hoàn thành trước khi đủ sáu người xác nhận truy cập.

**Nhịp trao đổi đã chốt:** cập nhật tự nhiên trên **Zalo khoảng 3 ngày/lần**, **Google Meet 2 tuần/lần** vào các Chủ nhật **18/10, 01/11, 15/11, 29/11 và 13/12** (2026). Không yêu cầu mẫu tin nhắn, giờ báo cáo cố định hay Daily Scrum hằng ngày. Buổi Meet dùng để xem kết quả, tháo vướng và chọn ưu tiên tiếp theo; nếu hy hữu không họp được, Quốc Hướng báo nhóm rồi dời sang ngày gần nhất. Blocker gấp báo ngay. Xem [TEAM_RHYTHM.md](TEAM_RHYTHM.md) để biết trọng tâm từng chặng.

## Giao ngay cho từng người (04–10/10)

| Người | Ưu tiên seminar trước | Việc đồ án nhẹ, có thể làm song song | Điều cần trao đổi khi nhận việc |
| --- | --- | --- | --- |
| **Quốc Hướng — trưởng nhóm** | G-01, G-02, G-03 và S-01; gửi outline cho Thu An kiểm độc lập. **Duyệt cuối task của năm thành viên khác.** | P0-01: chốt scope dựa trên phần của 4 owner và ý kiến cả nhóm, không tự viết thay tất cả. | Hạn/rubric có nguồn hay chưa, giờ rảnh và phân công đã được mọi người nắm rõ. |
| **Nguyễn Lê Đức Huy** | S-03: chiến lược test gắn demo, kiểm chéo S-02. | P0-02: ràng buộc và ba ca lịch trình. | Link nội dung/test và giờ có thể dành trong tuần. |
| **Nguyễn Huy** | S-04: bảo trì/refactor, kiểm chéo S-03. | P0-03: flow và wireframe Figma trong một file thiết kế chung. | Link Figma hoặc ảnh draft, test trước/sau và giờ rảnh. |
| **Phạm Viết Quang Huy** | S-05: automation/CI, kiểm chéo S-08 khi có. | P0-04: phân loại giá thật/ước tính và ca biên ngân sách. | Link slide/ghi chú, quy tắc chi phí và giờ rảnh. |
| **Nguyễn Ngọc Thu An** | S-06: nguồn/chất lượng, duyệt độc lập S-01; sau đó S-07 ghép slide. | P0-05: ma trận nguồn/giấy phép và ca nghiệm thu địa lý. | Danh mục nguồn, yêu cầu báo cáo đã xác minh hay chưa và giờ rảnh. |
| **Trần Lê Khánh Hưng** | S-02: demo test local + workflow ở gốc repo; **không chạy Actions private trước G-03**. | G-04 kiểm cổng 0đ; P1-02 chỉ bắt đầu sau P1-01 và khi seminar không bị trễ. | Lệnh chạy/test local, bằng chứng workflow đúng chỗ, tài khoản nào còn thiếu quyền. |

Mỗi người chỉ cần nhắn trên Zalo rằng mình nhận được việc nào, có đủ thời gian làm không và đang vướng gì; **không có mẫu phản hồi bắt buộc**. Hướng ghi `Đang làm` khi owner xác nhận đã bắt đầu. Nếu nhóm ít thời gian hơn dự tính, ưu tiên seminar và dời phần P1 chưa cần ngay sang chặng 19/10–01/11. Các mốc P1 ngày 17–18/10 hiện là **mốc dự kiến để xem bản nháp, không phải cam kết đã nghiệm thu toàn bộ P1**.

## Việc cần xác nhận trước khi gọi đây là lịch cam kết

| ID | Owner → kiểm chéo → duyệt cuối | Hạn nhắc nội bộ | Đầu ra/điều kiện xong | Trạng thái |
| --- | --- | --- | --- | --- |
| G-01 | Quốc Hướng → — → Thu An | 05/10 rồi theo dõi hằng tuần | Quốc Hướng xác nhận ngày 04/10 **chưa có thông báo chính thức** về hạn/thời lượng/định dạng. Khi có, lưu link/ảnh thông báo mới nhất về hạn, rubric, thời lượng và định dạng seminar/đồ án; trước đó tuyệt đối không ghi mốc nội bộ thành hạn của giảng viên. | Chặn — chờ thông báo |
| G-02 | Quốc Hướng → — → cả nhóm | 06/10 | Mỗi người phản hồi giờ SE214/tuần, kỹ năng muốn nhận, hạn môn khác, repo/Figma/API có truy cập hay không; Hướng chốt hoặc điều chỉnh bảng giao việc. | Chưa nhận |
| G-03 | Quốc Hướng → — → Khánh Hưng | 06/10, điều chỉnh theo lúc nhận đủ username | Hai repo GitHub đã có `main`/`develop` và hiện **PRIVATE**. Cần đủ 6 người nhận lời mời, kiểm lại quy ước PR/branch, quota và spending limit GitHub Actions để giữ 0đ. Ngày 05/10 mới có lời mời Đức Huy đang chờ chấp nhận; bốn username khác chưa có. Không chạy Actions private trước khi xác minh cổng chi phí; workflow có file hoặc được push chưa có nghĩa CI đã chạy. | Chặn — chờ quyền truy cập và kiểm Actions |
| G-04 | Khánh Hưng → — → Quốc Hướng | 10/10 | Checklist **trên tài khoản thật**, đã che thông tin nhạy cảm: Render Free không thêm phương thức thanh toán, Cloudflare Pages Free, HeiGIT Standard key, Gemini Free/no paid billing; nếu không đáp ứng thì đánh dấu Chặn và dùng local/fake cho phát triển, không đưa key vào repo. | Chưa nhận |

## Seminar — chuẩn bị 04–19/10, mục tiêu giả định 20/10

| ID | Owner → kiểm chéo → duyệt cuối | Hạn nội bộ | Đầu ra và tiêu chí qua mốc | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| S-01 | Quốc Hướng → — → Thu An | 06/10 | Outline 5 phần, thời lượng **tạm tính**, phần nói cho cả 6 người, danh sách nguồn; khớp phạm vi “Testing and Maintenance”. | G-01 | Chưa nhận |
| S-02 | Khánh Hưng → Đức Huy → Quốc Hướng | 07/10 | Demo độc lập với đồ án: lệnh cài/chạy, test pass, ca fail→fix có thể tái hiện, workflow CI; chạy trên máy thứ hai. Link run Actions chỉ yêu cầu sau khi G-03 xác minh cổng 0 đồng. | G-03 cho Actions online; demo local không chờ G-03 | Chưa nhận |
| S-03 | Đức Huy → Nguyễn Huy → Quốc Hướng | 10/10 | Nội dung unit/integration/E2E/regression gắn với rủi ro cụ thể; ít nhất 2 ví dụ chạy được và 1 đoạn giải thích test nào bảo vệ lỗi gì; nguồn trích dẫn. | S-02 | Chưa nhận |
| S-04 | Nguyễn Huy → Đức Huy → Quốc Hướng | 10/10 | Bốn loại bảo trì, ca refactor trước/sau có test bảo vệ, hình/đoạn code và giới hạn ví dụ; không gọi đổi tên đơn thuần là cải thiện chất lượng nếu không có lý do. | S-02 | Chưa nhận |
| S-05 | Quang Huy → Khánh Hưng → Quốc Hướng | 10/10 | Nội dung automation/CI: pipeline chạy gì, khi nào fail, bằng chứng local và link CI nếu đã push; mô tả rõ CI khác deploy. | S-02, G-03 | Chưa nhận |
| S-06 | Thu An → — → Quốc Hướng | 11/10 | Danh mục nguồn có link, ngày truy cập, thuật ngữ/code smell/technical debt/coverage được diễn giải đúng; đối chiếu phát biểu trên slide với nguồn hoặc demo. | S-01, S-03 đến S-05 | Chưa nhận |
| S-07 | Thu An → — → Quốc Hướng | 12/10 | Ghép slide nháp thống nhất, credit nguồn; phân vai nói; báo cáo chỉ tạo theo định dạng khi G-01 xác nhận có yêu cầu. | S-03 đến S-06 | Chưa nhận |
| S-08 | Khánh Hưng → Quang Huy → Quốc Hướng | 16/10 | Hướng dẫn demo, script fail→fix→pass, phương án chạy local khi mạng/GitHub lỗi; một người khác tự chạy được. | S-02, S-05 | Chưa nhận |
| S-09 | Quốc Hướng → — → cả nhóm | 18/10 | Dùng buổi Google Meet đầu tiên để diễn tập, đo thời lượng và ghi điều cần sửa; mỗi người hiểu phần mình và một phần chéo. Hạn chế thêm nội dung mới sau 18/10 để kịp chuẩn bị. | S-07, S-08, G-01 | Chưa nhận |
| S-10 | Quốc Hướng → — → Thu An | 19/10 — mốc sẵn sàng nội bộ | Kiểm file mở được, đúng tên/định dạng **nếu đã có thông báo thật**. Chỉ nộp theo hạn/yêu cầu giảng viên đã xác nhận và lưu bằng chứng sau khi nộp; nếu chưa có thông báo thì giữ bản sẵn sàng, không ghi đã nộp. | S-09, G-01 | Chưa nhận |

## Đồ án — P0 và P1, tải thấp trước khi xong seminar

| ID | Owner → kiểm chéo → duyệt cuối | Hạn nội bộ | Đầu ra và tiêu chí qua mốc | Phụ thuộc | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| P0-01 | Quốc Hướng → cả nhóm góp ý → Thu An duyệt độc lập | 09/10 | Chốt scope v1, 3–5 user stories, in/out MVP, 2–3 hành trình nội/liên tỉnh, điều kiện chấp nhận; nhóm có cơ hội góp ý và Thu An xác nhận độc lập bản chốt. Bản nháp AI không thay việc duyệt. | G-02 | Chưa nhận |
| P0-02 | Đức Huy → Nguyễn Huy → Quốc Hướng | 08/10 | Quy tắc lập lịch 1–5 ngày, ràng buộc cứng/mềm, ca thiếu POI/không đủ ngân sách; ít nhất 3 ví dụ input→kết quả mong đợi cho test. | Scope nháp | Chưa nhận |
| P0-03 | Nguyễn Huy → Đức Huy → Quốc Hướng | 09/10 | User flow nhập→xem→đổi điều kiện; wireframe Figma mobile/desktop; trạng thái chờ cold start, thiếu POI, quota, giá chưa xác minh. Link Figma và quyền xem. | P0-01 nháp | Chưa nhận |
| P0-04 | Quang Huy → Thu An → Quốc Hướng | 08/10 | Bảng chi phí: hạng mục nào có nguồn giá thật, hạng mục nào chỉ ước tính/chưa có; đơn vị VND, công thức không ra số âm, ví dụ ngân sách thấp. | Scope nháp | Chưa nhận |
| P0-05 | Thu An → Quang Huy → Quốc Hướng | 08/10 | Ma trận dữ liệu POI/tuyến/RAG với nguồn, giấy phép, attribution, độ tươi; chọn 2–3 nơi khác vùng để nghiệm thu sâu nhưng không giới hạn phạm vi sản phẩm. | Scope nháp | Chưa nhận |
| P1-01 | Quốc Hướng → — → Khánh Hưng | 13/10 | Hoàn thiện ADR stack 0đ, sơ đồ Mermaid và contract input/output; Khánh Hưng kiểm độc lập nội dung và bằng chứng trước khi ghi `Xong`. Chỉ đổi stack nếu có blocker kiểm chứng. | P0-01, P0-04, P0-05 | Chưa nhận |
| P1-02 | Khánh Hưng → — → Quốc Hướng | 17/10 | Spike LangGraph tối thiểu Coordinator→2 node chuyên trách→schema hợp lệ; Docker/local run, health check, fake provider trong test, không cần credential để chạy test. | P1-01 | Chưa nhận |
| P1-03 | Quang Huy → Khánh Hưng → Quốc Hướng | 17/10 | Bảng thử HeiGIT geocoding/POI/route ở Bắc–Trung–Nam (đô thị và nơi ít dữ liệu), mode/tuyến nội-liên tỉnh, quota/429, số call/yêu cầu và nguồn/attribution; test live chỉ khi có key hợp lệ. | G-04; contract v0 | Chưa nhận |
| P1-04 | Đức Huy → Quang Huy → Quốc Hướng | 18/10 | Unit/contract tests cho Planning Agent với fixture giả, không POI trùng, lịch 1–5 ngày, vòng sửa hữu hạn; không phụ thuộc API live. | P0-02, P1-01 | Chưa nhận |
| P1-05 | Thu An → — → Quốc Hướng | 18/10 | Danh mục corpus RAG nhỏ: quyền tái sử dụng, trích dẫn, phạm vi vùng; mẫu truy vấn và thông báo khi thiếu tài liệu. Không scrape/lưu dữ liệu chưa rõ giấy phép. | P0-05 | Chưa nhận |
| P1-06 | Nguyễn Huy → Đức Huy → Quốc Hướng | 18/10 | Prototype Figma có thể duyệt, copy tiếng Việt và các trạng thái lỗi/nguồn; chưa cần code frontend khi contract chưa ổn. | P0-03, P1-01 | Chưa nhận |

## Quyền sở hữu sau seminar

P2–P5 dưới đây là **mốc kỹ thuật tham khảo**, không phải các buổi họp hoặc lời hứa tiến độ cứng. Chặng 2 tuần và lịch Meet ở [TEAM_RHYTHM.md](TEAM_RHYTHM.md); nếu thực tế lệch, nhóm điều chỉnh board thay vì giữ hai lịch mâu thuẫn.

| Pha | Chủ trì | Nhóm triển khai và điểm bàn giao |
| --- | --- | --- |
| P2, 21/10–03/11: vertical slice | Khánh Hưng tích hợp; Quốc Hướng duyệt cuối | Thu An POI/provenance → Đức Huy Planning → Quang Huy Budget → Khánh Hưng API/LangGraph; Nguyễn Huy client thử/UI tối thiểu. Có ít nhất một ca API live có nguồn, test fake tái lập và trace. |
| P3, 04–17/11: MVP | Nguyễn Huy frontend; Khánh Hưng API/deploy; Quốc Hướng duyệt cuối | Ba owner domain hoàn thiện từng phần; Quốc Hướng kiểm ranh giới/UX và quyết định merge cuối cho phần của năm thành viên. Deploy Free chỉ sau cổng G-04; nếu chưa có tài khoản/remote thì vẫn có local demo. |
| P4, 18/11–01/12: đánh giá | Thu An rubric chất lượng; Quang Huy chi phí/latency; Quốc Hướng duyệt cuối | Đức Huy test logic; Nguyễn Huy E2E; Khánh Hưng reliability/chuyển host; Quốc Hướng kiểm an toàn, scope và báo cáo sai lệch. Giữ nguyên bộ 12 ca, không chọn lại để làm đẹp tỷ lệ. |
| P5, 02–10/12: báo cáo/vấn đáp | Quốc Hướng điều phối và duyệt cuối phần của thành viên | Mỗi người viết phần mình và kiểm chéo; phần Hướng viết cần một thành viên duyệt độc lập. Khánh Hưng bàn giao hướng dẫn chạy; Thu An biên tập; cả 6 luyện nói và xử lý demo lỗi. Ngày 10/12 là **mốc đóng băng nội bộ**, trước mục tiêu đồ án khoảng 15/12 vẫn chưa được giảng viên xác nhận. |

## Quy tắc nghiệm thu và bàn giao

1. Với **đầu ra chính** cần chốt, owner gửi file/link hoặc cách chạy và kết quả thực tế để người khác có thể xem lại; bản nháp trao đổi tự nhiên, không phải qua đủ mọi cột. Với code: test phù hợp và hướng dẫn chạy; với tài liệu: nguồn/giả định phân biệt rõ.
2. Người kiểm chéo hỗ trợ rà kỹ thuật, không tự chốt Done cho phần của thành viên khác; **Quốc Hướng review chính và duyệt cuối**. Việc Quốc Hướng tự làm phải được người khác kiểm độc lập và xác nhận, không tự duyệt. Nếu chưa có account, thông báo GV hoặc repo remote, ghi `Chặn` đúng nguyên nhân, không ghi `Xong` giả.
3. Đối với API/LLM, dữ liệu live phải có nguồn và thời điểm; fixture/replay phải dán nhãn là test. Giá, lịch xe và giờ mở cửa không có nguồn thì là “ước tính/chưa xác minh”.
4. Khi có thông báo giảng viên hoặc giờ rảnh thực tế khác giả định G-01/G-02, Hướng báo nhóm và điều chỉnh mốc, tải, owner sớm; việc gấp được xử lý ngay thay vì chờ kỳ Zalo tiếp theo. Phần thực hành sẽ được lập kế hoạch riêng sau khi có đầu bài thật.

## Nhật ký bằng chứng khởi tạo — snapshot lịch sử 04/10/2026

| Hạng mục | Bằng chứng đã có trong working tree | Chưa được phép kết luận |
| --- | --- | --- |
| P0/P1 tài liệu | [Phạm vi MVP](../scope/mvp-v0.md), [ADR-001](../architecture/adr-001-zero-cost-portable.md), [API contract v0](../architecture/api-contract-v0.md) là bản nháp có thể review. | Chưa có chữ ký/duyệt của cả nhóm, chưa có kết quả HeiGIT/Gemini live. |
| Backend P1 spike | [`backend/README.md`](../../backend/README.md) và mã FastAPI/Pydantic/LangGraph có fixture dev/test; Python 3.13 local **19 tests passed**, Ruff lint và format check pass. Mặc định live trả `503` vì chưa có adapter thật. | Chưa có HeiGIT/Gemini/RAG/replan/UI; Docker daemon trên máy khởi tạo chưa chạy nên chưa build image; owner Khánh Hưng và reviewer Quốc Hướng vẫn cần nhận/duyệt. |
| Seminar S1 | Repo `seminar/` riêng đã có `outline.md`, `demo/` và workflow ở gốc repo. Trên máy khởi tạo: `python -m pytest -q` trong `seminar/demo` cho **11 passed**; chạy riêng `examples/bug_reproduction.py` cho **1 failed có chủ đích**. | Chưa có slide/báo cáo nộp, chưa chạy trên máy thứ hai, chưa có GitHub Actions run online; owner và người duyệt cuối chưa xác nhận. |
| Hai repo GitHub | Tại snapshot 04/10, `project/` và `seminar/` có remote, `main`/`develop` và đều **private**; thay đổi lúc đó còn ở local. Ngày 05/10 các bản nháp đã được push lên `develop`, có draft PR sang `main`. | Không suy CI đạt, các task đã được owner nhận hoặc cả nhóm đã đọc được tài liệu. Cần G-03 kiểm quyền và quota/spending limit private Actions trước khi chạy. |
| Dữ liệu/triển khai | Chưa thấy key/cấu hình provider trong repo; Docker CLI có nhưng daemon trên máy khởi tạo chưa chạy. | Không tuyên bố demo live, deploy, độ phủ toàn quốc hay điều kiện 0đ của tài khoản đã được xác minh. |

Khi owner nhận, người kiểm chéo (nếu có) phản hồi và người duyệt cuối xác nhận, ghi ngày, link PR/run/biên bản vào đúng task; không xóa các giới hạn đã quan sát để làm đẹp tiến độ.
