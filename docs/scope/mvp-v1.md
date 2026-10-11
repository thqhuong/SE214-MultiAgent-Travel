# Phạm vi MVP v1 — Lập kế hoạch có ràng buộc và nguồn

> Thiết kế đã được thống nhất ngày 07/10/2026 để cả nhóm triển khai. Đây chưa phải thông báo/rubric hiện hành của giảng viên hoặc kết quả thực thi. [Scope v0](mvp-v0.md) và backend `/api/v1` là nền spike; thiết kế đích dùng [API `/api/v2`](../architecture/api-contract-v1.md).

## 1. Giá trị và người dùng

Người lập chuyến đi Việt Nam 1–5 ngày cần lịch theo ngày có thời gian hợp lý, dự toán đủ khoản và giải thích vì sao phương án phù hợp. Điểm khác biệt cần đánh giá là phối hợp lựa chọn địa điểm, lập lịch và điều chỉnh chi phí có ràng buộc, cùng khả năng truy nguồn và nêu giới hạn dữ liệu.

Nhận địa danh bất kỳ tại Việt Nam, không whitelist tỉnh/thành. Chất lượng phụ thuộc dữ liệu/mode; địa phương thiếu nguồn được xử lý minh bạch, không biến bộ ca nghiệm thu thành phạm vi sản phẩm. Nhóm 6 người giữ phân công đã chốt; các xác nhận vận hành được theo dõi tại [Đầu mối xác nhận](../planning/CONFIRMATIONS.md).

| ID | User story | Chấp nhận khi |
| --- | --- | --- |
| US-01 | Nhập chuyến đi, số người, tổng ngân sách, sở thích và phương tiện. | Làm rõ địa danh mơ hồ; giải thích ngày gồm đi/về, một chiều/khứ hồi và mode liên tỉnh/tại chỗ. |
| US-02 | Nhận lịch thực hiện được theo các dữ liệu/giả định đã nêu. | Có timeline, điểm neo, nguồn thời gian/ước tính; không gọi lịch thiếu thời gian chặng bắt buộc là khả thi. |
| US-03 | Biết chi phí nhóm và những phần chưa chắc chắn. | Số lượng/đơn vị/cận tiền rõ; không bỏ khoản bắt buộc hoặc kết luận trong ngân sách từ subtotal. |
| US-04 | Sửa điều kiện và hiểu đánh đổi khi kế hoạch thay đổi. | Lượt mới không âm thầm đổi hard constraints; giữ kết quả cũ khi lỗi và giải thích phương án sửa. |
| US-05 | Biết chất lượng nguồn và tình trạng dịch vụ. | Citation nối nhận định với nguồn; phân biệt dữ liệu thiếu, lịch không khả thi và lỗi quota/timeout. |

## 2. Ranh giới

Trong MVP: form nhập/chỉnh, gợi ý địa danh, POI có nguồn, tuyến được hỗ trợ, lập lịch theo heuristic có validator, dự toán có giả định, phối hợp agent hữu hạn, RAG mô tả nhỏ, frontend tĩnh và backend portable 0 đồng.

Ngoài MVP: booking/thanh toán, login/lịch sử server, di chuyển qua đêm, kho POI toàn quốc, tối ưu toàn cục, bản đồ tương tác bắt buộc, thời tiết/cảnh báo an toàn, cam kết giờ mở cửa/giá vé/lịch vận tải/tồn chỗ thời gian thực khi không có nguồn. Nguồn tham khảo và giá người dùng cung cấp được dùng như **ước tính có nhãn**, không như dữ liệu live đã kiểm chứng.

Khứ hồi là mặc định; người dùng có thể chọn một chiều. `days` gồm di chuyển. Phương tiện liên tỉnh và tại chỗ là hai lựa chọn riêng. Có thể đề xuất lịch khi thiếu dữ liệu nhưng `feasibility=unverified`; không lấy thông báo cảnh báo để hợp thức hóa vi phạm đã biết. [Quy tắc domain](../srs/trip-domain-v1.md) là nguồn semantics duy nhất.

## 3. Yêu cầu chức năng

