# SE214 — Multi-Agent Travel Planner

Đồ án Công nghệ phần mềm chuyên sâu: tư vấn và lập lịch du lịch 1–5 ngày cho điểm đến bất kỳ tại Việt Nam. Đây là repo **đồ án**; seminar ở [repo riêng](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance).

> Trạng thái 05/10/2026: đã có đặc tả v0 và backend spike chạy local với dữ liệu thử. Chưa có dữ liệu du lịch live, giao diện, deploy hoặc CI online được xác nhận. Hạn nộp chính thức chưa được thông báo.

## Bắt đầu từ việc của bạn

**Phân công đã chốt ngày 06/10/2026:** 4 người tập trung seminar, 2 người tập trung đồ án; sau seminar cả nhóm cùng làm đồ án. Từng bạn vẫn cần xác nhận nhận việc. Xem [WORKBOARD](docs/planning/WORKBOARD.md) để biết Owner, đầu ra và mốc nội bộ; Quốc Hướng là người kiểm duyệt duy nhất.

**Việc bắt đầu tối 06/10:** [Sprint 1 — 06–18/10](docs/planning/SPRINT_01.md) có đầu ra cụ thể của cả sáu người; [tin nhắn phổ biến nhóm](docs/planning/SPRINT_01_KICKOFF.md) để Hướng gửi. Các mốc là lịch nội bộ, chưa phải hạn của giảng viên.

| Thành viên | Việc khởi động |
| --- | --- |
| **Quốc Hướng** (trưởng nhóm) | Seminar: outline, điều phối/diễn tập; G-01–G-03 và kiểm duyệt toàn nhóm. |
| **Đức Huy** | Seminar: S-03 testing, S-05 automation/CI. |
| **Nguyễn Huy** | Seminar: S-02 demo, S-04 maintenance, S-08 dự phòng. |
| **Quang Huy** | Đồ án — **backend/DevOps**: G-04 cổng 0đ; P1-07 FastAPI/provider ports, local/Docker và cấu hình CI/deploy. |
| **Thu An** | Đồ án — **dữ liệu/RAG/LangGraph**: P0-05 nguồn/giấy phép; P1-02 spike agent nối contract v0. |
| **Khánh Hưng** | Seminar: S-06 nguồn/chất lượng, S-07 slide. |

Figma, Planning tests và Budget của nhóm seminar chuyển sang sau seminar. Quang Huy giữ API/provider/môi trường chạy; Thu An giữ dữ liệu và luồng agent, phối hợp theo contract v0.

Hãy xác nhận khả năng nhận việc, thời gian có thể dành và vướng mắc trên Zalo để Quốc Hướng cân lại bảng. Nhóm nhắn tiến độ tự nhiên khoảng 3 ngày/lần và [họp Google Meet 2 tuần/lần](docs/planning/TEAM_RHYTHM.md); blocker ảnh hưởng người khác thì báo ngay. Không có mẫu báo cáo hay Daily Scrum bắt buộc.

## Làm việc trong repo

- `develop` giữ bản đang làm, `main` giữ bản đã review. Tạo nhánh riêng từ `develop`, mở PR về `develop` và ghi ID task cùng cách xem/chạy đầu ra. Đây là quy ước nhóm; repo private trên GitHub Free chưa có branch protection để cưỡng chế.
- Owner gửi thẳng PR/đầu ra và cách kiểm tra cho Quốc Hướng. Hướng là người kiểm duyệt duy nhất và chốt `Xong`; phần Hướng làm cũng được Hướng tự kiểm tra bằng chứng trước khi chốt, theo [WORKBOARD](docs/planning/WORKBOARD.md).
- Không commit API key, dữ liệu nhạy cảm hoặc xem fixture là dữ liệu du lịch thật. Chưa chạy GitHub Actions/deploy trước khi kiểm cổng chi phí 0 đồng G-03/G-04.

## Tài liệu và chạy thử

- [Phạm vi MVP](docs/scope/mvp-v0.md) · [ADR kiến trúc/0 đồng](docs/architecture/adr-001-zero-cost-portable.md) · [API contract v0](docs/architecture/api-contract-v0.md)
- [Backend spike: cài, chạy và test local](backend/README.md). Frontend chưa có ứng dụng chạy.
- [WORKBOARD — nguồn phân công/trạng thái duy nhất](docs/planning/WORKBOARD.md) · [Nhịp làm việc nhóm](docs/planning/TEAM_RHYTHM.md)

Phần thực hành học kỳ này chưa có đầu bài chính thức; repo không lập hoặc phân công sáu lab từ đề cương cũ.
