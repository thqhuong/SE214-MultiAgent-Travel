# Danh mục bổ sung cho chuyến 3–5 ngày

Bản xem thử SCRUM-52 dùng [dữ liệu có cấu trúc](../../backend/app/core/regional_catalog.py) để bổ sung cho sáu điểm ban đầu mỗi vùng. Chỉ bật khi triển khai có `SE214_TRIP_MATRIX=1` và chạy live. Các điểm khác ở Việt Nam tiếp tục dùng ORS. Dữ liệu mẫu, kho RAG và danh sách ca đánh giá không thay đổi.

| Vùng | Tổng điểm tham quan biên soạn | Quán ăn và cà phê bổ sung |
| --- | ---: | ---: |
| Ninh Bình | 19 | 9 |
| Đà Nẵng | 22 | 12 |
| Cần Thơ | 24 | 17 |

## Nguồn và cách đọc

- Ngày 14/12/2026, tra cứu các cụm địa điểm công cộng bằng HeiGIT OpenPoiService và Pelias. Các mục `OSM/<id>` và mã số quán là mã đối tượng trong kết quả OpenPoiService. Tên, tọa độ và khung giờ lấy từ dữ liệu công khai, một số tên được viết lại bằng tiếng Việt. Các mục `Pelias` là vị trí địa danh được geocoder trả về. Ghi công [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright) và [openrouteservice / HeiGIT](https://openrouteservice.org/). Giữ ghi công và điều kiện ODbL khi sử dụng lại phần cơ sở dữ liệu trích từ OSM.
- Các khóa `Wikivoyage` và `wv-` tham chiếu tọa độ, tên hoặc thời gian trong danh sách của cộng tác viên Wikivoyage tại [Ninh Bình](https://en.wikivoyage.org/wiki/Ninh_Binh), [Đà Nẵng](https://en.wikivoyage.org/wiki/Da_Nang) và [Cần Thơ](https://en.wikivoyage.org/wiki/Can_Tho). Xem lịch sử từng trang và [giấy phép CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). Không dùng bản mô tả địa điểm làm dữ liệu mô hình.
- [Cổng du lịch Cần Thơ](https://canthotourism.vn/vi/chodemninhkieu) và [danh sách chợ trung tâm](https://canthotourism.vn/vi/detailnews/?id=nspirituality_21&t=--) dùng cho các chợ dọc đường Hai Bà Trưng. [GoVietnam](https://govietnam.travel/destination/di-bo-can-tho-ninh-kieu-can-tho-bridge/) dùng cho cầu đi bộ. Tọa độ ba điểm này là mốc tham khảo quanh bến Ninh Kiều. Khung 17:00–21:00 của chợ Tây Đô là khoảng gợi ý trong thời gian hoạt động, các sạp có thể đóng khác giờ.
- Khung giờ chợ đêm Sơn Trà tham khảo [Cơ sở dữ liệu ngành Du lịch](https://csdl.vietnamtourism.gov.vn/shop/?item=60). Mốc 23:59 biểu thị cuối ngày, không suy lịch qua nửa đêm. Tên và giờ của quán có thể thay đổi. Giá vé và tiền ăn là ước tính từ bảng chi phí chung, cần kiểm tra trước khi đi.

Địa điểm chưa có giờ xác nhận giữ `None`. Không tự điền giờ cho quán thiếu dữ liệu, không chuyển lịch mở cửa một phần trong tuần thành lịch hằng ngày. Địa điểm ngoài trời hoặc tham quan thiếu giờ vẫn có thể xuất hiện ban ngày. Mỗi lần lập lịch, hệ thống lọc trùng theo mã, tên và tọa độ, tìm thêm các cụm cách nhau đủ xa và giữ giới hạn tìm kiếm của toàn yêu cầu. Không coi phòng xông hơi, bãi đỗ xe hoặc sân tập là điểm tham quan.
