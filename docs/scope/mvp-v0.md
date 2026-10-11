# Phạm vi MVP đồ án du lịch Multi-Agent — v0

> **Bản nền spike:** [Scope v1](mvp-v1.md), domain/evaluation và API đích `/api/v2` đã được thống nhất ngày 07/10/2026. Giữ tài liệu v0 để đối chiếu spike hiện có; việc thống nhất thiết kế v1 chưa chứng minh thực thi.

> Ngày lập: 04/10/2026. Đây là **đặc tả nền spike**, chưa phải kết quả kiểm thử hay cam kết dữ liệu phủ đều toàn Việt Nam. Nhóm đã thống nhất 6 thành viên, phạm vi điểm đến trong nước, LangGraph và mục tiêu 0 đồng thực trả. Các xác nhận vận hành được theo dõi tại [Đầu mối xác nhận](../planning/CONFIRMATIONS.md). Phần thực hành chưa rõ đầu bài nên **không nằm trong tài liệu này**.

## 1. Người dùng và giá trị cần chứng minh

Người dùng muốn lập chuyến du lịch 1–5 ngày từ một nơi xuất phát đến một điểm đến bất kỳ tại Việt Nam, cùng tỉnh hoặc khác tỉnh. Họ nêu ngân sách, số người, sở thích, khung giờ và phương tiện chính tự chọn hoặc để hệ thống gợi ý. Hệ thống truy vấn địa danh/điểm tham quan/tuyến đường từ API bên ngoài tại thời điểm chạy, rồi đưa ra lịch trình theo ngày cùng mức độ tin cậy của chi phí và các giới hạn dữ liệu.

**“Hỗ trợ toàn Việt Nam” nghĩa là không khóa cứng danh sách tỉnh/thành hay điểm đến được phép nhập.** Hệ thống vẫn phải nói rõ khi một nơi không có đủ dữ liệu nguồn. Hai hoặc ba ca mẫu chỉ phục vụ nghiệm thu sâu, không phải danh sách địa phương duy nhất được phục vụ.

### User stories

| ID | User story | Chấp nhận khi |
| --- | --- | --- |
| US-01 | nhập điểm xuất phát, điểm đến trong nước, 1–5 ngày, số người và ngân sách VND | hệ thống kiểm tra dữ liệu, phân biệt nội tỉnh/liên tỉnh và yêu cầu làm rõ địa danh mơ hồ thay vì đoán. |
| US-02 | chọn phương tiện chính hoặc nhận gợi ý | kết quả tôn trọng lựa chọn; nếu nguồn tuyến không hỗ trợ phương tiện đó, hệ thống không gắn nhãn tuyến ô tô thành tuyến xe khách/tàu/máy bay. |
| US-03 | xem lịch trình theo ngày với các điểm tham quan có nguồn | mỗi POI có tên, vị trí nếu có, nguồn và thời điểm truy vấn; lịch không tự tạo địa điểm không có chứng cứ. |
| US-04 | xem chi phí và sửa một điều kiện để nhận kế hoạch mới | hệ thống phân biệt giá đã kiểm chứng, ước tính và chưa có dữ liệu; cảnh báo khi ước tính vượt ngân sách; việc sửa tạo một lượt lập kế hoạch mới mà không cần lưu phiên trên server. |
| US-05 | biết rõ lúc API hết quota, không có POI hoặc chờ server khởi động | giao diện hiển thị thông báo có thể hiểu và cách thử lại; không tráo dữ liệu giả lập thành kết quả live. |

### Ba hành trình nghiệm thu của phạm vi v0

Các địa danh dưới đây **chưa được chạy thử trên HeiGIT**. Khi đóng băng tập đánh giá, nhóm kiểm capability và bổ sung các ca địa phương ít dữ liệu theo [giao thức v1](../evaluation/protocol-v1.md); việc thay ca phải diễn ra trước khi đo.

| Ca | Hành trình nhập | Điều cần kiểm |
| --- | --- | --- |
| J-01 — nội tỉnh, miền Trung | Quận Hải Châu → bán đảo Sơn Trà, Đà Nẵng; 2 ngày; phương tiện tự chọn | tìm POI gần điểm đến, tuyến đúng mode nếu được hỗ trợ, không rời khung giờ/ngân sách mà không cảnh báo. |
| J-02 — liên tỉnh, miền Bắc | Hà Nội → Ninh Bình; 2 ngày; để hệ thống gợi ý phương tiện | phân biệt quãng đường đường bộ với lịch/giá vé phương tiện công cộng; giải thích lý do gợi ý. |
| J-03 — liên tỉnh, miền Nam | TP. Hồ Chí Minh → Cần Thơ; 3 ngày; người dùng chọn xe khách | không mô tả dữ liệu tuyến ô tô là lịch chạy xe khách; trường giá vé để “chưa xác minh” nếu không có nguồn hợp lệ. |

## 2. Ranh giới MVP

