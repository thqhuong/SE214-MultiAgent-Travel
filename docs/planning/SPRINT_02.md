# Sprint 2 SE214 Hoàn thiện luồng đồ án bằng dữ liệu mẫu

> Phân công ngày **28/10/2026**, hạn chung **03/11/2026**. Kế hoạch này thay bản phân công chi tiết trước đó theo quyết định mới của Quốc Hướng. **Sprint này chỉ làm đồ án, tạm gác toàn bộ seminar.**

## Mục tiêu

Từ giao diện hiện có, người dùng nhập thông tin chuyến đi, nhận lịch trình cùng chi phí, rồi sửa yêu cầu để xem kết quả mới. Nhóm dùng dữ liệu mẫu để ghép và kiểm tra luồng chạy local.

## Sáu phần việc

| Thành viên | Issue được giao | File Word cá nhân |
| --- | --- | --- |
| **Trần Hữu Quốc Hướng** (@thqhuong) | [#9 Ghép các phần thành luồng lập kế hoạch](https://github.com/thqhuong/SE214-MultiAgent-Travel/issues/9) | [SPRINT_02_Quoc_Huong.docx](sprint-02/assignments/SPRINT_02_Quoc_Huong.docx) |
| **Nguyễn Lê Đức Huy** (@dhuyy-06) | [#10 Tạo lịch trình theo ngày](https://github.com/thqhuong/SE214-MultiAgent-Travel/issues/10) | [SPRINT_02_Duc_Huy.docx](sprint-02/assignments/SPRINT_02_Duc_Huy.docx) |
| **Nguyễn Huy** (@WuyWuy) | [#11 Chuẩn bị API và dữ liệu địa điểm](https://github.com/thqhuong/SE214-MultiAgent-Travel/issues/11) | [SPRINT_02_Nguyen_Huy.docx](sprint-02/assignments/SPRINT_02_Nguyen_Huy.docx) |
| **Trần Lê Khánh Hưng** (@by-hung) | [#12 Tính chi phí chuyến đi](https://github.com/thqhuong/SE214-MultiAgent-Travel/issues/12) | [SPRINT_02_Khanh_Hung.docx](sprint-02/assignments/SPRINT_02_Khanh_Hung.docx) |
| **Phạm Viết Quang Huy** (@phamhuy273) | [#13 Hoàn thiện màn hình kết quả](https://github.com/thqhuong/SE214-MultiAgent-Travel/issues/13) | [SPRINT_02_Quang_Huy.docx](sprint-02/assignments/SPRINT_02_Quang_Huy.docx) |
| **Nguyễn Ngọc Thu An** (@HaBinhLam) | [#14 Kết nối giao diện với backend](https://github.com/thqhuong/SE214-MultiAgent-Travel/issues/14) | [SPRINT_02_Thu_An.docx](sprint-02/assignments/SPRINT_02_Thu_An.docx) |

[Tải ZIP đủ sáu file Word](sprint-02/assignments/SE214_Sprint_02_Phan_Cong_6_Thanh_Vien.zip). Mỗi file khoảng 2–3 trang, có việc cần làm, sản phẩm bàn giao, ví dụ tự kiểm và người cần phối hợp. Mỗi thành viên bắt đầu từ **issue và file của mình**.

## Cách làm và phối hợp

- Mỗi issue có một người phụ trách chính; việc nhỏ nằm trong checklist của issue.
- Nguyễn Huy gửi ví dụ API và dữ liệu sớm; Đức Huy/Hưng xây phần tạo lịch và tính tiền, Hướng ghép luồng; Quang Huy/An ghép giao diện với API.
- Thành viên tự chọn cách chia file, hàm, thuật toán, thứ tự làm và công cụ kiểm thử. Nếu cần đổi dữ liệu gửi/nhận, trao đổi với người dùng phần đó để cùng sửa cho khớp.
- Giữ mốc chung **03/11**; không chia tải theo giờ hoặc áp lịch từng bước hằng ngày. Có vướng mắc thì báo ngay trong issue để Hướng điều phối.
- GitHub Issues giữ tiến độ. Assigned nghĩa là đã giao, chưa tự khẳng định người nhận đã bắt đầu hoặc hoàn thành. [WORKBOARD](WORKBOARD.md) chỉ là mục lục đường dẫn.

## Những điều cần giữ

1. Các phần ghép được với nhau bằng dữ liệu đã trao đổi.
2. Thời gian và chi phí tính đúng; không tự sửa số ngày, số người, ngân sách hoặc phương tiện người dùng chọn.
3. Dữ liệu mẫu, giá ước tính và thông tin chưa biết được ghi rõ; khoản thiếu giá không coi là miễn phí.
4. Giữ kín API key, dùng dịch vụ miễn phí, giới hạn chờ và thử lại để tránh gọi vô hạn.
5. Chức năng chạy được, có cách tự kiểm và hướng dẫn bàn giao; giữ phần đã chạy ổn.

Chưa yêu cầu RAG, deploy, benchmark lớn, thống kê tài nguyên chi tiết, kiến trúc nhiều tầng hoặc cài thêm bộ công cụ kiểm thử. Các thiết kế kỹ thuật cũ dùng để tham khảo khi cần hiểu trường dữ liệu hoặc quy tắc nghiệp vụ, không phải danh sách việc bắt buộc hoàn thành trong sprint.

## Bàn giao

Mỗi người gửi nhánh hoặc PR về `develop` và cập nhật issue: đã làm gì, cách chạy, kết quả tự kiểm và phần còn thiếu. Hướng cùng nhóm kiểm luồng nhập → lập lịch và tính tiền → hiển thị → sửa yêu cầu. Phần lỗi hoặc thiếu dữ liệu phải có thông báo rõ.

Sáu file Word và link issue là bộ giao việc hiện hành. Những bản PDF/kế hoạch dài đã tạo trước đó chỉ là tài liệu tham khảo cũ. File và lịch dự kiến không phải bằng chứng đồ án đã triển khai xong.
