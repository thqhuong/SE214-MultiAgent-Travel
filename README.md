# SE214 — Multi-Agent Travel Planner

Đồ án Công nghệ phần mềm chuyên sâu: tư vấn và lập lịch du lịch 1–5 ngày cho điểm đến bất kỳ tại Việt Nam. Đây là repo **đồ án**; seminar ở [repo riêng](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance).

> Trạng thái 05/10/2026: đã có đặc tả v0 và backend spike chạy local với dữ liệu thử. Chưa có dữ liệu du lịch live, giao diện, deploy hoặc CI online được xác nhận. Hạn nộp chính thức chưa được thông báo.

## Bắt đầu từ việc của bạn

Các việc dưới đây là **phân công đề xuất**, chưa tự động coi là đã nhận hay hoàn thành. Seminar được ưu tiên trong chặng 05–18/10; phần đồ án tuần này là bản nháp ngắn để chốt phạm vi. Xem [WORKBOARD](docs/planning/WORKBOARD.md) để biết đầu ra, mốc nội bộ, phụ thuộc và người review của từng ID.

| Thành viên | Việc khởi động |
| --- | --- |
| **Quốc Hướng** (trưởng nhóm) | G-01–G-03, S-01; tổng hợp P0-01 và review đầu ra chính của năm bạn. |
| **Đức Huy** | S-03 (chiến lược test), kiểm chéo S-02; P0-02 (quy tắc lịch và ca test). |
| **Nguyễn Huy** | S-04 (bảo trì/refactor), kiểm chéo S-03; P0-03 (flow/wireframe Figma). |
| **Quang Huy** | S-05 (automation/CI); P0-04 (bảng giá có nguồn/ước tính). |
| **Thu An** | Duyệt độc lập S-01, S-06 rồi S-07 (nguồn/slide); P0-05 (nguồn POI/tuyến/RAG). |
| **Khánh Hưng** | S-02 (demo test local), G-04 (cổng 0 đồng); P1-02 chỉ sau P1-01 và khi seminar cho phép. |

Hãy xác nhận khả năng nhận việc, thời gian có thể dành và vướng mắc trên Zalo để Quốc Hướng cân lại bảng. Nhóm nhắn tiến độ tự nhiên khoảng 3 ngày/lần và [họp Google Meet 2 tuần/lần](docs/planning/TEAM_RHYTHM.md); blocker ảnh hưởng người khác thì báo ngay. Không có mẫu báo cáo hay Daily Scrum bắt buộc.

## Làm việc trong repo

- `develop` giữ bản đang làm, `main` giữ bản đã review. Tạo nhánh riêng từ `develop`, mở PR về `develop` và ghi ID task cùng cách xem/chạy đầu ra. Đây là quy ước nhóm; repo private trên GitHub Free chưa có branch protection để cưỡng chế.
- Quốc Hướng review chính và duyệt cuối đầu ra của năm thành viên khác. PR/task do Quốc Hướng làm cần một thành viên khác review độc lập. Chỉ ghi `Xong` khi có đầu ra và xác nhận theo [WORKBOARD](docs/planning/WORKBOARD.md).
- Không commit API key, dữ liệu nhạy cảm hoặc xem fixture là dữ liệu du lịch thật. Chưa chạy GitHub Actions/deploy trước khi kiểm cổng chi phí 0 đồng G-03/G-04.

## Tài liệu và chạy thử

- [Phạm vi MVP](docs/scope/mvp-v0.md) · [ADR kiến trúc/0 đồng](docs/architecture/adr-001-zero-cost-portable.md) · [API contract v0](docs/architecture/api-contract-v0.md)
- [Backend spike: cài, chạy và test local](backend/README.md). Frontend chưa có ứng dụng chạy.
- [WORKBOARD — nguồn phân công/trạng thái duy nhất](docs/planning/WORKBOARD.md) · [Nhịp làm việc nhóm](docs/planning/TEAM_RHYTHM.md)

Phần thực hành học kỳ này chưa có đầu bài chính thức; repo không lập hoặc phân công sáu lab từ đề cương cũ.
