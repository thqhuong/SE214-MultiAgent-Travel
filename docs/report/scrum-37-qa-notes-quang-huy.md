# Tài liệu ôn tập vấn đáp và Mock Defense — Phạm Viết Quang Huy (`SCRUM-37`)

> **Thành viên** Phạm Viết Quang Huy (24520692 · @phamhuy273 · owner-quang-huy)
>
> **Phạm vi** Frontend VietRoute · [Báo cáo mục 3.6.1](scrum-36-muc-3-6-1-quang-huy.md) · Luồng lập lịch sau khi tích hợp [SCRUM-65](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/53)
>
> **Mã nguồn đối chiếu** [App](../../frontend/src/App.tsx) · [planService](../../frontend/src/services/planService.ts) · [PlanResultView](../../frontend/src/components/PlanResultView.tsx) · [Kiểu dữ liệu](../../frontend/src/types/plan.ts)

---

## 1. Câu hỏi cá nhân về thiết kế, cài đặt và kiểm thử

### Q1. Em trực tiếp làm phần nào trong VietRoute?

Em phụ trách phần hiển thị kết quả chuyến đi. Em trình bày lịch theo ngày, bảng chi phí, nguồn trích dẫn và cảnh báo để người dùng biết có thể tin vào phần nào của kế hoạch. Sau đó em bổ sung giá trên từng điểm, tóm tắt bốn nhóm chi phí và xử lý lúc máy chủ khởi động chậm.