| ID | Yêu cầu | Tiêu chí chấp nhận thiết kế |
| --- | --- | --- |
| FR-01 | Validate địa danh Việt Nam, 1–5 ngày, 1–10 người, ngân sách tổng nguyên VND > 0. | Tên mơ hồ yêu cầu chọn/làm rõ; không chọn geocode đầu tiên hoặc whitelist nơi thử. |
| FR-02 | Tách loại chuyến và mode liên tỉnh/tại chỗ. | Khứ hồi/một chiều và bảng mode capability hiển thị trước lập lịch; không tự đổi preference đã chọn. |
| FR-03 | Lấy/chuẩn hóa POI và tuyến có provenance. | Không lộ raw provider schema; tìm theo khu vực với trần truy vấn, khử trùng và báo giới hạn tìm. |
| FR-04 | Lập timeline có điểm neo xuất phát/lưu trú/quay về. | Giờ đến/rời + thời lượng di chuyển/tham quan/nghỉ nằm trong khung ngày; mỗi POI có thời lượng dương trong range có căn cứ đã khóa trước planning, repair không rút dưới minimum; không trùng POI du lịch ngoài trường hợp có giải thích. |
| FR-05 | Kiểm tính khả thi độc lập với LLM. | Validator kiểm hard constraints, ID/legs, nguồn, số học và dữ liệu thời gian; trả vi phạm có cấu trúc. |
| FR-06 | Sinh tập hạng mục chi phí cần thiết từ chuyến đi. | Có người/phòng/đêm/bữa/lượt/km và quy tắc khoản 0; khoảng tổng chỉ có khi mọi khoản cần thiết có căn cứ. |
| FR-07 | Phối hợp POI, Planning và Budget qua Coordinator. | Mỗi vai trò có mục tiêu/quyền quyết định; repair có nguyên nhân và thay đổi cho phép; tối đa 2 lượt sửa, dừng không tiến bộ. |
| FR-08 | Tách khả thi và độ đầy đủ dữ liệu. | `feasible/unverified/infeasible` không bị gộp vào `complete/partial/no_data`; UI giải thích giả định và nguyên nhân. |
| FR-09 | Giải thích dựa trên nguồn/RAG. | Chỉ ID/chunk đã cung cấp được tham chiếu; thiếu corpus vẫn xử lý địa danh; tắt Gemini vẫn có kết quả nghiệp vụ/giải thích mẫu. |
| FR-10 | Sửa yêu cầu bằng lượt stateless mới. | Gửi đầy đủ request; không cần session/plan server; UI giữ kết quả cũ đến khi lượt mới hoàn tất. |
| FR-11 | Lỗi có envelope và hành vi retry ổn định. | Phân biệt input sai, dữ liệu rỗng, bất khả thi, quota, timeout; retry không vượt deadline/call budget. |

## 4. Yêu cầu chất lượng

| ID | Yêu cầu | Tiêu chí đích, chưa phải kết quả đo |
| --- | --- | --- |
| NFR-01 | 0 đồng và portable. | Không phụ thuộc billing trả phí; image/config chạy local/Render; RAG đọc-only; Cloud Run chỉ thay thế tùy chọn theo cổng chi phí. |
| NFR-02 | Giảm dữ liệu cá nhân và kiểm nguồn. | Model chỉ nhận địa danh công cộng đã resolve, candidate IDs/thuộc tính được phép, chunks; không nhận raw query/địa chỉ riêng hoặc prompt log thô. |
| NFR-03 | Resource budget hữu hạn. | Tối đa 32 tổng outbound HTTP calls (`external_http_calls`, gồm cả model/token-count từ xa/retry); 5 lượt suy luận model (`model_calls`, subset), 16.000 tổng input + output tokens suy luận/request; quota account thấp hơn thắng. |
| NFR-04 | Deadline và admission. | Warm request deadline 90 giây; tối đa 2 plan đang chạy/instance; cold start đo/báo riêng; hủy/coalescing không nhân gọi API vô hạn. |
| NFR-05 | Tái lập và đo đóng góp. | Snapshot benchmark có phiên bản/nhãn, baseline cùng dữ liệu, 3 lần chạy LLM, ablation RAG, giữ mọi ca lỗi. |
| NFR-06 | Module có thể thay/test độc lập. | Domain không import SDK/FastAPI; ports inject ở composition root; fake test độc lập network; pattern phải giải thích vấn đề cụ thể. |
| NFR-07 | Dữ liệu bất định minh bạch. | Tách thời điểm truy vấn và cập nhật nguồn; nêu giả định tuyến/lưu trú/giá; không gọi unknown là 0 hoặc verified. |

## 5. Nghiệm thu và truy vết

Đúng schema và xử lý lỗi chỉ là điều kiện nền. Các ca có dữ liệu đủ phải tạo được lịch khả thi, đủ chi phí bắt buộc và đáp ứng hard constraints; các ca bất khả thi/thiếu dữ liệu phải được phân loại đúng. Không dùng tỷ lệ xử lý lỗi để thay cho tỷ lệ lịch hữu ích.

Ngưỡng và cách đo nằm trong [giao thức đánh giá](../evaluation/protocol-v1.md); [12 ca](../evaluation/cases-v1.md) kiểm cả nội/liên tỉnh, đi/về, giá/giờ thiếu, địa danh mơ hồ, nguồn gây nhiễu và lỗi provider. [Ma trận truy vết](../srs/traceability-v1.md) nối từng US/FR/NFR với module và ca. Các ngưỡng đã được thống nhất là mục tiêu thiết kế, chưa phải số liệu đã đạt.

Giữ các hành trình live dự kiến Hải Châu–Sơn Trà, Hà Nội–Ninh Bình, TP.HCM–Cần Thơ, đồng thời thêm địa phương ít dữ liệu/ngoài bộ mẫu. Tên ca không phải lời khẳng định provider đang có đủ dữ liệu; khóa input và capability theo tài khoản trước khi đo, không chọn lại ca sau khi thấy kết quả xấu.

## 6. Liên quan

[Tổng quan thiết kế v1](../planning/DESIGN_V1.md) · [ADR-002](../architecture/adr-002-planning-and-agent-design.md) · [Thiết kế hệ thống](../architecture/system-design-v1.md) · [Chính sách nguồn](../data/provider-policy-v1.md) · [WORKBOARD](../planning/WORKBOARD.md).
