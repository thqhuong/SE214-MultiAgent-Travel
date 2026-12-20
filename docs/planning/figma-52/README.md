# VietRoute · Bản Figma nội bộ cho SCRUM-52

[Phiếu Sprint 5](https://thqhuong06.atlassian.net/browse/SCRUM-52) · [Bộ kiểm thử giao diện](../../../frontend/e2e/figma-preview.spec.ts) · [Hợp đồng API](../../architecture/api-contract-v1.md)

Bản này để nhóm kiểm tra UI qua buổi báo cáo ngày **22/12/2026**. Nhánh phát hành giữ nguyên. Giao diện lấy nền từ `1a4adbe`, đồng bộ `develop` tại `9b6bf59` rồi ghép thử [#34](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/34) và [#32](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/32) theo thứ tự. [OneSip #39](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/39) được giữ riêng. Dùng `git diff 04ce242..HEAD -- frontend` để đọc riêng phần thay đổi sau khi ghép.

## Bản chạy trực tiếp và bản dự phòng

[PR #41](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/41) dùng FastAPI để phục vụ giao diện cùng `/api/v2`. Bản trực tiếp chạy ở [4152](http://127.0.0.1:4152/), bản dự phòng chạy ở [4153](http://127.0.0.1:4153/). Nếu tab đang mở bản cũ, tải lại trang trước khi thử. Hai tiến trình chỉ lắng nghe trên máy hiện tại và dùng chung giao diện đã biên dịch.

Từ thư mục gốc repo, cài một lần bằng PowerShell với Python 3.11 và Node.js 20. Với ZIP, xem README trong gói và bỏ qua các lệnh npm.

```powershell
py -3.11 -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -e "./backend[dev,preview]"
npm --prefix frontend ci
npm --prefix frontend run build:local
```

**Chạy live.** Dùng tệp cấu hình backend riêng của nhóm. Thay đường dẫn minh họa bằng đường dẫn có sẵn trên máy. Có thể bỏ `--env-file` khi hai khóa đã nằm trong môi trường của tiến trình backend. Không chép khóa vào Git, frontend hay ZIP.

```powershell
backend/.venv/Scripts/python.exe frontend/scripts/preview_live.py --env-file "D:/duong-dan-rieng/backend/.env"
```

Trình chạy yêu cầu `SE214_ORS_API_KEY` và `SE214_GEMINI_API_KEY`. Khi thiếu khóa, trình chạy báo tên cấu hình bị thiếu. Sau khi xác minh gói miễn phí, billing và quota, mở [biểu mẫu live](http://127.0.0.1:4152/?view=planner). Kiểm tra nhãn **Dữ liệu trực tiếp**. Thử khứ hồi Hà Nội → Ninh Bình, 3 ngày, 2 người, 7 triệu đồng, ô tô cả hai chặng, văn hóa và thiên nhiên. Đổi ngày, phát hành trình, chuyển sang danh sách, mở nguồn giá, sửa ngân sách và xuất JSON. Đường liền là tuyến từ ORS. Nét đứt là mô phỏng. Đồng hồ minh họa tiến độ theo chiều dài đường đi.

**Chạy dự phòng.** Mở cửa sổ PowerShell thứ hai rồi chạy lệnh dưới đây. Trình chạy loại bỏ hai khóa khỏi môi trường riêng. Dùng điều kiện mặc định ở cổng 4153. Khi thiếu mạng, sơ đồ và danh sách vẫn dùng được sau khi đã cài thư viện. Dừng từng tiến trình bằng Ctrl+C.

```powershell
backend/.venv/Scripts/python.exe frontend/scripts/preview_fixture.py
```

## Gemini hiểu ghi chú và phân bổ lại lịch dài ngày · 14/12/2026

[Ghi chú ở 375 px](gemini-note-375.png) · [Mở giải thích ở 768 px](gemini-wish-768.png) · [Ngày 4 Cần Thơ ở 1440 px](gemini-can-tho-day4.png) · [Kết quả kiểm tra](gemini-live-checks.json) · [Nguồn địa điểm](../../data/regional-catalog.md)

Mở [biểu mẫu live](http://127.0.0.1:4152/?view=planner), chọn một tuyến, nhập mong muốn du lịch vào ô **Bạn muốn bổ sung thông tin gì?** (không cần tick checkbox) rồi bấm **Lập kế hoạch chuyến đi**. Khi có ghi chú hợp lệ và máy chủ bật tính năng, giao diện hiển thị thông báo Gemini (Google) sẽ phân tích ghi chú khi lập kế hoạch kèm nút **Chỉ xử lý trong VietRoute** nếu muốn xử lý cục bộ, và màn hình chờ hiển thị **Đang phân tích mong muốn của bạn…**. Lần lượt thử ưu tiên đi thuyền và thiên nhiên, hạn chế leo núi tại Ninh Bình. Với Đà Nẵng, chọn biển buổi sáng, hải sản và nghỉ ngơi buổi chiều. Với Cần Thơ, ưu tiên sông nước, đặc sản và mua quà ngày cuối. Chỉ dùng dữ liệu thử công khai. Mở **Theo ghi chú của bạn**, kiểm tra tên điểm và ngày trong lịch. Thử thêm một hoạt động vào ngày còn trống hoặc giữ thời gian tự do. Ghi chú từng chọn xử lý cục bộ được giữ nguyên chế độ cục bộ ở các lượt sửa lịch sau.

### Kết quả từ bản build local ở cổng 4152

| Tuyến | Giờ kết thúc từng ngày | Dự toán cả nhóm | Lượt HTTP | Trong đó Gemini | Đường vẽ / chặng di chuyển |
| --- | --- | --- | ---: | ---: | ---: |
| Hà Nội → Ninh Bình | 20:24 · 19:14 · 15:36 | 5.085.000–10.160.000 đ | 13 | 2 | 19/19 |
| Hội An → Đà Nẵng | 20:09 · 20:07 · 20:10 · 14:46 | 4.450.000–8.660.000 đ | 14 | 2 | 28/28 |
| TP.HCM → Cần Thơ | 20:08 · 18:51 · 16:54 · 17:19 · 16:17 | 8.875.000–18.160.000 đ | 15 | 2 | 33/33 |

Ba lượt cuối dùng Chrome thật ở chế độ headless, giao diện đã build và hai nhà cung cấp thật sau khi bỏ checkbox đồng ý thủ công. Cả ba đều trả về `complete`, `feasible`, không cảnh báo, không cần sửa, giữ nguyên `2` lượt model mỗi chuyến (`1` lượt phân tích ghi chú + `1` lượt lập lịch) và không phát sinh API call lúc đang gõ. Ngày 4 ở Cần Thơ có bốn điểm tham quan và một quán ăn (`5` điểm dừng), ngày 5 có hai chợ và hai quán ăn (`4` điểm dừng), kết thúc lúc `16:17`. Đối chiếu với lần thử trước tại `4bdf073` kết thúc ngày 4 lúc 11:18 và ngày 5 lúc 12:04. Các lượt có thể khác nhau về ghi chú, dữ liệu và đề xuất mô hình nên đây là đối chiếu minh họa.

Ngoài ba lượt trên, trong quá trình phát triển đã đối chiếu chín lượt qua FastAPI TestClient nối nhà cung cấp thật, gồm hai lượt có ghi chú và một lượt không có ghi chú mỗi tuyến. Đối chiếu HTTP 200, kết thúc STOP, nội dung JSON đã phân tích từ Gemini và lịch cuối sau validator. Không nhập ghi chú chỉ cần một lượt mô hình trong ba ca đối chứng. Có ngày kết thúc sớm khi chọn chiều thư thả. Tách riêng các lượt này khỏi 120 lượt đánh giá đã khóa. Tệp bằng chứng chỉ giữ các trường cần đối chiếu và không chứa ghi chú nguyên văn, prompt, khóa hoặc dữ liệu liên hệ.

### Phạm vi nghiệm thu

- Backend đạt Ruff, `verify-manifest` (`8/8`) và `295` kiểm thử pytest. Giao diện đạt `54` ca Playwright (gồm axe, tự động gửi ghi chú hợp lệ khi bấm lập lịch, không gọi API khi gõ, bỏ qua ghi chú trống/khoảng trắng, giữ chế độ **Chỉ xử lý trong VietRoute** qua sửa nhanh/hộp thoại, mở giải thích, thêm hoạt động và giữ lịch khi chỉnh thất bại). Cả hai bản build (`build` và `build:local`) đều đạt. Rà màn hình 320, 375, 768, 1024 và 1440 px bằng Chrome. Chưa thử trên điện thoại vật lý.
- `SE214_PREFERENCE_INTERPRETER` và `SE214_TRIP_MATRIX` bật mặc định trong trình chạy live nội bộ. Đặt từng biến bằng `0` rồi khởi động lại để tắt riêng từng tính năng. Máy chủ triển khai mặc định bật `SE214_TRIP_MATRIX` và tắt `SE214_PREFERENCE_INTERPRETER`. Xem [giới hạn V-04](../../data/provider-policy-v1.md) trước khi bật ngoài máy cá nhân.
- Bộ lọc riêng tư có thể giữ lại câu dùng từ mới để xử lý cục bộ. Giờ tham khảo, giá và tên địa điểm cần xác nhận lại trước khi đi. Thử thêm hoạt động luôn kiểm tra lại thời gian và ngân sách. Hệ thống có thể giữ khoảng trống nếu điều kiện không cho phép.

## Lịch dài ngày và mong muốn riêng tại 4bdf073 · 14/12/2026

[Ba tuyến mẫu trên điện thoại](long-preset-m.png) · [Nhập ghi chú](long-note-m.png) · [Đối chiếu ghi chú trên lịch Ninh Bình](long-personalised.png)

Chọn **Dùng lịch mẫu này** ở trang chủ hoặc chọn một tuyến ngay trên [biểu mẫu](http://127.0.0.1:4152/?view=planner). Cả hai cách điền cùng điều kiện khứ hồi bằng ô tô, từ 07:00 đến 21:00. Các hoạt động trên trang chủ chỉ minh họa. Khi nhấn **Lập kế hoạch chuyến đi**, ứng dụng tính lại theo dữ liệu có sẵn. Nếu chưa chọn mẫu, biểu mẫu giữ chuyến mặc định 2 ngày.

| Tuyến | Thời lượng | Nhóm | Ngân sách nhóm | Dự toán nhóm khi thử live |
| --- | ---: | ---: | ---: | ---: |
| Hà Nội → Ninh Bình | 3 ngày | 4 người | 11 triệu | 5,2–9,22 triệu đồng |
| Hội An → Đà Nẵng | 4 ngày | 2 người | 9 triệu | 3,765–7,14 triệu đồng |
| TP.HCM → Cần Thơ | 5 ngày | 4 người | 19 triệu | 8,45–14,94 triệu đồng |

1. Với tuyến 3 ngày, nhập “Nhóm mình thích đi thuyền, muốn ghé Tràng An và hạn chế leo núi.” vào **Bạn muốn bổ sung thông tin gì?**. Lần thử có Tràng An, Tam Cốc và bỏ qua Hang Múa, Núi Kỳ Lân. Khung **Theo ghi chú của bạn** đối chiếu mong muốn với các điểm đã xếp.
2. Sửa chuyến, kiểm tra ghi chú vẫn còn. Xóa ghi chú rồi tính lại để bỏ ưu tiên. Máy chủ đối chiếu cụm từ tiếng Việt và tên địa điểm trong danh mục. Đây là ưu tiên mềm, phụ thuộc dữ liệu, giờ mở cửa và ngân sách. Không nhập thông tin cá nhân. Tại mốc này ghi chú tối đa 300 ký tự chỉ được so khớp cục bộ. Cách bật phân tích trực tiếp ở bản mới được mô tả ở trên.
3. Với tuyến 5 ngày, kiểm tra từng ngày có điểm tham quan, không xếp trước giờ mở cửa và không lặp địa điểm. Lần thử cuối có chợ nổi Cái Răng và Mỹ Khánh vào ngày 2, ăn sáng và ghé Nhà cổ Bình Thủy lúc 08:23 ngày 3. Ngày 4 và 5 vẫn chỉ có một điểm tham quan mỗi ngày. Giờ kết thúc là giới hạn trên. Số điểm và mật độ hoạt động thực tế có thể thấp hơn lịch minh họa.

Các số liệu trên là ba lần thử trực tiếp trong quá trình phát triển, tách khỏi benchmark. Cả ba trả về `complete` và `feasible`. Hai tuyến đầu được thử trước khi điều chỉnh phân bổ điểm vào các ngày trống. Lần thử cuối của Cần Thơ dùng 23 lượt HTTP, trong đó 1 lượt Gemini, mất 11,9 giây. Có lần thử trước đó gặp giới hạn nhà cung cấp (HTTP 503). Khi gặp lỗi này, đợi trước khi thử lại hoặc dùng bản dự phòng ở cổng 4153 để kiểm tra giao diện với dữ liệu mẫu.

Kiểm tra cục bộ đạt 248 ca pytest, Ruff, 51 ca Playwright trên Chrome và hai lệnh `npm --prefix frontend run build`, `npm --prefix frontend run build:local`. Các ca mới kiểm tra ba tuyến ở cả hai điểm vào, giữ và xóa ghi chú, tương thích máy chủ cũ, tránh lộ nội dung trong lời gọi mô hình và tệp xuất, giờ mở cửa, phân bổ điểm cho ngày giữa chuyến và giới hạn tài nguyên sau khi sửa lịch.

## Kiểm tra trang kết quả trên máy tính và điện thoại

[Chọn Tràng An trên bản đồ](result-route-1440.png) · [Tổng thời gian ngày 1](result-day-375.png) · [Chi phí và hướng dẫn đang thu gọn](result-details-375.png)

Ảnh chụp từ bản build cục bộ dùng lại phản hồi Hà Nội → Ninh Bình, 4 người, 2 ngày đã lưu ở `3ff37d2`. Nhóm có thể kiểm tra cùng dữ liệu mà không gọi lại Gemini. Thực hiện các bước sau với bản dự phòng ở cổng 4153 để thử tương tác.

1. Đổi ngày và đối chiếu tên ngày, số điểm dừng cùng thời gian di chuyển, tham quan, ăn uống và nghỉ. Trên màn hình hẹp, bảng thời gian nằm trước bản đồ.
2. Rê chuột và chuyển tiêu điểm bằng Tab qua vài mục. Đồng hồ và tuyến đường phải giữ nguyên. Bấm một chặng hoặc chọn bằng Enter hay phím cách. Chỉ đường đi của chặng đã chọn hiện trên bản đồ. Khi chọn điểm dừng, bản đồ ưu tiên đường đến điểm đó, dùng chặng nội vùng kế tiếp ở đầu hành trình hoặc sau khi vừa đến từ tỉnh khác.
3. Chọn **Toàn tuyến**, kéo thanh thời gian rồi phát lộ trình. Đổi ngày để kiểm tra lựa chọn cũ đã được xóa. Ở chế độ **Danh sách**, các thẻ lịch trình chỉ hiển thị thông tin.
4. Mở riêng từng mũi tên ở khung phương tiện, bảng chi phí và từng tiêu đề hướng dẫn. Khi thu gọn, hai loại phương tiện áp dụng, tổng dự toán, trạng thái ngân sách và cảnh báo vẫn đọc được. Mở hướng dẫn để xem nội dung, nguồn và giấy phép.

Bản giao diện tại `4bd3d6f` cùng các kiểm thử tại `ba0e2d7` đạt 49/49 ca Playwright trên Chrome, gồm kiểm tra axe và thao tác chạm giả lập ở 375 px. Cả `build` và `build:local` đều thành công. Khi chuyển nhanh giữa điểm, chặng và **Toàn tuyến**, lần kiểm tra đầu phát hiện góc nhìn còn phóng gần. Sau khi sửa, chuỗi này đạt 4/4 lần chạy riêng rồi đạt trong bộ kiểm thử đầy đủ. Vẫn cần kiểm tra trên điện thoại thật.

## Kiểm tra chất lượng lịch ngày 13/12/2026

[SCRUM-53](https://thqhuong06.atlassian.net/browse/SCRUM-53) phụ trách dữ liệu, [SCRUM-54](https://thqhuong06.atlassian.net/browse/SCRUM-54) lập lịch, [SCRUM-55](https://thqhuong06.atlassian.net/browse/SCRUM-55) chi phí, [SCRUM-56](https://thqhuong06.atlassian.net/browse/SCRUM-56) kiểm định, [SCRUM-57](https://thqhuong06.atlassian.net/browse/SCRUM-57) giao diện, [SCRUM-58](https://thqhuong06.atlassian.net/browse/SCRUM-58) kiểm thử tích hợp. Xem [bộ kiểm thử hồi quy](../../../backend/tests/integration/test_live_itinerary.py).

Giữ điều kiện ban đầu trong biểu mẫu ở cổng 4152, đi ô tô khứ hồi Hà Nội – Ninh Bình, 4 người, 2 ngày, 6 triệu đồng, 07:00–21:00, nhịp độ Cân bằng. Lịch mẫu ở trang chủ chỉ minh họa. Mỗi lần gửi biểu mẫu có thể nhận kết quả khác.

| Chỉ số | Bản d7a4bab | Lượt kiểm tra P0 và P1 |
| --- | --- | --- |
| Tham quan ngày 1 | Tràng An, Hang Múa | Tràng An, Hang Múa, Phố cổ Hoa Lư |
| Số quán trong lịch ngày 1 | 0 | 2 |
| Về khu lưu trú | 14:44 | 20:20 |
| Về Hà Nội ngày 2 | 14:54 | 14:24 |
| Cận trên dự toán nhóm | 5.820.000đ | 6.000.000đ |
| Lượt HTTP, lượt Gemini, token | 12, 1, 2.356 | 18, 1, 2.382 |
| Tổng thời gian xử lý | 7,486 giây | 12,334 giây |

Gemini 3.5 Flash-Lite trả HTTP 200 và kết thúc với `STOP`. Lịch chính gồm Tràng An, Hang Múa, Tam Cốc và Cố đô Hoa Lư. Danh sách bổ sung có Bái Đính, Phố cổ Hoa Lư, Nhà hàng Trung Tuyết và Coffee Phong. Bộ lập lịch kiểm tra thêm các quán từ ORS. Lịch được chọn có ăn trưa 11:30, ăn tối 17:30 và dạo phố 18:48–20:03. Khung 15:24–17:02 dành cho thời gian tự do. Ngày 2 khách tự chọn bữa trưa. Tổng 24 suất ăn, cận dưới 3.165.000đ. Dự toán tham khảo, chưa xác nhận giá từng dịch vụ. [Sở Du lịch Ninh Bình](https://sodulich.ninhbinh.gov.vn/vi/tin-tuc-su-kien/pho-co-hoa-lu-1436.html) công bố miễn phí vào phố cổ, đi thuyền là dịch vụ riêng.

[Chọn nhịp độ trên máy tính](pace-wide.png) · [Điện thoại](pace-mobile.png) · [Timeline và bản đồ](NinhBinh-lich-toi.png) · [Phân bổ thời gian](NinhBinh-mobile.png). Ảnh giao diện dùng lại cùng phản hồi live để đối chiếu các kích thước.

### Cách kiểm chứng khi vấn đáp

- **Đúng đắn**. POI Agent tách quán ăn khỏi điểm tham quan. Coordinator giữ phương án đã kiểm định, thử thêm điểm, tính lại các chặng, chi phí và gọi PlanValidatorV2. Khi quán đóng cửa, hết tài nguyên hoặc tuyến bị lỗi, lịch hợp lệ gần nhất vẫn dùng được.
- **Tiện dụng**. So sánh nhịp độ, mở toàn tuyến, chọn biểu tượng mặt trăng rồi đối chiếu đồng hồ với timeline. Sửa ngân sách và xuất JSON.
- **Hiệu quả**. Dùng khoảng cách để sàng lọc, sau đó kiểm lại bằng tuyến có hướng. Dùng cache trong một yêu cầu. Đổi lại, thêm điểm có thể cần thêm HTTP và thời gian xử lý.
- **Tương thích**. Kiểm thử API cũ không nhận `pace`, fixture và live. Khi thiếu hình học, giao diện vẫn ghi rõ tuyến mô phỏng.
- **Khả năng tiến hóa**. Thay provider qua DI, kiểm tra độc lập bằng dữ liệu cố định trong pytest. Chính sách chọn điểm và phần vẽ lịch có thể thay đổi riêng.

Hai lượt live là ví dụ minh họa, không đủ để kết luận hiệu quả chung. Bộ 12 ca và 120 lượt danh nghĩa giữ nguyên, kiểm tra manifest SHA-256 riêng. Dùng bản ổn định tại `d7a4bab` khi cần quay lại. Giữ Draft qua báo cáo và chờ review độc lập.

## Bằng chứng live ngày 13/12/2026

Các lượt riêng lẻ trên máy nhóm dùng Gemini 3.5 Flash-Lite và ORS. Thời gian lấy từ `resource_usage.elapsed_ms`. Số liệu có thể thay đổi theo lần chạy. Bảng giữ cả những kết quả không khả thi, tách khỏi benchmark 120 lượt đã khóa.

| Hành trình | Kết quả | HTTP ra ngoài | Lượt model | Token | Giây |
| --- | --- | ---: | ---: | ---: | ---: |
| Hà Nội ↔ Ninh Bình, 7 triệu | Đủ, khả thi, 2–3–2 điểm tham quan, 12 chặng ORS, 2 trích dẫn | 16 | 1 | 2.691 | 9,216 |
| Sửa xuống 6,5 triệu | Đủ, khả thi, 0 vi phạm | 16 | 1 | 2.711 | 8,440 |
| Hải Châu → Sơn Trà | Thiếu một phần, cận trên 1,82 triệu vượt 620.000 đồng | 14 | 3 | 6.094 | 9,798 |
| TP.HCM → Cần Thơ | Thiếu một phần, cận trên 4,04 triệu vượt 40.000 đồng | 6 | 2 | 5.167 | 7,045 |
| Quảng Ngãi → Ba Tơ | Chưa tìm được điểm phù hợp, chưa xác minh khả thi | 5 | 0 | 0 | 3,385 |

- Lượt đầu Hải Châu và Ba Tơ trả 422 do kết quả tra cứu chỉ có tên tỉnh. Sau khi bổ sung tối đa một lượt tìm tên không dấu cho mỗi địa danh, cả hai trả 200. Bộ phân giải vẫn kiểm tra tên và tỉnh. Khi thiếu dữ liệu, ca Ba Tơ dừng trước bước gọi Gemini.
- Tạo lịch Hà Nội và sửa lịch đều gửi POST thật qua Chrome. Để tránh gửi lại cùng yêu cầu, lúc kiểm tra sửa lịch đã nạp lại phản hồi thành công trước đó. Hai tệp JSON xuất khớp nội dung trả về. Ba tuyến khác dùng trực tiếp API v2 theo dữ liệu trong `backend/scripts/live_smoke.py`, sau đó phát lại trên Chrome để kiểm tra trạng thái. Lượt kiểm thử live tự động riêng qua trình duyệt mất 9,090 giây backend, 16 HTTP, 1 model, 2.695 token.
- Ảnh chụp từ phản hồi Hà Nội ↔ Ninh Bình được phát lại trên giao diện đã biên dịch gồm [toàn tuyến ngày 1](live-route-1440.jpg), [ngày 2](live-day2-1440.jpg), [điện thoại 375 px](live-mobile-375.jpg) và [chi phí](live-costs-1440.jpg).
- Các trang chỉ gọi tìm kiếm khi người dùng nhập từ 3 ký tự và ngừng 500 ms. Khi đổi truy vấn, trình duyệt hủy lượt cũ. Có thể bỏ qua gợi ý và nhập tự do. Nếu backend báo dùng bộ lập lịch dự phòng, giao diện hiện cảnh báo. Người dùng tự chọn bản mẫu khi cần.

## Chuẩn bị Render và Pages

Nguyễn Huy xác minh V-01 trước khi dùng Render Free. Cấu hình backend từ `render.yaml` với cùng phiên bản mã, hai khóa chỉ trên Render, `SE214_DATA_MODE=live` và `SE214_ALLOWED_ORIGINS` khớp chính xác origin Pages. Quang Huy cấu hình Pages với thư mục `frontend`, lệnh `npm run build`, đầu ra `dist`, `VITE_USE_MOCK=false` và `VITE_API_BASE_URL` là origin HTTPS của Render, không kèm đường dẫn. Kiểm tra `/healthz`, CORS, `/api/v2/capabilities`, cold/warm và bằng chứng ORS theo SCRUM-34. Bản này mới kiểm tra cục bộ.

Kiểm tra live riêng bằng lệnh dưới đây. Chạy từ gốc repo sau khi kiểm tra quota. Đặt `E2E_LIVE_PLAN` bằng 1 để gửi một hành trình thật. Nếu bỏ biến này, bài kiểm tra chỉ xác nhận kết nối và cấu hình. Khi chạy trên Pages, đổi URL và đặt thêm `E2E_SMOKE_API_ORIGIN` bằng origin Render. Dừng nếu có 429, quota hoặc `MODEL_UNAVAILABLE`. Tránh chạy toàn bộ Playwright với cổng live.

```powershell
$env:E2E_SMOKE_URL='http://127.0.0.1:4152'
$env:E2E_SMOKE_DATA_MODE='live'
$env:E2E_LIVE_PLAN='1'
npm --prefix frontend run test:e2e -- deploy-smoke.spec.ts --reporter=list
$env:E2E_SMOKE_DATA_MODE=$null
$env:E2E_LIVE_PLAN=$null
$env:E2E_SMOKE_URL=$null
```

## Kịch bản dự phòng

- Chọn ngày ở một trong ba lịch minh họa. **Dùng lịch mẫu này** điền điều kiện để người dùng kiểm tra trước khi gửi. Phần minh họa chưa gọi API. Dữ liệu mẫu phía server chỉ bao phủ một số tuyến.
- Chọn **Lên lịch trình ngay**, giữ mặc định Hà Nội → Ninh Bình, 2 ngày, 4 người, 6 triệu đồng cả nhóm. Lập kế hoạch, so sánh 2 ngày, thử phát hành trình, chuyển sang danh sách rồi xem các khoản chi, nguồn và giả định. Bản đồ thể hiện thứ tự chặng theo tọa độ, chỉ dùng để minh họa.
- Sửa nhanh ngân sách hoặc mở **Sửa toàn bộ điều kiện**. Thử đóng bằng Escape. Khi tính lại lỗi, thử xuất JSON để đối chiếu với kết quả thành công gần nhất.
- [Chế độ QA](http://127.0.0.1:4153/?view=planner&devtools=1) dành cho việc đổi kịch bản và chẩn đoán. Tham số URL chỉ điều khiển cách hiển thị. Không nhập khóa thật vào trình duyệt. Khi mất mạng, có thể đọc lịch dạng danh sách. Nền bản đồ trực tuyến có thể không hiện.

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
| Hiệu quả | Kiểm thử xác nhận không gọi API lúc xem lịch minh họa, ngăn gửi lặp trong thời gian chờ 429 và cho hủy. Đã đo từng lượt trên máy nhóm, chưa đo cold start trên Render. |
| Tương thích | So sánh JSON xuất với payload thành công, kể cả sau khi sửa thất bại. Kiểm chiều rộng 320, 375, 768, 1024 và 1440 px. |
| Tiến hóa | Tách biểu mẫu, hộp thoại dùng chung, trình bày lịch và kết nối API. Có thể thay fixture để tái hiện lỗi mà không sửa bộ tính tiền. |

**Bốn câu hỏi Chương 00**

1. **Vì sao tách kiến trúc?** React phụ trách nhập và đọc lịch. FastAPI điều phối, tính giờ và chi phí. Các bộ kết nối cung cấp dữ liệu. Cùng giao diện có thể kiểm thử với fixture.
2. **Vì sao trình bày như vậy?** Người dùng cần biết đi được hay không và phần nào còn thiếu. Giao diện hiển thị hai kết luận riêng từ backend sau kiểm tra lịch, kèm nguồn để đối chiếu.
3. **Đánh đổi gì?** Dữ liệu mẫu giúp diễn tập ổn định nhưng giới hạn địa danh và không chứng minh được chất lượng dịch vụ thật. Bản đồ cần mạng cho lớp nền, danh sách vẫn dùng được khi thiếu lớp nền.
4. **Bảo trì thế nào?** Hợp đồng v2 giữ nguyên. Khi sửa một màn hình, chạy lại luồng đi từ nhập đến xuất hồ sơ và bộ kiểm thử hồi quy cũ.

**Quy trình Chương 02.** Nhóm dùng Sprint ngắn, chia việc theo Jira và review bằng PR. Nhóm sáu người có thể làm song song sau khi chốt API. Ưu điểm là phát hiện sớm xung đột qua bước ghép thử. Hạn chế là hai PR cùng sửa phần kết quả, nên nhóm cần kiểm tra lại bảng chi phí ở cả bản đồ và danh sách khi đổi nền nhánh. Khi dùng cho báo cáo, đối chiếu G-01 với thông báo hiện hành và bổ sung biên bản họp thực tế, người tham gia, giờ bắt đầu và kết thúc, quyết định và việc còn mở.

## Kiểm thử tái lập

Ngày 13/12/2026, chạy cục bộ thành công 210 kiểm thử pytest, Ruff, TypeScript, Vite build triển khai và build cục bộ, 44 ca Playwright trên Chrome gồm 38 ca có sẵn và 6 ca bổ sung. Kiểm tra axe tự động trên trang chủ, biểu mẫu nâng cao, kết quả khi mất nền bản đồ, hộp thoại sửa và danh sách. Cần review độc lập bằng tay trên thiết bị thật. GitHub Actions kiểm backend và build frontend. Playwright chạy riêng tại máy phát triển.

Từ thư mục gốc, chạy trước khi khởi động bản xem thử vì các chế độ build cùng ghi vào `frontend/dist`.

```powershell
backend/.venv/Scripts/ruff.exe check backend/app backend/tests frontend/scripts/preview_fixture.py
Push-Location backend
.venv/Scripts/python.exe -m pytest -q
Pop-Location
npm --prefix frontend run build
npm --prefix frontend run build:local
```

Giữ bản fixture ở cổng 4153 để kiểm tra smoke. Mở từng nhóm lệnh dưới đây trong cửa sổ PowerShell riêng tại gốc repo. Dùng Chrome đã cài trên máy.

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
$env:E2E_SMOKE_URL='http://127.0.0.1:4153'
npm --prefix frontend run test:e2e -- --reporter=list
```

## Bàn giao và quay lại bản ổn định

- Quang Huy phụ trách giao diện, Thu An kiểm luồng độc lập, Quốc Hướng điều phối. Mốc đóng băng tính năng là 23 giờ 59 ngày 16/12. Giữ PR ở Draft qua buổi báo cáo 22/12. Dừng tiến trình local để kết thúc thử nghiệm. Bản phát hành hiện hành vẫn độc lập.
- Sau báo cáo, xác nhận #34 rồi #32 đã vào `develop`, đồng bộ lại và kiểm tra chênh lệch do squash. Chạy lại bộ test, kiểm tra CI, review độc lập và chỉ squash merge khi nhóm phê duyệt. Nếu phải hoàn tác sau merge, tạo PR revert cho commit squash và kiểm CI lại.
- Sau khi merge, ghi link PR, commit, lệnh kiểm thử, kết quả và giới hạn lên Jira trước khi chuyển Done. Đã kiểm tra Gemini và ORS trên máy, chưa triển khai lên dịch vụ công khai và đang chờ nhóm review.
