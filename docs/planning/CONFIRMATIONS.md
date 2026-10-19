# SE214 — Các xác nhận và điều kiện vận hành

> Cập nhật **13/10/2026**; kế hoạch bắt đầu **13/10/2026**. Đây là nơi duy nhất theo dõi G-01–G-04. [WORKBOARD](WORKBOARD.md) quản lý task S/P và đầu ra từng sprint. Giữ trạng thái theo bằng chứng thực tế; phân công/lịch không tự xác nhận nhận việc, tài khoản hay hoàn thành.

## Xác nhận đang theo dõi

| ID | Owner | Mốc nội bộ | Đầu ra/điều kiện xác nhận | Trạng thái |
| --- | --- | --- | --- | --- |
| G-01 | Quốc Hướng | Theo dõi từ 13/10, trước nộp chính thức | Lưu thông báo hiện hành về hạn/rubric/thời lượng/định dạng. 20/10 seminar, khoảng 15/12 đồ án và 30 phút seminar là mốc/giả định nội bộ; theo xác nhận 04/10 chưa có thông báo chính thức. | Chặn — chờ thông báo |
| G-02 | Quốc Hướng | 13/10 và khi capacity thay đổi | Thành viên xác nhận nhận việc, giờ thực tế, kỹ năng/hạn môn khác/blocker. Dùng 10–12 giờ/người/tuần làm căn cứ phân tải; Hướng điều chỉnh theo phản hồi, không coi đây là cam kết của từng người. | Chưa nhận |
| G-03 | Quốc Hướng | Từ 13/10, trước Actions online/chia sẻ repo | Đủ 6 người xác nhận truy cập repo; kiểm branch/PR/quota/spending limit Actions giữ 0đ. Quyền và lời mời đã kiểm ngày 13/10 ở bảng bên dưới; lời mời chưa chấp nhận không chứng minh truy cập, workflow_dispatch/file có sẵn không chứng minh CI đã chạy. | Chặn — chờ chấp nhận lời mời và kiểm Actions |
| G-04 | Nguyễn Huy | Sau seminar, trước khi bật live/deploy/benchmark model; kiểm lại khi tài khoản/cấu hình thay đổi | Checklist tài khoản thật/ngày kiểm, đã che secret: Render Free không phương thức thanh toán, Cloudflare Pages Free, HeiGIT Standard/capability/quota, Gemini Free/no paid billing. Quang Huy cung cấp cấu hình frontend. Không đạt thì ghi Chặn và dùng local/fake có nhãn. | Chưa nhận |

## Quyền và lời mời repo — kiểm ngày 13/10/2026

Đối chiếu GitHub REST API lúc **08:32 ngày 13/10/2026 (UTC+7)**. Quốc Hướng cung cấp các handle bên dưới; cả năm tài khoản tồn tại trên GitHub. Quyền cộng tác cấp cho thành viên là **Write**. Trạng thái của từng repo được ghi riêng; lời mời đang chờ chưa đồng nghĩa đã có quyền truy cập.

| Thành viên | GitHub | Repo đồ án | Repo seminar |
| --- | --- | --- | --- |
| Quốc Hướng | `thqhuong` | Đã có quyền Admin | Đã có quyền Admin |
| Quang Huy | `phamhuy273` | Mời Write — chờ chấp nhận | Mời Write — chờ chấp nhận |
| Khánh Hưng | `by-hung` | Mời Write — chờ chấp nhận | Mời Write — chờ chấp nhận |
| Nguyễn Huy | `WuyWuy` | Mời Write — chờ chấp nhận | Mời Write — chờ chấp nhận |
| Thu An | `HaBinhLam` | Mời Write — chờ chấp nhận | Mời Write — chờ chấp nhận |
| Đức Huy | `dhuyy-06` | Đã có quyền Write | Mời lại Write — chờ chấp nhận |

- [Repo đồ án](https://github.com/thqhuong/SE214-MultiAgent-Travel): API xác nhận `thqhuong` và `dhuyy-06` là collaborator; bốn lời mời Write chưa hết hạn. ID lời mời: Quang Huy `337415924`, Khánh Hưng `337415930`, Nguyễn Huy `337415933`, Thu An `337415937`.
- [Repo seminar](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance): API xác nhận `thqhuong` là collaborator; năm lời mời Write chưa hết hạn. ID lời mời: Quang Huy `337415941`, Khánh Hưng `337415945`, Nguyễn Huy `337415946`, Thu An `337415951`, Đức Huy `337416012`.
- Lời mời seminar cũ của Đức Huy `336124918` có `expired=true`; đã hủy lời mời hết hạn và gửi lại ngày 13/10. Quyền Write hiện có của Đức Huy tại repo đồ án được giữ nguyên.
- Kiểm bằng `GET /repos/{owner}/{repo}/collaborators` và `GET /repos/{owner}/{repo}/invitations` sau khi thêm. Lần này chưa kiểm quota/spending Actions hoặc chạy workflow; G-03 tiếp tục chờ các điều kiện còn thiếu. Trạng thái bảng này là bằng chứng tại thời điểm kiểm, cần đối chiếu khi thành viên chấp nhận lời mời.

## Snapshot quyền repo — lịch sử 06/10/2026

Hai repo project/seminar private khi kiểm chỉ có `thqhuong` hoạt động. Lời mời `dhuyy-06` gửi 05/10 còn chờ chấp nhận; bốn username còn lại chờ bổ sung. Đây là snapshot có ngày, cần kiểm lại đủ sáu người trước khi chốt G-03; không suy quyền hiện tại từ ảnh lịch sử. Link repo chỉ dùng được sau khi có quyền, và link chia sẻ phải trỏ đúng bản chứa tài liệu v1.

## Điều kiện artifact trước live và benchmark

- Theo [provider policy v1](../data/provider-policy-v1.md), lưu capability/limits/nguồn/freshness/attribution trên account thật trước live; nguồn corpus/catalog rõ quyền sử dụng. Nguồn thiếu quyền giữ chưa nhập, không biến fixture thành dữ liệu thực.
- Trước benchmark, theo [protocol](../evaluation/protocol-v1.md) khóa 12 cases, oracle, facts, corpus/index, gold, cấu hình/model/commit và manifest có hash. Hướng kiểm bằng chứng; chưa đủ artifact thì kiểm fake harness/giao thức, chưa công bố kết quả benchmark.
- Live smoke kiểm miền/vùng ít dữ liệu, mode, quota và độ trễ có ngày; báo riêng benchmark. Giá/clock/nguồn chưa đủ căn cứ thể hiện estimate/unavailable đúng contract.
- Xác nhận kết quả bằng link/file/log an toàn, che key/PII. Hướng cập nhật đúng G-ID; chi tiết thử nghiệm kỹ thuật gắn requirements/checks trong [traceability](../srs/traceability-v1.md), không mở thêm cấp duyệt.