**Khi cần minh chứng**, mở [PR #23](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/23) về kết quả và trích dẫn, [PR #34](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/34) về trải nghiệm khi chạy Live và [PR #49](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/49) về giá từng điểm.

### Q2. Từ lúc bấm lập kế hoạch đến khi hiện kết quả, dữ liệu đi qua đâu?

Sau khi người dùng gửi biểu mẫu, `App` gọi `planService.generatePlan`. Giao diện nhận tiến trình thực qua `POST /api/v2/plans/stream`, hoặc dùng `POST /api/v2/plans` khi máy chủ chưa hỗ trợ SSE. Nếu luồng bị ngắt, mã yêu cầu giúp lấy lại kết quả của lần chạy đang có. Backend lập lịch, tính tiền và kiểm định. Khi có kết quả, `PlanResultView` trình bày từng ngày cùng dự toán. Nếu địa danh mơ hồ, người dùng có thể chọn lại địa điểm rồi gửi lại yêu cầu.

**Nếu hỏi về SSE**, em mở Network để chỉ ra các sự kiện `agent_event` từ máy chủ. Khi chưa có sự kiện, giao diện chỉ báo đang chờ. Sự kiện `plan_result` mang lịch hoàn chỉnh, còn `plan_error` báo lỗi của lượt chạy.

### Q3. Vì sao nhóm tách phần gọi API khỏi component?

Nếu đổi địa chỉ Backend hoặc thời gian chờ, em chỉ cần sửa cấu hình hoặc lớp dịch vụ. Component hiển thị vẫn nhận cùng cấu trúc kết quả. Nhờ đó, khi kiểm thử em có thể thay phản hồi bằng dữ liệu mẫu để tái hiện trường hợp thiếu giá. Đây là ví dụ về nguyên tắc phân tách trách nhiệm.

### Q4. TypeScript đã khai báo kiểu thì vì sao còn kiểm tra dữ liệu lúc chạy?

TypeScript giúp phát hiện lỗi khi viết và biên dịch code. Dữ liệu JSON từ máy chủ vẫn có thể thiếu trường, nhất là khi hai phía cập nhật khác thời điểm. Vì vậy trước khi định dạng tiền, em kiểm tra hai cận hữu hạn, không âm và cận trên không nhỏ hơn cận dưới. Nếu bản cũ chưa có giá và ghi chú thì thẻ ẩn dòng giá.

### Q5. Một chuyến đi có thể vừa đầy đủ vừa không khả thi không?

Có. Ví dụ hệ thống đã có đủ lịch và chi phí nhưng dự toán tối thiểu vượt ngân sách. Khi đó `status` có thể là `complete` và `feasibility` là `infeasible`. Nếu còn thiếu giá và chưa đủ bằng chứng để kết luận, em hiển thị `unverified`. Hai nhãn giúp người dùng chọn giữa điều chỉnh tiêu chí và bổ sung dữ liệu.

### Q6. Tại sao không thay mọi giá trị thiếu bằng 0?

Vì 0 đồng là một thông tin đã có, còn `null` nghĩa là chưa biết giá. Trong ví dụ Ninh Bình, lượt đi và về mỗi lượt 300.000 đồng, di chuyển nội thành 0 đồng nên tổng là 600.000 đồng. Nếu xóa giá nội thành mà vẫn ghi 600.000 đồng, người xem dễ tưởng khoản di chuyển đã được tính đủ. Vì vậy ô này sẽ ghi “Chưa đủ dữ liệu”.

**Nếu hỏi về khoảng giá**, em cộng các cận dưới với nhau và các cận trên với nhau. Chỉ khi đủ cả ba khoản hợp lệ, giao diện mới hiện khoảng tiền.

### Q7. Một thẻ ghi 200.000 đồng mà tổng vé là 600.000 đồng, có tính sai không?

Trong [ví dụ hai ngày ở Ninh Bình](../../backend/examples/v2/plan_response.json), 100.000 đồng là giá một người tại một điểm. Hai người trả 200.000 đồng. Có ba điểm cùng mức giá và một điểm 0 đồng, nên tổng vé là 600.000 đồng. Em dùng giá trên thẻ để người dùng đối chiếu với bảng kê. Cộng thêm giá thẻ vào tổng sẽ tính trùng.

### Q8. Vì sao có bốn ô chi phí rồi mà vẫn lấy tổng từ Backend?

Bốn ô giúp đọc nhanh các khoản chính. Backend còn có thể trả về chi phí khác như `C-OTHER` và xác định tổng có đủ dữ liệu hay chưa. Em giữ `total_range_vnd` làm tổng chính thức. Khi thiếu tổng, số đã biết được ghi rõ là tạm tính để người dùng không nhầm với chi phí cuối cùng.

### Q9. Nếu không có trích dẫn RAG, chuyến đi có sai không?

Chưa thể kết luận như vậy. Danh sách rỗng cho biết hệ thống chưa tìm được đoạn tài liệu phù hợp. Giao diện thông báo tình trạng đó và vẫn trình bày lịch nếu có. Khi có tài liệu, người dùng mở tiêu đề để xem đoạn trích, nguồn và giấy phép. Tính khả thi được đọc riêng từ kết quả kiểm định.

### Q10. Khi sửa ngân sách mà mạng lỗi, làm sao tránh hiểu nhầm kết quả cũ?

Ứng dụng giữ kế hoạch trước đó để người dùng không mất nội dung đang xem, đồng thời hiển thị lỗi tính lại. Khi demo em sẽ chỉ vào cảnh báo và nhắc rằng dự toán đó vẫn thuộc lần tính thành công trước. `App` còn dùng `AbortController` để hủy yêu cầu phía trình duyệt khi cần. Việc hủy ở trình duyệt không đảm bảo mọi tác vụ trên máy chủ đã dừng.

### Q11. Vì sao chọn 40 giây và kiểm thử bằng cách nào?

Khi Render khởi động lại sau thời gian nghỉ, lần kiểm tra đầu tiên có thể chậm. Em cho bước kiểm tra `capabilities` tối đa 40 giây và hiển thị thông báo để người dùng biết hệ thống đang chờ. [Bài test Playwright](../../frontend/e2e/scrum33-live-ux.spec.ts) trì hoãn phản hồi 35 giây rồi kiểm tra giao diện chuyển sang sẵn sàng. Đây là thời gian mô phỏng. Muốn biết độ trễ thật phải đo trên bản triển khai.

### Q12. Làm thế nào để kiểm tra giao diện trên điện thoại và với bàn phím?

Em kiểm tra ở chiều rộng 375 px và 1440 px, chuyển giữa danh sách và bản đồ, quan sát khoảng giá dài có tràn thẻ hay không. Sau đó em dùng bàn phím chuyển ngày, mở bảng kê, đóng hộp thoại và kiểm tra vị trí tiêu điểm. Axe hỗ trợ phát hiện lỗi tương phản. Kiểm tra hai vùng mới vẫn chưa đủ để kết luận cả ứng dụng đáp ứng mọi tiêu chí WCAG.

### Q13. Nếu Cloudflare Pages mở được giao diện nhưng không tạo được lịch thì em kiểm tra gì?

Em mở Network trong DevTools, kiểm tra URL và phản hồi của `/api/v2/capabilities` trước, sau đó kiểm tra các sự kiện trên `/api/v2/plans/stream` và phản hồi dự phòng của `/api/v2/plans` nếu có. Nếu đường dẫn bị lặp `/api/v2`, em kiểm tra `VITE_API_BASE_URL`. Nếu trình duyệt báo CORS, em đối chiếu origin của Pages với danh sách Backend cho phép. Nếu máy chủ trả 422, em xem lỗi dữ liệu đầu vào.

**Phân công triển khai.** Em chuẩn bị cấu hình SPA và xử lý trạng thái phía giao diện. Quốc Hướng điều phối triển khai Render, Pages và CORS theo SCRUM-34. Khóa Gemini và ORS chỉ đặt ở Backend.

### Q14. Fixture, Mock và Live khác nhau thế nào khi demo?

Mock có thể thay phản hồi ngay tại lớp giao tiếp hoặc trong trình duyệt. Fixture cho phép chạy Backend với dữ liệu mẫu có thể tái lập. Live sử dụng dịch vụ thực tế khi được cấu hình, nhưng giá vẫn có thể là ước tính. Hai ảnh trong mục 3.6.1 dùng Playwright trả về JSON mẫu, vì vậy em dùng chúng để minh họa giao diện chứ không dùng làm bằng chứng dịch vụ Live hoạt động.

### Q15. Tăng nhịp độ thêm một điểm có bảo đảm mỗi ngày sẽ đủ số điểm ghi trên form không?

Không. Em cập nhật [nhãn nhịp độ](../../frontend/src/utils/activities.ts) thành 3–4, 4–5 và 5–6 điểm mỗi ngày. Backend quyết định lịch cụ thể dựa trên thời gian còn lại, thời lượng tham quan và các chặng di chuyển. Nếu ngày về phải dành nhiều giờ đi đường thì số điểm có thể thấp hơn mức gợi ý.

## 2. Bảng thuật ngữ chuyên ngành (G6.1)

| Thuật ngữ | Cách giải thích trong dự án |
| --- | --- |
| SPA (Single-Page Application) | Giao diện thay đổi theo trạng thái mà không cần tải lại toàn bộ trang cho mỗi thao tác. |
| API contract | Thỏa thuận về cấu trúc yêu cầu, phản hồi và lỗi giữa hai phía. |
| POI (Point of Interest) | Địa điểm có thể ghé thăm trong lịch trình. |
| Boundary state | Trạng thái cần xử lý riêng, chẳng hạn kết quả thiếu giá hoặc chưa có dữ liệu. |
| Cold start | Độ trễ khi dịch vụ cần khởi động trước khi xử lý yêu cầu. |
| CORS | Cơ chế trình duyệt kiểm tra quyền đọc phản hồi từ một origin khác. |
| Accessibility (A11y) | Khả năng sử dụng giao diện bằng nhiều phương thức, gồm bàn phím và trình đọc màn hình. |
| E2E (End-to-End) | Kiểm tra luồng sử dụng từ thao tác đầu vào đến kết quả quan sát được. Cần nói rõ phần nào được mô phỏng. |

## 3. Đoạn luyện nói khi mở bảng kê

“Ở đây em chọn chuyến Hà Nội đi Ninh Bình trong hai ngày cho hai người. Trên thẻ đầu tiên, mỗi người dự kiến trả 100.000 đồng nên cả nhóm là 200.000 đồng. Khi mở bảng kê, thầy cô có thể thấy tổng vé của cả chuyến là 600.000 đồng. Cộng thêm lưu trú, ăn uống và di chuyển, tổng dự toán là 2.660.000 đồng trên ngân sách 5 triệu. Đây là dữ liệu mẫu. Nếu còn thiếu một khoản di chuyển, giao diện sẽ báo chưa đủ dữ liệu để người dùng biết phần nào cần kiểm tra thêm.”
