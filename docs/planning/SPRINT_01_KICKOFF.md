# Thông báo Sprint 1 SE214 — 06–18/10/2026

> Nội dung dùng chung cho nhóm, đi kèm [kế hoạch Sprint 1](SPRINT_01.md), outline/theory 30 phút, nguồn và demo. Tài liệu này tóm tắt kế hoạch; trạng thái bàn giao và nhận việc được cập nhật theo phản hồi thực tế.

Sprint 1 SE214 từ tối 06/10 đến buổi Meet 18/10 tập trung chuẩn bị seminar Testing and Maintenance 30 phút để diễn tập, đồng thời hai owner đồ án tiếp nhận nền backend/graph và kiểm nguồn. Ngày 19/10 kiểm bản seminar sẵn sàng. Các mốc là lịch nội bộ; thông tin còn mở về lịch môn học, nhận việc và quyền dịch vụ được tập trung tại [CONFIRMATIONS](CONFIRMATIONS.md).

Phân công giữ bốn người seminar, hai người đồ án. Đầu ra khởi động của từng người:

- **Đức Huy:** đọc phần testing/automation trong theory; lập bảng 5 ca test gồm input, kết quả mong đợi, lỗi được bảo vệ và ca đã có/đề xuất. Dùng test đang có làm nền.
- **Nguyễn Huy:** chạy demo pytest trên máy owner, gửi phiên bản Python và log suite thường/test lỗi riêng. Nếu chưa chạy được thì ghi đúng bước đang vướng; đọc thêm ví dụ sửa lỗi/refactor.
- **Khánh Hưng:** dựng khung slide theo năm phần trong outline; phác ba ý quality và nguồn/ví dụ tương ứng. Phiên đầu chỉ cần khung slide.
- **Quang Huy:** đọc README backend, kiểm Python/venv, thử test và Ruff nếu sẵn. Gửi note môi trường/kết quả hoặc lỗi, ghi các tài khoản dịch vụ đang có; chưa cần deploy hay gọi API live.
- **Thu An:** đọc graph/provider/contract, lập bảng bốn node với input/output, phần fake và phần còn thiếu; phác danh sách nguồn POI/tuyến/RAG. Chưa thu thập corpus.
- **Quốc Hướng — trưởng nhóm:** bàn giao tài liệu, xử lý quyền repo, kiểm outline 30 phút và tổng hợp phản hồi/blocker. Các đầu ra chính gửi thẳng trưởng nhóm để nghiệm thu theo WORKBOARD.

Mỗi người dành khoảng 30–60 phút nếu sắp xếp được để có đầu ra đầu tiên. G-02 tại CONFIRMATIONS tổng hợp phản hồi nhận việc/tải để cân lịch; nhóm trao đổi tự nhiên, không có mẫu báo cáo hay giờ chốt cứng.

Các mốc: 07/10 demo local; 10/10 nội dung seminar và kiểm account bước đầu; 11–12/10 nguồn/slide nháp và bảng nguồn đồ án; 16/10 demo dự phòng; 17/10 hai bản nháp spike; 18/10 Meet để diễn tập/review. Giờ họp được thống nhất trên kênh nhóm theo CONFIRMATIONS.

Khi thiếu quyền GitHub, nhóm dùng đầu mối G-03 và đọc tài liệu đã bàn giao để tiếp tục làm nháp. Cập nhật tiến độ khoảng ba ngày/lần, blocker ảnh hưởng nhau được báo ngay. Actions/deploy chỉ chạy sau khi các điều kiện 0 đồng tương ứng được kiểm.