| Trong MVP | Ngoài MVP hiện tại |
| --- | --- |
| Web nhập/chỉnh yêu cầu, xem lịch theo ngày, chi phí và cảnh báo. | Đăng nhập, hồ sơ người dùng, đồng bộ lịch trình qua nhiều thiết bị. |
| Geocoding, POI và tuyến được hỗ trợ từ API HeiGIT/openrouteservice; lưu nguồn/thời điểm. | Tự xây kho POI toàn quốc; cam kết mỗi địa phương đều có dữ liệu chất lượng như nhau. |
| Coordinator LangGraph điều phối POI/Local Experience, Itinerary Planning, Budget Estimation với schema và số vòng hữu hạn. | Đặt vé/phòng, thanh toán hoặc thao tác booking tự động. |
| RAG cục bộ bổ trợ phần mô tả/lưu ý từ corpus có giấy phép; thiếu tài liệu vẫn có thể xử lý địa điểm. | Dự báo thời tiết/cảnh báo an toàn, giờ mở cửa, tồn chỗ, giá và lịch xe/tàu/máy bay thời gian thực khi chưa có nguồn hợp lệ. |
| Chạy trên gói miễn phí có kiểm soát, có phương án chạy local; báo thiếu dữ liệu/quota thay vì bịa. | Bản đồ tương tác, tối ưu toàn cục, cơ sở dữ liệu/Redis hoặc Cloud Run là phụ thuộc bắt buộc. |

## 3. Yêu cầu có thể truy vết

| ID | Yêu cầu | Bằng chứng nghiệm thu dự kiến |
| --- | --- | --- |
| FR-01 | Nhận bất kỳ địa danh đầu/cuối trong Việt Nam, không whitelist tỉnh; 1–5 ngày, ngân sách dương, số người dương. | Unit/schema test + ca J-01..03 + ca địa danh ngoài bộ mẫu. |
| FR-02 | Tra cứu live địa danh, POI và tuyến khi provider hỗ trợ; mỗi dữ liệu thực có nguồn và thời điểm. | Log request đã ẩn secret + màn hình demo + kiểm chứng link nguồn. |
| FR-03 | Lập lịch theo ngày không trùng POI vô lý, tôn trọng khung giờ và mode; báo khi ràng buộc không thể đáp ứng. | Contract/unit test + đánh giá ca cố định. |
| FR-04 | Giá có nhãn `verified`, `estimate` hoặc `unavailable`; không tính tổng giả chính xác khi còn hạng mục chưa có giá. | Unit test ngân sách, ca ngân sách thấp và ca thiếu giá. |
| FR-05 | Người dùng sửa đầu vào và lập lại; vòng điều chỉnh nội bộ của agent có giới hạn. | Integration test điều chỉnh ngân sách và test chặn lặp. |
| FR-06 | Trả lỗi rõ cho input thiếu/mơ hồ, POI/tuyến rỗng, timeout, quota provider. | Contract test giả lập 422/429/503/504 và E2E tương ứng. |
| NFR-01 | Không có đường chạy bắt buộc phát sinh phí hoặc cần dữ liệu lưu bền trên host; backend đổi host qua cùng image/config. | Checklist tài khoản Free/no billing + chạy local/Render, diễn tập đổi URL API. |
| NFR-02 | Không đưa bí mật hay dữ liệu cá nhân vào repo, log hoặc prompt Gemini Free. | Secret scan và ca nhập địa chỉ/số điện thoại. |
| NFR-03 | Có test tái lập bằng fake provider, thêm smoke test live tách biệt. | CI test deterministic + biên bản live ghi ngày/địa điểm/lỗi. |

## 4. Quy tắc nghiệm thu và đo chất lượng

1. **P0 đạt** khi Quốc Hướng kiểm tra bằng chứng và chốt theo WORKBOARD: 5 stories, bảng in/out, 3 hành trình trên hoặc bản thay thế tương đương. Quốc Hướng là người kiểm duyệt duy nhất; thành viên có thể góp ý trực tiếp. Thiết kế đã được thống nhất ngày 07/10/2026; trạng thái task và bằng chứng thực thi được ghi riêng, **không suy ứng dụng đã chạy từ việc duyệt thiết kế**.
2. **MVP kỹ thuật đạt** khi một luồng nhập → tra cứu live → POI → lịch → chi phí → hiển thị → sửa yêu cầu chạy được; đầu ra đúng [hợp đồng API v0](../architecture/api-contract-v0.md); không có giá âm hoặc vòng lặp vô hạn; lỗi nhà cung cấp được hiển thị minh bạch.
3. **Độ rộng địa lý:** không whitelist địa điểm; thử live ít nhất Bắc–Trung–Nam và một địa phương ít dữ liệu. Báo cáo từng ca có dữ liệu/thiếu dữ liệu, không suy ra tỷ lệ phủ toàn quốc từ ba ca mẫu.
4. **Đánh giá tái lập:** đóng băng bộ 12 ca gồm nội tỉnh, liên tỉnh, ngân sách thấp, địa danh mơ hồ, phương tiện không được hỗ trợ, POI rỗng và lỗi quota/timeout. Giữ cả ca thất bại trong báo cáo. Ngưỡng số call, latency và mức đạt chất lượng lịch trình đã được thống nhất trong [giao thức v1](../evaluation/protocol-v1.md); đây là mục tiêu thiết kế, chưa phải số đo đã đạt.
5. **Chứng cứ:** test tự động dùng fake provider; demo gọi API thật phải có thời điểm và nguồn, không lấy replay/fake để tự nhận là live.

## 5. Đối chiếu thiết kế và xác nhận vận hành

Nhóm dùng [Scope v1](mvp-v1.md) và [domain v1](../srs/trip-domain-v1.md) làm thiết kế đích, đối chiếu v0 khi triển khai migration. [Đầu mối xác nhận](../planning/CONFIRMATIONS.md) là nơi duy nhất theo dõi thông tin vận hành còn thiếu; capability và nguồn live phải có bằng chứng theo [chính sách provider](../data/provider-policy-v1.md), không suy từ fixture hoặc đặc tả.

Xem thêm [ADR kiến trúc 0 đồng](../architecture/adr-001-zero-cost-portable.md) và [README đồ án](../../README.md).
