# VietRoute · Bản Figma nội bộ cho SCRUM-52

[Phiếu Sprint 5](https://thqhuong06.atlassian.net/browse/SCRUM-52) · [Bộ kiểm thử giao diện](../../../frontend/e2e/figma-preview.spec.ts) · [Hợp đồng API](../../architecture/api-contract-v1.md)

Bản này để nhóm kiểm tra UI qua buổi báo cáo ngày **22/12/2026**. Nhánh phát hành giữ nguyên. Giao diện lấy nền từ `1a4adbe`, đồng bộ `develop` tại `9b6bf59` rồi ghép thử [#34](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/34) và [#32](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/32) theo thứ tự. [OneSip #39](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/39) được giữ riêng. Dùng `git diff 04ce242..HEAD -- frontend` để đọc riêng phần thay đổi sau khi ghép.

## Chạy bản xem thử từ mã nguồn

Từ thư mục gốc repo, dùng PowerShell với Python 3.11, npm và Node.js 20. Chạy các lệnh cài đặt khi chuẩn bị máy lần đầu.

```powershell
py -3.11 -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -e "./backend[dev]"
npm --prefix frontend ci
npm --prefix frontend run build:fixture
backend/.venv/Scripts/python.exe frontend/scripts/preview_fixture.py
```

Mở [trang chủ](http://127.0.0.1:4152/) hoặc [biểu mẫu](http://127.0.0.1:4152/?view=planner). FastAPI phục vụ cả `dist` và `/api/v2` trên cùng địa chỉ loopback. Gói ZIP đã có sẵn `dist` nên có thể bỏ qua hai lệnh npm. Dừng bằng Ctrl+C. Nếu dùng gói ZIP, làm theo README trong gói.

- Chọn ngày ở một trong ba lịch minh họa. **Dùng lịch mẫu này** điền điều kiện để người dùng kiểm tra trước khi gửi. Phần minh họa chưa gọi API. Dữ liệu mẫu phía server chỉ bao phủ một số tuyến.
- Chọn **Lên lịch trình ngay**, giữ mặc định Hà Nội → Ninh Bình, 2 ngày, 4 người, 6 triệu đồng cả nhóm. Lập kế hoạch, so sánh 2 ngày, thử phát hành trình, chuyển sang danh sách rồi xem các khoản chi, nguồn và giả định. Bản đồ thể hiện thứ tự chặng theo tọa độ, chỉ dùng để minh họa.
- Sửa nhanh ngân sách hoặc mở **Sửa toàn bộ điều kiện**. Thử đóng bằng Escape. Khi tính lại lỗi, thử xuất JSON để đối chiếu với kết quả thành công gần nhất.
- [Chế độ QA](http://127.0.0.1:4152/?view=planner&devtools=1) dành cho việc đổi kịch bản và chẩn đoán. Tham số URL chỉ điều khiển cách hiển thị. Không nhập khóa thật vào trình duyệt. Khi mất mạng, có thể đọc lịch dạng danh sách. Nền bản đồ trực tuyến có thể không hiện.

## Luồng xử lý

```mermaid
flowchart TD
    A[Trang chủ] --> B[Nhập hoặc dùng lịch mẫu]
    B --> C{Điều kiện hợp lệ?}
    C -->|Chưa| B
    C -->|Có| D[Chờ API v2]
    D -->|Địa danh trùng tên| E[Chọn tỉnh thành]
    E --> D
    D -->|Thành công| F[Lịch theo ngày, bản đồ, chi phí và nguồn]
    F --> G[Sửa nhanh hoặc sửa toàn bộ]
    G --> C
    F --> H[Xuất JSON]
    D -->|Hủy hoặc lỗi| I{Đã có lịch?}
    I -->|Có| F
    I -->|Chưa| B
```

Giao diện tách mức đầy đủ dữ liệu (`status`) khỏi tính khả thi (`feasibility`). Thành công HTTP có thể đi kèm lịch thiếu giá, không khả thi hoặc không có dữ liệu. Khi chờ, người dùng có thể hủy. Phản hồi đến muộn không ghi đè kết quả mới. Khi nhận 429, giao diện tôn trọng `Retry-After`. Khi hết hạn ngạch, ứng dụng không mời thử lại ngay.

## Đối chiếu hình ảnh

Ảnh chụp vùng nhìn Chrome, chiều cao 812 px ở 375 px và 900 px ở hai cỡ còn lại. Bản trước dùng mã tại `1a4adbe` dựng cục bộ với phông dự phòng và phản hồi mẫu. Bản sau dùng gói đã biên dịch và FastAPI fixture. Ảnh dùng so sánh bố cục và cách đọc thông tin. Dữ liệu, phông và nội dung bản đồ có thể khác nhau.

| Màn hình | 375 px | 768 px | 1440 px |
| --- | --- | --- | --- |
| Trang chủ | [Trước](before-home-375.jpg) → [Sau](after-home-375.jpg) | [Trước](before-home-768.jpg) → [Sau](after-home-768.jpg) | [Trước](before-home-1440.jpg) → [Sau](after-home-1440.jpg) |
| Điều kiện | [Trước](before-planner-375.jpg) → [Sau](after-planner-375.jpg) | [Trước](before-planner-768.jpg) → [Sau](after-planner-768.jpg) | [Trước](before-planner-1440.jpg) → [Sau](after-planner-1440.jpg) |
| Kết quả | [Trước](before-result-375.jpg) → [Sau](after-result-375.jpg) | [Trước](before-result-768.jpg) → [Sau](after-result-768.jpg) | [Trước](before-result-1440.jpg) → [Sau](after-result-1440.jpg) |

Xem thêm [bảng chi phí](after-ledger-1440.jpg) và [hộp thoại sửa trên điện thoại](after-drawer-375.jpg). Ba trường hợp dùng phản hồi JSON có sẵn để tái hiện ổn định gồm [thiếu giá](after-partial_unverified-768.jpg), [vượt ngân sách](after-infeasible_budget-768.jpg) và [chưa có dữ liệu](after-no_data-768.jpg).

## Minh chứng cho báo cáo và vấn đáp

| Tiêu chí Chương 01 | Cách kiểm tra trong bản này |
| --- | --- |
| Đúng đắn | Đối chiếu từng khoản với phản hồi API. Chi phí thiếu giữ trạng thái chưa biết, trường hợp trống không hiển thị “Trong ngân sách”. |
| Tiện dụng | Kiểm tra nhập 1–5 ngày và 1–10 người, làm rõ địa danh, báo lỗi từng ô, phím Escape và vị trí focus sau khi đóng. |
| Hiệu quả | Kiểm thử xác nhận không gọi API lúc xem lịch minh họa, ngăn gửi lặp trong thời gian chờ 429 và cho hủy. Chưa đo hiệu năng nhà cung cấp thật. |
| Tương thích | So sánh JSON xuất với payload thành công, kể cả sau khi sửa thất bại. Kiểm chiều rộng 320, 375, 768, 1024 và 1440 px. |
| Tiến hóa | Tách biểu mẫu, hộp thoại dùng chung, trình bày lịch và kết nối API. Có thể thay fixture để tái hiện lỗi mà không sửa bộ tính tiền. |

**Bốn câu hỏi Chương 00**

1. **Vì sao tách kiến trúc?** React phụ trách nhập và đọc lịch. FastAPI điều phối, tính giờ và chi phí. Các bộ kết nối cung cấp dữ liệu. Cùng giao diện có thể kiểm thử với fixture.
2. **Vì sao trình bày như vậy?** Người dùng cần biết đi được hay không và phần nào còn thiếu. Giao diện hiển thị hai kết luận riêng từ backend sau kiểm tra lịch, kèm nguồn để đối chiếu.
3. **Đánh đổi gì?** Dữ liệu mẫu giúp diễn tập ổn định nhưng giới hạn địa danh và không chứng minh được chất lượng dịch vụ thật. Bản đồ cần mạng cho lớp nền, danh sách vẫn dùng được khi thiếu lớp nền.
4. **Bảo trì thế nào?** Hợp đồng v2 giữ nguyên. Khi sửa một màn hình, chạy lại luồng đi từ nhập đến xuất hồ sơ và bộ kiểm thử hồi quy cũ.

**Quy trình Chương 02.** Nhóm dùng Sprint ngắn, chia việc theo Jira và review bằng PR. Nhóm sáu người có thể làm song song sau khi chốt API. Ưu điểm là phát hiện sớm xung đột qua bước ghép thử. Hạn chế là hai PR cùng sửa phần kết quả, nên nhóm cần kiểm tra lại bảng chi phí ở cả bản đồ và danh sách khi đổi nền nhánh. Khi dùng cho báo cáo, đối chiếu G-01 với thông báo hiện hành và bổ sung biên bản họp thực tế, người tham gia, giờ bắt đầu và kết thúc, quyết định và việc còn mở.

## Kiểm thử tái lập

Ngày 13/12/2026, chạy cục bộ thành công 204 kiểm thử pytest, Ruff, TypeScript, Vite build thường và fixture, 38 ca Playwright trên Chrome gồm 27 ca hồi quy và 11 ca giao diện mới. Kiểm tra axe tự động trên trang chủ, biểu mẫu nâng cao, kết quả khi mất nền bản đồ, hộp thoại sửa và danh sách. Cần review độc lập bằng tay trên thiết bị thật. GitHub Actions kiểm backend và build frontend. Playwright chạy riêng tại máy phát triển.

Từ thư mục gốc, chạy trước khi khởi động bản xem thử vì cả hai chế độ build ghi vào `frontend/dist`.

```powershell
backend/.venv/Scripts/ruff.exe check backend/app backend/tests frontend/scripts/preview_fixture.py
Push-Location backend
.venv/Scripts/python.exe -m pytest -q
Pop-Location
npm --prefix frontend run build
npm --prefix frontend run build:fixture
```

Giữ bản xem thử ở cổng 4152 để kiểm tra smoke. Mở từng nhóm lệnh dưới đây trong cửa sổ PowerShell riêng tại gốc repo. Dùng Chrome đã cài trên máy.

```powershell
# 1. FastAPI
$env:SE214_ENV='development'
$env:SE214_DATA_MODE='fixture'
backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8102

# 2. Mock responder
$env:MOCK_BACKEND_PORT='8103'
node frontend/scripts/mock-backend.cjs

# 3. Vite → FastAPI
$env:VITE_BACKEND_TARGET='http://127.0.0.1:8102'
$env:VITE_USE_MOCK='false'
npm --prefix frontend run dev -- --host 127.0.0.1 --port 3152 --strictPort

# 4. Vite → mock responder
$env:VITE_BACKEND_TARGET='http://127.0.0.1:8103'
$env:VITE_USE_MOCK='false'
npm --prefix frontend run dev -- --host 127.0.0.1 --port 3153 --strictPort

# 5. Playwright
$env:E2E_LIVE_URL='http://127.0.0.1:3152'
$env:E2E_MOCK_URL='http://127.0.0.1:3153'
$env:E2E_SMOKE_URL='http://127.0.0.1:4152'
npm --prefix frontend run test:e2e -- --reporter=list
```

## Bàn giao và quay lại bản ổn định

- Quang Huy phụ trách giao diện, Thu An kiểm luồng độc lập, Quốc Hướng điều phối. Mốc đóng băng tính năng là 23 giờ 59 ngày 16/12. Giữ PR ở Draft qua buổi báo cáo 22/12. Dừng tiến trình local để kết thúc thử nghiệm. Bản phát hành hiện hành vẫn độc lập.
- Sau báo cáo, xác nhận #34 rồi #32 đã vào `develop`, đồng bộ lại và kiểm tra chênh lệch do squash. Chạy lại bộ test, kiểm tra CI, review độc lập và chỉ squash merge khi nhóm phê duyệt. Nếu phải hoàn tác sau merge, tạo PR revert cho commit squash và kiểm CI lại.
- Sau khi merge, ghi link PR, commit, lệnh kiểm thử, kết quả và giới hạn lên Jira trước khi chuyển Done. Chưa chạy dịch vụ Gemini hoặc ORS thật, chưa deploy và chưa có kết quả nghiệm thu của nhóm cho bản UI này.
