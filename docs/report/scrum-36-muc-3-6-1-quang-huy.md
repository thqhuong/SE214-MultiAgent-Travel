# Nội dung Báo cáo Đồ án A4 — Phạm Viết Quang Huy (`SCRUM-36`)

> **Người phụ trách** Phạm Viết Quang Huy (24520692 · @phamhuy273 · owner-quang-huy)
>
> **Phạm vi** Mục 3.6.1 của báo cáo chung, trước phần bản đồ 2D ở mục 3.6.2.
>
> **Đối chiếu** Ảnh minh họa từ `develop` tại `84c5f3c` · [SCRUM-29, PR #23](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/23) · [SCRUM-33, PR #34](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/34) · [SCRUM-62, PR #49](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/49) · Luồng chờ theo [SCRUM-65, PR #53](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/53)

---

## 3.6.1. Giao diện lập kế hoạch và trình bày kết quả chuyến đi

### a. Tổ chức giao diện và luồng dữ liệu

VietRoute sử dụng React và TypeScript để xây dựng ứng dụng web một trang (SPA). Người dùng nhập tiêu chí, xem kết quả và điều chỉnh chuyến đi ngay trên cùng một trang. Nhóm tách phần giao tiếp với máy chủ khỏi phần trình bày để có thể thay đổi bố cục mà vẫn giữ nguyên cách gửi yêu cầu lập lịch.

| Thành phần | Trách nhiệm |
| --- | --- |
| [TripInputForm](../../frontend/src/components/TripInputForm.tsx) và [PlaceInput](../../frontend/src/components/PlaceInput.tsx) | Thu thập điểm đi, điểm đến, số ngày, số người, ngân sách và sở thích. Hỗ trợ chọn địa danh qua `GET /api/v2/places/search`. |
| [App](../../frontend/src/App.tsx) | Điều phối trạng thái nhập liệu, chờ xử lý, xem kết quả và tính lại. Quản lý yêu cầu đang chạy bằng `AbortController`. |
| [planService](../../frontend/src/services/planService.ts) | Kiểm tra khả năng phục vụ của máy chủ, nhận tiến trình qua `POST /api/v2/plans/stream` và dùng `POST /api/v2/plans` khi cần dự phòng. |
| [PlanResultView](../../frontend/src/components/PlanResultView.tsx) | Trình bày lịch theo ngày, dự toán, cảnh báo và nguồn tham khảo. Người dùng có thể chuyển giữa danh sách và bản đồ hoặc xuất hồ sơ JSON. |

Khi địa danh còn mơ hồ, hệ thống cho người dùng chọn lại trước khi tiếp tục. Khi đã có lịch, người dùng có thể sửa tiêu chí trong bảng chỉnh sửa. Nếu lần tính lại thất bại, giao diện giữ lịch trước đó và thông báo lỗi để người dùng biết kết quả đang xem vẫn ứng với yêu cầu cũ.

### b. Phân biệt độ đầy đủ của dữ liệu và tính khả thi

Một lịch trình có thể đủ các điểm tham quan nhưng vượt ngân sách. Ngược lại, một lịch trình thiếu giá lưu trú có thể chưa đủ căn cứ để kết luận. Vì vậy, giao diện hiển thị riêng hai trường do máy chủ trả về.

| Trường | Giá trị và cách đọc | Ý nghĩa khi ra quyết định |
| --- | --- | --- |
| `status` | `complete` đầy đủ, `partial` thiếu một phần, `no_data` chưa có dữ liệu | Cho biết người dùng có thể xem được bao nhiêu thông tin. |
| `feasibility` | `feasible` khả thi, `infeasible` không khả thi, `unverified` chưa xác minh | Cho biết mức độ đáp ứng các ràng buộc theo kết quả kiểm định. |

Giao diện đọc các vi phạm từ `validation.violations` và những điều chưa thể kiểm chứng từ `validation.unknowns`. Nếu riêng các khoản đã biết đã vượt ngân sách, người dùng có thể giảm số ngày hoặc điều chỉnh ngân sách. Nếu còn thiếu giá, giao diện phân biệt số tiền tạm tính với dự toán toàn chuyến. Nhãn nguồn dữ liệu giúp người dùng nhận biết kết quả mẫu (`fixture`) và kết quả sử dụng dịch vụ trực tiếp (`live`). Ngay cả ở chế độ trực tiếp, một khoản giá vẫn có thể chỉ là ước tính.

### c. Từ giá từng điểm đến dự toán toàn nhóm

Trên thẻ điểm tham quan, dòng dưới thời lượng cho biết giá dự kiến theo người và cả nhóm nếu có. Hai đầu khoảng giá bằng nhau được rút gọn thành một mức. Nếu đơn giá vào cổng bằng 0 hoặc ghi chú xác nhận miễn phí, thẻ hiển thị “Miễn phí vào cổng”. Khi cả hai mức giá và ghi chú đều vắng mặt, thẻ ẩn dòng giá để tránh gợi ý sai rằng địa điểm miễn phí.

![Thẻ điểm tham quan tại Ninh Bình với thời lượng 90 phút và giá dự kiến cho hai người](ui-quang-huy/diem-dung.png)

*Hình 3.6.1a. Một điểm tham quan có giá 100.000 đồng/người, tương ứng 200.000 đồng cho hai người.*

Bảng kê hiển thị bốn nhóm chi phí ngay dưới tổng dự toán. Với hành trình Hà Nội – Ninh Bình hai ngày cho hai người, [phản hồi mẫu API v2](../../backend/examples/v2/plan_response.json) cho kết quả sau.

| Khoản | Căn cứ trong `budget.items` | Số tiền cả nhóm |
| --- | --- | ---: |
| Lưu trú | `C-STAY` | 500.000 đ |
| Ăn uống | `C-FOOD` | 960.000 đ |
| Di chuyển | `C-OUT` + `C-RETURN` + `C-LOCAL` | 300.000 + 300.000 + 0 = 600.000 đ |
| Vé tham quan | `C-ACTIVITY` | 600.000 đ |
| **Tổng dự toán trong ví dụ** | **`budget.total_range_vnd`** | **2.660.000 đ** |

![Bảng kê hai ngày cho hai người, dự toán 2.660.000 đồng trên ngân sách 5.000.000 đồng](ui-quang-huy/du-toan.png)

*Hình 3.6.1b. Bảng kê trên màn hình rộng 375 px. Người dùng có thể mở chi tiết để xem nguồn và giả định.*

Giao diện cộng riêng các cận dưới và các cận trên của ba khoản di chuyển. Trong ví dụ, chi phí nội thành bằng 0 vẫn là một giá trị hợp lệ. Nếu bỏ khoản này hoặc đánh dấu `unavailable`, ô di chuyển chuyển thành “Chưa đủ dữ liệu”. Tổng dự toán lấy trực tiếp từ máy chủ vì có thể còn khoản khác ngoài bốn nhóm. Giá trên từng thẻ chỉ giúp đối chiếu, cộng thêm vào bảng kê sẽ gây tính trùng.

### d. Trích dẫn, bố cục và khả năng tiếp cận

Mỗi phần tử trong `rag_citations` cung cấp tiêu đề, đoạn trích, nguồn và giấy phép. Người dùng mở từng tiêu đề để đọc bằng chứng. Giao diện chỉ tạo liên kết với địa chỉ HTTP hoặc HTTPS, nếu thiếu địa chỉ phù hợp thì hiển thị mã tài liệu. Khi danh sách rỗng, người dùng thấy thông báo “Chưa có trích dẫn phù hợp cho hành trình này.” Điều đó chỉ phản ánh phần tài liệu tham khảo, không quyết định tính khả thi của lịch.

Trên màn hình rộng, người dùng có thể đối chiếu danh sách điểm dừng với bản đồ bên cạnh. Trên điện thoại, dòng giá được phép xuống dòng và bốn khoản chi phí được chia thành hai cột. Các nút mở chi tiết dùng `aria-expanded` và `aria-controls` để mô tả trạng thái và vùng nội dung. Khi đóng [hộp thoại](../../frontend/src/components/TripDialog.tsx), ứng dụng trả tiêu điểm về phần tử trước đó nếu phần tử vẫn còn trên trang.

### e. Cấu hình SPA và xử lý khởi động chậm

Vite đóng gói giao diện bằng `npm run build` trong thư mục `frontend`, đầu ra là `dist`. Khi cấu hình Cloudflare Pages, quy tắc [`/* /index.html 200`](../../frontend/public/_redirects) cho phép tải lại đường dẫn của SPA. Bản dùng máy chủ đặt `VITE_USE_MOCK=false` và `VITE_API_BASE_URL` bằng địa chỉ gốc HTTPS của Backend, bỏ hậu tố `/api/v2` vì lớp dịch vụ đã ghép đường dẫn. Khóa Gemini và ORS được giữ ở Backend.

Để người dùng nhận biết tình trạng khởi động chậm của Render, ứng dụng hiển thị thông báo chờ và dành tối đa 40 giây cho bước kiểm tra `GET /api/v2/capabilities`. Yêu cầu lập lịch có giới hạn riêng là 95 giây. [Ca kiểm thử Playwright của SCRUM-33](../../frontend/e2e/scrum33-live-ux.spec.ts) mô phỏng phản hồi sau 35 giây để kiểm tra quá trình chuyển từ trạng thái chờ sang sẵn sàng.

---

**Ghi chú cho người tổng hợp.** Hai hình được chụp bằng Chrome qua Playwright trên bản `npm run build:local` ở chiều rộng 375 px. Trình duyệt nhận phản hồi mẫu API v2 từ kho mã. Các số tiền minh họa cách hiển thị, không phải báo giá thực tế hay kết quả đo trên môi trường triển khai. Phần thuật toán dự toán và truy xuất tài liệu nằm ở mục 3.5, phần bản đồ nằm ở mục 3.6.2.
