# Các thông tin và điều kiện cần xác nhận

> Cập nhật ngày 07/10/2026 (Asia/Saigon). Đây là đầu mối tập trung các thông tin còn mở để trưởng nhóm tổng hợp và xác nhận bằng nguồn hoặc phản hồi thực tế. [Thiết kế v1](DESIGN_V1.md) đã được thống nhất ngày 07/10; không cần chọn lại stack, semantics hoặc ngưỡng đánh giá. Xác nhận thiết kế không thay cho kết quả triển khai, nhận việc hay quyền sử dụng dịch vụ/dữ liệu.

## 1. Lịch, nhân sự và điều kiện dịch vụ

Các ID G-01–G-04 được chuyển từ WORKBOARD sang đây, giữ nguyên Owner và trạng thái. [WORKBOARD](WORKBOARD.md) tiếp tục quản lý task seminar/đồ án và tham chiếu các điều kiện này khi có phụ thuộc.

| ID | Owner | Hạn nhắc nội bộ | Nội dung cần xác nhận / điều kiện khép | Trạng thái |
| --- | --- | --- | --- | --- |
| G-01 | Quốc Hướng | Theo dõi hằng tuần từ 06/10 | Thông báo hiện hành của giảng viên: hạn seminar/đồ án, thời lượng trình bày và hỏi đáp, rubric, định dạng nộp và đầu bài thực hành. Snapshot 04–06/10 chưa có thông báo. Kế hoạch đang dùng seminar khoảng 20/10, đồ án khoảng 15/12 và seminar 30 phút như mốc/định hướng nội bộ; cần lưu nguồn chính thức rồi đối chiếu và điều chỉnh kế hoạch. Không lập sáu lab từ đề cương 2023 khi chưa có đầu bài. | Chặn — chờ thông báo |
| G-02 | Quốc Hướng | 06/10 | Phản hồi của từng thành viên về việc nhận task, thời gian dành cho SE214, kỹ năng, hạn môn khác và quyền truy cập repo/Figma/API. Phân công 4 seminar/2 đồ án đã chốt; chấp thuận thiết kế không có nghĩa các owner đã bắt đầu. Trưởng nhóm tổng hợp phản hồi và cân tải trước khi bổ sung đầu ra v1 vào task hiện có. | Chưa nhận |
| G-03 | Quốc Hướng | 06/10, điều chỉnh theo lúc nhận đủ username | Hai repo GitHub là PRIVATE, có `main`/`develop`. Cần đủ sáu thành viên nhận lời mời; snapshot 06/10 mới có Hướng (`thqhuong`) hoạt động, lời mời Đức Huy (`dhuyy-06`) gửi 05/10 chờ chấp nhận, bốn username còn lại chưa có. Kiểm quyền PR/branch và quota/spending limit Actions để giữ 0 đồng trước run online. Workflow hiện chỉ `workflow_dispatch`; push hoặc PR không chứng minh CI online đã chạy. | Chặn — chờ quyền truy cập và kiểm Actions |
| G-04 | Quang Huy | 10/10 — kiểm bước đầu | Bằng chứng trên tài khoản thật, đã che secret: Render Free không thêm phương thức thanh toán, Cloudflare Pages Free, HeiGIT Standard key và capability/quota hosted, Gemini Free/no paid billing. Chỉ xác minh dịch vụ khi cần; điều kiện không đạt thì ghi blocker và dùng local/fake cho phát triển. Không gửi key qua repo/tin nhắn. | Chưa nhận |

## 2. Các artifact phải chốt trước hoạt động tương ứng

Đây là các quyết định vận hành cần trưởng nhóm kiểm tra khi artifact thực tế được bàn giao, không phải câu hỏi về thiết kế đã thống nhất và không tạo thêm task hoặc cấp duyệt.

| Mục | Nội dung cần chốt | Đầu ra cung cấp căn cứ | Liên quan |
| --- | --- | --- | --- |
| Nguồn và dữ liệu | Danh mục nguồn POI/tuyến/giá/corpus được phép dùng; giấy phép, attribution, phạm vi vùng, thời điểm cập nhật và căn cứ các ranges/assumptions. Chưa coi danh sách ứng viên hoặc source URL là quyền thu thập/tái sử dụng. | Source inventory, license/terms, catalog/corpus có phiên bản và phạm vi sử dụng; provider capability đã kiểm theo tài khoản. | P0-05, P1-03, P1-05; [provider policy](../data/provider-policy-v1.md). |
| Benchmark | Input/facts của 12 scenario, nhãn/oracle, corpus và relevance gold, manifest/hash, cấu hình model/prompts/validator, người chấm và quy tắc che nhãn. Các artifact này chưa được tạo/khóa từ việc có tài liệu giao thức. | Bundle và manifest versioned đã kiểm trước khi chạy; không tự điền hash/kết quả mẫu. | P4; [giao thức](../evaluation/protocol-v1.md), [cases](../evaluation/cases-v1.md), [truy vết](../srs/traceability-v1.md). |
| Lịch họp và tải thực tế | Giờ Meet cho các ngày nội bộ đã lên lịch; điều chỉnh tải hoặc mốc khi có xung đột/đầu bài mới. Không cần xác nhận lại nhịp Zalo khoảng ba ngày và Meet hai tuần đã thống nhất. | Phản hồi trên kênh nhóm và cập nhật mốc/Owner tại WORKBOARD khi có thay đổi. | G-01/G-02; [nhịp nhóm](TEAM_RHYTHM.md), [Sprint 1](SPRINT_01.md). |

## 3. Cập nhật và phạm vi áp dụng

Khi có xác nhận, ghi ngày, kết luận và link/bằng chứng đã che thông tin nhạy cảm ngay tại mục tương ứng; cập nhật WORKBOARD nếu thay đổi task hoặc lịch. Không cần lặp danh sách câu hỏi ở mỗi tài liệu kỹ thuật. Các file chuyên môn tiếp tục mô tả yêu cầu, invariant và thủ tục kiểm tra dùng chung.

G-01/G-02 không ngăn review hoặc tích hợp tài liệu đã thống nhất. G-03/G-04 và quyền nguồn là điều kiện cho hoạt động online/live tương ứng; phát triển và test local/fake vẫn thực hiện được. Benchmark chỉ bắt đầu khi bundle/manifest/gold đủ căn cứ theo giao thức.

Việc chuẩn bị PR vào `main` không tự triển khai `/api/v2`, chạy Actions/deploy hoặc đánh dấu các task là `Xong`.
