# Bảng danh mục nguồn dữ liệu du lịch sơ bộ & Tiêu chí minh bạch (v0)

- **Người lập:** Nguyễn Ngọc Thu An (Phụ trách Dữ liệu / RAG / LangGraph)
- **Ngày lập:** 15/10/2026
- **Mã nhiệm vụ:** `P0-05` (Khảo sát sơ bộ Sprint 1 — xem [WORKBOARD.md](../planning/WORKBOARD.md))
- **Tài liệu tham chiếu:** [provider-policy-v1.md](provider-policy-v1.md), [trip-domain-v1.md](../srs/trip-domain-v1.md), [adr-001-zero-cost-portable.md](../architecture/adr-001-zero-cost-portable.md)

> [!NOTE]
> **Bản ghi nhận khảo sát nguồn dữ liệu sơ bộ (Sprint 1)** do Thu An chuẩn bị theo phân công khởi động ngày 06/10/2026. Theo phân công hiện hành ngày 11/10/2026, Thu An chuyên trách mảng Frontend (`P0-03`), nhiệm vụ `P0-05` (Provider Policy & Danh mục nguồn) do Trưởng nhóm Quốc Hướng chủ trì phối hợp với Khánh Hưng (`P1-05` RAG). Tài liệu này là cơ sở tham khảo thực nghiệm quý giá cho nhóm Backend ở Sprint 2.


---

## 1. Nguyên tắc cốt lõi: Minh bạch thông tin & Chi phí 0 đồng

Để đảm bảo thông tin trong hệ thống **chuẩn xác, có nguồn gốc rõ ràng và không vi phạm bản quyền**, toàn bộ dữ liệu do Thu An phụ trách phải tuân thủ nghiêm ngặt 4 nguyên tắc:

1. **Tuyệt đối không để AI (LLM) tự bịa dữ liệu:** Mô hình ngôn ngữ chỉ được dùng để tóm tắt hoặc viết lời giải thích dựa trên các dữ liệu đã được cung cấp sẵn. AI không được phép tự nghĩ ra tên địa điểm, tọa độ, giờ mở cửa hay giá tiền.
2. **Minh bạch 3 mức độ tin cậy của thông tin (`evidence_level`):**
   - `verified` (Đã xác thực): Thông tin có nguồn gốc chính thức, đúng thời điểm và dịch vụ cụ thể.
   - `estimate` (Ước tính có căn cứ): Thông tin dựa trên công thức tính toán hoặc giả định được công khai minh bạch (ví dụ: tiền ăn tính theo mức 80.000đ/người/bữa).
   - `unavailable` (Chưa có dữ liệu): Nếu thiếu thông tin (như không có giá vé, không có giờ tàu xe chạy), hệ thống **buộc phải để trống (`null`) và gắn cảnh báo**, thà nhận là chưa có dữ liệu chứ tuyệt đối không điền bừa số 0 hay số tiền ảo.
3. **Bản quyền hợp pháp & Ghi công đầy đủ (Attribution):** Chỉ sử dụng dữ liệu mở có giấy phép cho phép tái sử dụng phi thương mại/học tập. Khi hiển thị lên giao diện phải đính kèm đường link và dòng chữ ghi công nguồn gốc dữ liệu.
4. **Không thu thập dữ liệu trái phép (No Scraping):** Ở giai đoạn này chỉ lập danh mục và đánh giá giấy phép; tuyệt đối chưa chạy công cụ tự động tải hàng loạt (scraping) từ các trang web khi chưa được Trưởng nhóm phê duyệt.

---

## 2. Bảng danh mục chi tiết các nguồn dữ liệu đề xuất

| Nguồn dữ liệu | Dùng để làm gì? | Giấy phép & Điều khoản sử dụng | Cách ghi công trên giao diện (Attribution) | Độ mới & Giới hạn sử dụng | Trạng thái kiểm tra |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HeiGIT / OpenRouteService**<br>(Dữ liệu nền OpenStreetMap)<br>`https://api.heigit.org`<br>`https://openrouteservice.org` | - Tra cứu tọa độ địa danh (`geocoding`).<br>- Tìm các điểm tham quan (`openpoiservice`).<br>- Tính toán thời gian và quãng đường đi bộ / ô tô (`directions`, `matrix`). | - Dữ liệu OSM thuộc giấy phép **ODbL (Open Database License)**.<br>- Dịch vụ API HeiGIT cấp qua gói **Standard Free API Key** cho mục đích nghiên cứu/giáo dục. | Bắt buộc hiển thị nhãn:<br>_“Dữ liệu địa điểm và bản đồ © OpenStreetMap contributors, cung cấp qua OpenRouteService/HeiGIT.”_ | - Dữ liệu cập nhật liên tục từ cộng đồng OSM toàn cầu.<br>- **Giới hạn gói Free:** Bán kính tìm điểm tối đa 2 km, diện tích $\le 50\text{ km}^2$, tối đa 6 truy vấn điểm tham quan cho mỗi lượt lập lịch. | **Đã xác nhận:** Phù hợp với cổng 0 đồng. Cần Quang Huy lấy API key Free để test. |
| **Wikivoyage**<br>(Dự án cẩm nang du lịch mở thuộc Wikimedia Foundation)<br>`https://vi.wikivoyage.org`<br>`https://en.wikivoyage.org` | - Làm tài liệu cơ sở (corpus) phục vụ tìm kiếm thông tin bổ trợ (RAG).<br>- Cung cấp các đoạn văn ngắn mô tả văn hóa, kinh nghiệm ẩm thực, phong tục địa phương (như Hà Nội, Đà Nẵng, Ninh Bình...). | - Giấy phép **Creative Commons Ghi công - Chia sẻ tương tự (CC BY-SA 4.0 / 3.0)**.<br>- Cho phép sao chép, chỉnh sửa và trích dẫn miễn phí nếu ghi rõ nguồn và tác giả. | Khi trích dẫn đoạn văn lên giao diện phải dẫn link:<br>_“Thông tin du lịch trích từ Wikivoyage (giấy phép CC BY-SA).”_ | - Cập nhật theo các phiên bản chỉnh sửa của cộng đồng du lịch.<br>- **Quy tắc trích dẫn:** Mỗi đoạn trích dài tối đa 800 ký tự. Vùng nào không có bài viết (như vùng sâu, vùng xa) thì để trống, không lấy bài vùng khác gán vào. | **Đang nghiên cứu:** Mới chọn lọc danh mục bài viết mẫu, chưa tải hàng loạt về máy. |
| **Bảng định mức chi phí tham khảo**<br>(Nhóm tự xây dựng / Cost Catalog v0) | - Cung cấp đơn giá ước tính cho các khoản chi phí không có bảng giá thời gian thực (ăn uống hàng ngày, phòng nghỉ trung bình, thuê xe máy,...). | - Do nhóm tự tổng hợp dựa trên khảo sát thực tế và các giả định được ghi chú rõ ràng. | Ghi rõ mức độ tin cậy là **Ước tính (`estimate`)** kèm giả định minh bạch:<br>_“Tiền ăn ước tính 80.000–100.000đ/bữa/người; phòng nghỉ ước tính 500.000–800.000đ/phòng 2 người/đêm.”_ | - Được rà soát cố định theo từng phiên bản của đồ án.<br>- Không được quảng bá đây là "giá thị trường thời gian thực". | **Đã có khung giả định:** Cần phối hợp với Khánh Hưng (`P0-04`) để chốt các con số cận trên/dưới. |

