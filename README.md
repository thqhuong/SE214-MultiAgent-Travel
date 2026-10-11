# SE214 — Multi-Agent Travel Planner

Đồ án Công nghệ phần mềm chuyên sâu: tư vấn và lập lịch du lịch 1–5 ngày cho điểm đến bất kỳ tại Việt Nam. Đây là repo **đồ án**; seminar ở [repo riêng](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance).

> Trạng thái triển khai: đã có đặc tả v0 và backend spike chạy local với dữ liệu thử; thiết kế đích v1 được thống nhất ngày 07/10/2026. Dữ liệu live, giao diện, deploy và CI online chưa có kết quả nghiệm thu.

## Thiết kế v1

[Tổng quan thiết kế](docs/planning/DESIGN_V1.md) giữ stack cốt lõi, chọn SQLite FTS5 + BM25 cho RAG và bổ sung timeline đi/về, chi phí theo số lượng, validator độc lập, cơ chế phản hồi giữa agent và đánh giá có baseline. Các tài liệu này là cơ sở triển khai dùng chung cho nhóm; trạng thái task và kết quả thực tế được theo dõi riêng.

- Đọc [Scope v1](docs/scope/mvp-v1.md) → [Domain chuyến đi](docs/srs/trip-domain-v1.md) → [API contract v1](docs/architecture/api-contract-v1.md).
- Kiến trúc: [ADR-002](docs/architecture/adr-002-planning-and-agent-design.md), [thiết kế agent/DI/validator](docs/architecture/system-design-v1.md), [chính sách provider và RAG](docs/data/provider-policy-v1.md).
- Kiểm chất lượng: [giao thức đánh giá](docs/evaluation/protocol-v1.md), [12 ca](docs/evaluation/cases-v1.md), [truy vết yêu cầu](docs/srs/traceability-v1.md).

API đích là `/api/v2`; `/api/v1` vẫn theo [contract v0](docs/architecture/api-contract-v0.md) của spike. Backend README bên dưới mô tả khả năng đang có; chưa có endpoint v2 để gọi thử. Chuyến v1 mặc định khứ hồi, gồm ngày di chuyển, tách phương tiện liên tỉnh/tại chỗ và công khai giả định khi nguồn không đủ.

## Phân công và phối hợp

**Phân công đã chốt ngày 06/10/2026:** 4 người tập trung seminar, 2 người tập trung đồ án; sau seminar cả nhóm cùng làm đồ án. [WORKBOARD](docs/planning/WORKBOARD.md) quản lý Owner, đầu ra và mốc nội bộ; Quốc Hướng là trưởng nhóm và người kiểm duyệt duy nhất. [CONFIRMATIONS](docs/planning/CONFIRMATIONS.md) tập trung thông tin còn mở về lịch môn học, nhận việc, quyền truy cập, dịch vụ và artifact trước live/benchmark.

**Sprint 1 — 06–18/10:** [Kế hoạch sprint](docs/planning/SPRINT_01.md) quy định đầu ra đầu tiên của cả sáu người; [thông báo sprint](docs/planning/SPRINT_01_KICKOFF.md) tóm tắt việc chung. Các mốc là lịch nội bộ.

| Thành viên | Việc khởi động |
| --- | --- |
| **Quốc Hướng** (trưởng nhóm) | Seminar: outline, điều phối/diễn tập; G-01–G-03 và kiểm duyệt toàn nhóm. |
| **Đức Huy** | Seminar: S-03 testing, S-05 automation/CI. |
| **Nguyễn Huy** | Seminar: S-02 demo, S-04 maintenance, S-08 dự phòng. |
| **Quang Huy** | Đồ án — **backend/DevOps**: G-04 cổng 0đ; P1-07 FastAPI/provider ports, local/Docker và cấu hình CI/deploy. |
| **Thu An** | Đồ án — **dữ liệu/RAG/LangGraph**: P0-05 nguồn/giấy phép; P1-02 spike agent nối contract v0. |
| **Khánh Hưng** | Seminar: S-06 nguồn/chất lượng, S-07 slide. |

Figma, Planning tests và Budget của nhóm seminar chuyển sang sau seminar. Quang Huy giữ API/provider/môi trường chạy; Thu An giữ dữ liệu và luồng agent, phối hợp theo contract v0.

Nhóm nhắn tiến độ tự nhiên khoảng 3 ngày/lần và [họp Google Meet 2 tuần/lần](docs/planning/TEAM_RHYTHM.md); blocker ảnh hưởng người khác được báo ngay. Phản hồi và bằng chứng thực tế là căn cứ cập nhật board. Không có mẫu báo cáo hay Daily Scrum bắt buộc.

## Làm việc trong repo

- `develop` giữ bản đang làm, `main` giữ bản đã review. Tạo nhánh riêng từ `develop`, mở PR về `develop` và ghi ID task cùng cách xem/chạy đầu ra. Đây là quy ước nhóm; repo private trên GitHub Free chưa có branch protection để cưỡng chế.
- Owner gửi thẳng PR/đầu ra và cách kiểm tra cho Quốc Hướng. Hướng là người kiểm duyệt duy nhất và chốt `Xong`; phần Hướng làm cũng được Hướng tự kiểm tra bằng chứng trước khi chốt, theo [WORKBOARD](docs/planning/WORKBOARD.md).
- Không commit API key, dữ liệu nhạy cảm hoặc xem fixture là dữ liệu du lịch thật. Chưa chạy GitHub Actions/deploy trước khi kiểm cổng chi phí 0 đồng G-03/G-04.

## Tài liệu và chạy thử

- Nền spike: [Scope v0](docs/scope/mvp-v0.md) · [ADR kiến trúc/0 đồng](docs/architecture/adr-001-zero-cost-portable.md) · [API contract v0](docs/architecture/api-contract-v0.md). Thiết kế đích xem bộ v1 phía trên.
- [Backend spike: cài, chạy và test local](backend/README.md). Frontend chưa có ứng dụng chạy.
- [WORKBOARD — task seminar/đồ án](docs/planning/WORKBOARD.md) · [Các mục cần xác nhận](docs/planning/CONFIRMATIONS.md) · [Nhịp làm việc nhóm](docs/planning/TEAM_RHYTHM.md)

Phần thực hành được lập kế hoạch theo đầu bài hiện hành tại G-01 trong CONFIRMATIONS; không suy danh sách lab từ đề cương cũ thành nhiệm vụ đã giao.
