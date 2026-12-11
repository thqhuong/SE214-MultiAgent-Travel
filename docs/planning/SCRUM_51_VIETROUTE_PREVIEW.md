# VietRoute Preview 1.1.0-rc.1

Bản frontend để nhóm SE214 xem trước thiết kế trong đợt đóng băng ngày 16/12 và chuẩn bị báo cáo ngày 22/12/2026. Nhánh `feat/SCRUM-51-vietroute-onesip-ui` bắt đầu từ `origin/develop` tại `8dcca619f7736972e23efcdb44510ad5d8a60c16`. [SCRUM-51](https://thqhuong06.atlassian.net/browse/SCRUM-51)

- Trang chủ `/` áp dụng nền kem, header vàng, CTA cam và hero Ninh Bình theo OneSip bản nhóm đang triển khai. Mục lịch mẫu đọc fixture Hà Nội → Ninh Bình, 2 người, 2 ngày. [OneSip](https://cnw-demo-react.vercel.app/#/)
- `/planner` tải riêng, giữ form, lỗi theo trường và chức năng chọn địa danh. Tùy chỉnh gộp phương tiện, sở thích và ràng buộc. Bản build thông thường tiếp tục gọi API v2 theo cấu hình hiện có.
- Kết quả phân biệt khả thi với độ đầy đủ dữ liệu. Timeline, chi phí, nguồn, sửa chuyến và xuất JSON tiếp tục dùng kết quả của API hoặc chế độ mẫu được chọn.
- Ảnh hero WebP lấy từ ảnh Ninh Bình đã có ở VietRoute, giữ nguyên màu. Lora và Be Vietnam Pro được đóng gói tại chỗ, kèm giấy phép OFL trong `frontend/public/fonts/`.

## Chạy bản cố định

Tải tệp `vietroute-preview-1.1.0-rc.1.zip` từ [bản RC trong kho riêng tư](https://github.com/thqhuong/SE214-MultiAgent-Travel/releases/tag/frontend-v1.1.0-rc.1). Giải nén, mở terminal tại thư mục chứa `index.html` rồi chạy lệnh dưới đây.

```powershell
python -m http.server 4313 --bind 127.0.0.1
```

Mở [trang chủ preview](http://127.0.0.1:4313/). Gói có thể chạy offline sau khi tải và dùng các kịch bản mẫu có nhãn. Thẻ Git và `preview-manifest.json` trong gói ghi commit nguồn để có thể dựng lại bằng `npm ci` và `npm run build:preview`.

Mỗi lần sửa sau RC tạo tag mới và gói mới. Khi hết đợt báo cáo, review PR cùng hai nhánh công việc đang chạm planner. Nếu cần quay lại sau khi tích hợp, deploy bản đã xác minh theo SHA cũ rồi revert PR bằng một PR riêng. [Cold start và chi phí, PR #34](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/34) · [Bản đồ 2D, PR #32](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/32)

## Đối chiếu hình ảnh và kiểm thử

| Bề rộng | Form gốc | Landing mới | Form mới | Kết quả mới |
| --- | --- | --- | --- | --- |
| 375 px | [Trước](screenshots/scrum-51/before-375.png) | [Landing](screenshots/scrum-51/landing-375.png) | [Planner](screenshots/scrum-51/planner-375.png) | [Kết quả](screenshots/scrum-51/result-375.png) |
| 768 px | [Trước](screenshots/scrum-51/before-768.png) | [Landing](screenshots/scrum-51/landing-768.png) | [Planner](screenshots/scrum-51/planner-768.png) | [Kết quả](screenshots/scrum-51/result-768.png) |
| 1440 px | [Trước](screenshots/scrum-51/before-1440.png) | [Landing](screenshots/scrum-51/landing-1440.png) | [Planner](screenshots/scrum-51/planner-1440.png) | [Kết quả](screenshots/scrum-51/result-1440.png) |

- Frontend build thường và build preview qua. Playwright **25/25** với FastAPI fixture và responder mô phỏng lỗi. Các ca gồm Back/Forward, reload, hủy, địa danh mơ hồ, 429/503/504, lịch cũ khi replan lỗi, nguồn và bố cục ở ba bề rộng.
- Ruff sạch và Pytest **188/188**. Smoke bản build offline đã thử tạo lịch và kiểm dữ liệu trong JSON tải xuống. Lần thử chặn request ngoài local và mọi đường dẫn API trên bản preview.
- Đường dẫn `/` và `/planner` đã kiểm trên Wrangler Pages local. File redirect wildcard cũ được gỡ vì Wrangler bỏ qua rule lặp. Pages phục vụ SPA bằng fallback mặc định. [Tài liệu Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering)
- Cloudflare CLI thiếu xác thực phiên hiện tại. Bản bàn giao là gói preview trong kho GitHub riêng tư và bản chạy local.