---

## 3. Tiêu chí chọn lọc dữ liệu chuẩn (Tránh dữ liệu rác & thông tin ảo)

Để người dùng và giảng viên tin tưởng vào lịch trình, Thu An đề xuất 4 tiêu chí chọn lọc dữ liệu khi xử lý:

### Tiêu chí 1: Lọc rác và lọc theo danh mục
- Khi tra cứu điểm đến từ bản đồ, chỉ giữ lại các địa điểm thuộc nhóm du lịch: `nature` (thiên nhiên), `culture` (văn hóa/lịch sử), `food` (ẩm thực), `relaxation` (nghỉ dưỡng), `family` (gia đình), `adventure` (khám phá).
- Loại bỏ ngay các kết quả không liên quan (cột ATM, tiệm tạp hóa, cơ quan hành chính...).

### Tiêu chí 2: Lọc trùng lặp địa điểm (Deduplication)
- Nếu hai kết quả có tên tương tự nhau (sau khi đã chuẩn hóa chữ thường và bỏ dấu) và tọa độ cách nhau dưới **30 mét**, hệ thống tự động gộp làm một, tránh việc xếp lịch dẫn người dùng quay lại cùng một điểm 2 lần.

### Tiêu chí 3: Giới hạn số lượng & Khóa thời gian tham quan
- Từ tối đa 60 kết quả thô lấy về, bộ lọc chỉ chọn ra **tối đa 20 điểm tham quan tiêu biểu nhất** đưa vào danh sách ứng viên (`shortlist`).
- Mỗi điểm tham quan phải có thời gian chơi hợp lý: mặc định khóa trong khoảng **30 đến 120 phút**. Hệ thống cấm AI rút ngắn thời gian tham quan xuống dưới 30 phút để nhồi nhét thêm địa điểm vào lịch.

### Tiêu chí 4: Lọc thông tin nhạy cảm và quyền riêng tư (PII)
- Hệ thống chỉ nhận tên địa danh công cộng (ví dụ: "Chợ Bến Thành", "Bán đảo Sơn Trà"). 
- Nếu người dùng nhập số điện thoại, địa chỉ nhà riêng hoặc email, hệ thống phải từ chối hoặc lọc bỏ ngay trước khi gửi sang các dịch vụ bản đồ hay mô hình AI.

---

## 4. Kế hoạch khảo sát thử nghiệm trên 3 miền đại diện

Để kiểm tra độ bao phủ và tính khả thi của dữ liệu, nhóm sẽ thử nghiệm trên ít nhất 4 địa phương mẫu:
1. **Miền Bắc (Liên tỉnh):** Hà Nội $\rightarrow$ Ninh Bình (Kiểm tra dữ liệu đường bộ và các danh thắng thiên nhiên/văn hóa).
2. **Miền Trung (Nội tỉnh):** Quận Hải Châu $\rightarrow$ Bán đảo Sơn Trà, Đà Nẵng (Kiểm tra dữ liệu di chuyển nội đô ngắn ngày).
3. **Miền Nam (Liên tỉnh):** TP. Hồ Chí Minh $\rightarrow$ Cần Thơ (Kiểm tra lịch trình dài ngày và các điểm du lịch sông nước).
4. **Địa phương ít dữ liệu (Vùng xa):** Huyện Ba Tơ, Quảng Ngãi (Kiểm tra khả năng ứng phó khi bản đồ có ít điểm tham quan và trang Wikivoyage không có bài viết giới thiệu).

---

## 5. Kết luận & Đề xuất gửi Trưởng nhóm (Quốc Hướng)
- Danh mục nguồn dữ liệu ở trên hoàn toàn đáp ứng tiêu chí **0 đồng**, tôn trọng bản quyền và có cơ chế ghi công minh bạch.
- Thu An đề xuất trưởng nhóm duyệt danh mục này để làm cơ sở xây dựng kho tài liệu RAG (`P1-05`) ở các chặng tiếp theo sau Seminar.