# Nhật Ký Phản Hồi Người Dùng & Xử Lý Lỗi Thực Tế — VietRoute

> Theo dõi vòng lặp đánh giá trải nghiệm người dùng (`vietroute-traveler-persona`) và xử lý lỗi (`vietroute-feedback-resolver`) trên nhánh `fix/SCRUM-34-live-data-completeness`.

## Tổng quan phân loại phạm vi

- **Ưu tiên xử lý ngay (`FIX_NOW`):** Chất lượng, độ rõ ràng và tính thực dụng của **kết quả lập lịch trình** (phương tiện, bến xe/nhà ga/sân bay, điểm đón/trả, khung giờ dự kiến, chất lượng địa điểm tham quan, nhịp độ lịch trình).
- **Ghi nhận Backlog UI riêng (`DEFERRED_UI_BACKLOG` — chưa sửa theo chỉ đạo người dùng 04/12/2026):** Cách hiển thị và dịch thuật bảng kê chi phí (`PlanResultView.tsx`).

---

## Danh sách phản ánh (`FB-001` trở đi)

### `FB-001` — Kết quả lập lịch trình còn mơ hồ (thiếu phương tiện rõ ràng, bến xe/sân bay, khung giờ dự kiến)
- **Nguồn & Vòng:** Người dùng chính thức (Round 0 — 04/12/2026)
- **Mức độ:** `P0 — Blocker`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Mô tả nguyên nhân gốc đã phát hiện:**
  1. Các điểm neo (`origin_anchor`, `destination_anchor`, `stay_area_anchor`) trong `timeline_v2.py` chỉ ghi tên thành phố thô từ Pelias (như `"Hanoi"`, `"Ninh Bình"`) với `visit_minutes = 0`, không thể hiện tên bến xe / nhà ga / sân bay / khu vực lưu trú theo phương tiện người dùng chọn.
  2. Khi chọn `coach` (xe khách), `train` (tàu hỏa), `flight` (máy bay) hoặc `motorbike` (xe máy), OpenRouteService không có lịch chạy tuyến tương ứng nên các chặng liên tỉnh trả về `duration_minutes_range = null` và đồng loạt hiển thị `"Chưa rõ giờ"`, thiếu luôn khung giờ dự kiến tham khảo lẫn điểm đón/trả.
  3. Thời lượng tham quan ở chế độ live trong `_poi_stop()` bị khóa ở cận dưới `30 phút` cho mọi địa điểm, kết hợp đặt giờ ăn trưa/nghỉ sớm (~10:42) và lẫn tên điểm OSM ngoại ngữ/tạp nham (như `"Bruecke"`).
  4. Giao diện `PlanResultView.tsx` hiện nhãn tiếng Anh thô `(car)`, `(walk)` ở các chặng di chuyển, chưa hiện khung giờ `HH:MM → HH:MM` ngay trên chặng nối, hiện chặng dư `0.0 km · ~0 phút` cùng vị trí, và không hiển thị danh sách `plan.explanations` chứa tóm tắt & hướng dẫn di chuyển.
- **Hướng xử lý:**
  - Tạo danh mục bến xe / nhà ga / sân bay & chuẩn hóa địa danh tiếng Việt tại `app/core/vn_transport_hubs.py` (nguồn `S-VN-HUB-REF`, `provenance_mode="catalog"`).
  - Làm sạch POI rác/ngoại ngữ & chuẩn hóa tên địa danh Việt trong `app/adapters/ors.py`.
  - Nâng cấp lịch trình live trong `app/core/timeline_v2.py` & `coordinator_v2.py` (giữ nguyên 100% chế độ `fixture` và `benchmark`): thời lượng tham quan thực tế 60–75 phút, nghỉ trưa đúng nhịp, tên điểm dừng/bến xe/ga/sân bay rõ ràng, kèm `E-TRANSPORT-HUB` hướng dẫn khung giờ dự kiến & giờ có mặt trung thực.
  - Cập nhật phần hiển thị lịch trình/phương tiện/giải thích trong `PlanResultView.tsx` (không đụng tới bảng kê chi phí).

---

### `FB-002` — Bảng kê giá trị chi phí format kém, để nguyên tên đối tượng/enum CSDL (`"transport"`, `"food"`, `"group_leg"`...)
- **Nguồn & Vòng:** Người dùng chính thức (Round 0 — 04/12/2026)
- **Mức độ:** `P1 — Major (UI Backlog)`
- **Phân loại:** `DEFERRED_UI_BACKLOG`
- **Trạng thái:** `Logged — Tạm hoãn sửa UI theo yêu cầu người dùng`
- **Ghi nhận hiện trạng & nguyên nhân gốc để xử lý ở đợt sau:**
  - Tại `project/frontend/src/components/PlanResultView.tsx` (vùng *Bản Kê Chi Phí Toàn Nhóm*, các dòng `374–424`):
    1. Backend `CostItem` (`project/backend/app/models/contracts_v2.py:275-287`) hiện chưa trả trường `name` thân thiện người dùng; giao diện dùng fallback `{item.name || item.category}` nên in nguyên tên enum CSDL bằng tiếng Anh gồm `"transport"` (lặp lại 3 dòng cho `C-OUT`, `C-RETURN`, `C-LOCAL`), `"stay"`, `"food"`, `"activity"`, `"other"`.
    2. Cột mô tả định lượng in nguyên mã đơn vị kỹ thuật `${item.quantity} ${item.unit}` như `"1 group_leg"`, `"1 room_night"`, `"12 person_meal"`, `"12 person_visit"`, `"2 person_leg"`.
    3. Cảnh báo khoản thiếu chi phí (dòng `378`) cũng fallback `{missingItem?.name || missingItem?.category || id}`.
    4. Cần thiết kế lại nhóm hiển thị/bảng kê chi phí dễ hiểu hơn cho người dùng Việt Nam (ánh xạ rõ `C-OUT` = *Di chuyển chiều đi*, `C-RETURN` = *Di chuyển chiều về*, `C-LOCAL` = *Di chuyển tại điểm đến*, `C-STAY` = *Lưu trú (khách sạn/homestay)*, `C-FOOD` = *Ăn uống*, `C-ACTIVITY` = *Vé tham quan & trải nghiệm*, dịch đơn vị `chặng`, `đêm phòng`, `bữa ăn`, `lượt tham quan`, kèm đơn giá/người hoặc /nhóm dễ so sánh).
- **Lưu ý quy trình:** Không chỉnh sửa bảng kê chi phí trong các commit của đợt sửa kết quả lập lịch này; chỉ mở sửa sau khi kết quả lập lịch đạt `SATISFIED` và người dùng chuyển sang xử lý UI bảng kê.

---

## Phản ánh từ Vòng 1 (`vietroute-traveler-persona` — 04/12/2026) · `VERDICT: NEEDS_IMPROVEMENT`

> Kiểm tra 4 chuyến thực tế ở chế độ Live (`Hà Nội → Ninh Bình` ô tô, `TP.HCM → Cần Thơ` xe khách, `Hà Nội → Đà Nẵng` máy bay, `Đà Nẵng → Hội An` xe máy/đi bộ) và giao diện trực tiếp tại `http://127.0.0.1:3000`.

### `FB-003` — Ngày 1 (và chiều về) mất toàn bộ khung giờ (`Theo lịch hãng / N/A → N/A`) khi đi Xe khách, Máy bay, Xe máy
- **Mức độ:** `P0 — Blocker`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** Theo hợp đồng `TimelineValidator` (`trip-domain-v1.md`), các chặng `route_support="unavailable"` giữ `arrival_time = null` trong JSON. Tuy phần tóm tắt `E-TRANSPORT-HUB` đã ước tính giờ tới tham khảo nhưng bảng timeline chi tiết Ngày 1 lại để trống `"Theo lịch hãng / Chưa gắn giờ thực"`, kể cả giờ ăn trưa, giờ nhận phòng và khi người dùng tự lái xe máy.
- **Hướng xử lý:** Giữ `Stop.arrival_time = None` trong API để bảo toàn bất biến kiểm định, bổ sung `E-TIMING-GUIDE` nối khung giờ dự kiến tham khảo cho Ngày 1 trong backend, đồng thời trên `PlanResultView.tsx` nội suy và gắn nhãn minh bạch khung giờ *dự kiến tham khảo* (`~10:35 → ~11:55`) cho các điểm/chặng nối tiếp ở chế độ Live.

### `FB-004` — Điểm dừng Live còn dính điểm rác / không hợp lý (căng-tin, club, quán ăn nhỏ) và thiếu thắng cảnh nổi tiếng ngoài bán kính 2 km
- **Mức độ:** `P0 — Blocker`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** `OpenPoiService` chỉ tìm tối đa 2 km quanh tâm thành phố nên bỏ sót danh thắng biểu tượng (Tràng An, Tam Cốc, Hang Múa, Chợ nổi Cái Răng, Ngũ Hành Sơn, Chùa Linh Ứng...), đồng thời nhồi `sustenance` và tên tạp nham như `XK Club`, `Căn tin 1+2+3`, `Mì cay 186`, `phở`, `Bãi Đậu xe`, `T T Coffee`.
- **Hướng xử lý:** Nâng cấp bộ lọc tên/nhóm và hạ ưu tiên `sustenance` thuần túy sau các danh thắng trong `OrsCatalog`; bổ sung danh mục danh thắng vùng (`app/core/vn_regional_pois.py`, nguồn `S-VN-GUIDE-POI`, `provenance_mode="catalog"`) gắn tọa độ GPS thật để ORS tính đường đi chuẩn.

### `FB-005` — Chuyến phổ thông Hà Nội → Ninh Bình gặp lỗi `504 PROVIDER_TIMEOUT` khi gọi lần đầu
- **Mức độ:** `P0 — Blocker`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** `Settings.provider_timeout_seconds = 20.0` hơi sát với độ trễ cold-start của HeiGIT `/openpoiservice/v0/pois` (có lúc chạm 21–26 giây).
- **Hướng xử lý:** Tăng mặc định `provider_timeout_seconds` lên `35.0` giây trong `app/config.py`.

### `FB-006` — Nhịp độ ngày bất hợp lý: kết thúc lúc `12:17`–`13:26`, nghỉ trưa lúc `09:33`–`10:49` sáng
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** Chi phí `C-LOCAL` (`50k–120k`/chặng) khiến ngân sách 6 triệu cho 4 người bị cắt xuống còn **1 điểm/ngày**, đồng thời mỗi ngày tối đa 3 điểm với thời lượng 60–75 phút kết thúc từ đầu giờ chiều và đẩy giờ nghỉ trưa lên trước 11:00.
- **Hướng xử lý:** Hiệu chỉnh đơn giá tham khảo `C-LOCAL` ô tô thực tế hơn (`30k–70k`/chặng), cho phép tối đa `4` điểm/ngày ở chế độ Live với `adaptive_trim=True` (bước giảm ngân sách từ `3/4 → 2` thay vì tụt thẳng về `1`), nâng thời lượng tham quan hợp lý `75–90` phút (trong khoảng khóa `30–120`), và tự đổi nhãn nếu khoảng nghỉ rơi trước `10:45` sáng.

### `FB-007` — Câu chữ hướng dẫn Xe máy viết nhầm `"lịch vé trực tuyến của hãng"` và lỗi thừa dấu `))`
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý:** Tách riêng văn phong xe máy tự lái trong `vn_transport_hubs.py` và sửa lỗi ghép ngoặc kép ở ghi chú bến xe Cần Thơ.

### `FB-008` — Xếp quán ăn/cà phê làm điểm tham quan rồi chèn ngay `"Nghỉ trưa & ăn uống"` cách `0.0 km`
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý:** Khi điểm đến có đủ `>= 4` thắng cảnh/di tích/công viên/bãi biển, loại bỏ điểm `("food",)` thuần túy khỏi danh sách tham quan chính (`Nghỉ trưa & ăn uống` giữ riêng làm điểm dừng ăn trưa).

### `FB-009` — Badge Hero ở chế độ Live còn kèm từ tiếng Anh `(Live)`, `(Feasible)`, `(Complete)`, `(Partial)`
- **Mức độ:** `P2 — Minor`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý:** Ở chế độ `data_mode === 'live'`, hiển thị 100% tiếng Việt tự nhiên (*Dữ liệu trực tiếp*, *Lịch trình khả thi*, *Đầy đủ thông tin*...); giữ nguyên nhãn tiếng Anh ngoặc đơn chỉ trong `fixture` để không vỡ kiểm thử E2E.

---

## Phản ánh từ Vòng 2 (`vietroute-traveler-persona` — 04/12/2026) · `VERDICT: NEEDS_IMPROVEMENT`

> Kiểm tra lại 4 chuyến live (`round_2b_readable.md`) + 3 chuyến trên trình duyệt `http://127.0.0.1:3000`. Người dùng ghi nhận tiến bộ rõ ở điểm nhấn danh thắng, bến xe/sân bay, giờ nghỉ trưa và giao diện tiếng Việt, đồng thời chỉ ra **3 lỗi Major** và **4 điểm Minor** còn sót cần giải quyết triệt để.

### `FB-010` — Khung giờ máy bay/xe khách mâu thuẫn giữa tóm tắt và timeline; chiều về chưa cộng thời gian ra sân bay/bến xe sớm
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý:** Thống nhất một công thức mốc check-in/ra bến ↔ giờ chạy/bay ↔ giờ tới nơi/lấy hành lý cho cả `[E-TRANSPORT-HUB]`, `[E-TIMING-GUIDE]` và giao diện `PlanResultView.tsx`, tách rõ giờ có mặt làm thủ tục và giờ khởi hành chuyến đi cả chiều đi lẫn chiều về.

### `FB-011` — Cần Thơ: Chợ nổi Cái Răng (`08:23`) trễ hơn giờ họp chợ chính và Bến xe Cần Thơ cách trung tâm chỉ `0.7 km` sai thực tế
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý:** Gắn tọa độ thật cho các bến xe/nhà ga/sân bay trọng điểm (`Bến xe Trung tâm TP. Cần Thơ` tại Q. Cái Răng, cách Bến Ninh Kiều ~5–6 km); thêm hướng dẫn rõ giờ họp sung nhất Chợ nổi Cái Răng (`05:30–07:30`) cùng mẹo chỉnh giờ bắt đầu ngày.

### `FB-012` — Còn lọt điểm tham quan nhỏ (`Tượng Bồ Câu`, `Công viên Thúy Sơn`, `Tượng Đinh Tiên Hoàng`), cào bằng `105 phút` và xếp biển/Cầu Rồng vào buổi trưa/sáng
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý:** Lọc các tượng đài/công viên nhỏ khi địa phương đã có danh thắng lớn; phân bổ thời lượng thực tế theo quy mô điểm (`45–60 phút` cho cầu/chợ/chùa nhỏ, `75–90 phút` cho bảo tàng/phố cổ/núi, `105–120 phút` cho quần thể lớn như Tràng An, Tam Cốc, Ngũ Hành Sơn); ưu tiên xếp bãi biển & cầu vào buổi chiều.

### `FB-013` — Chữ lặp cuối ngày Hội An, chênh `1 km` giữa tóm tắt và chặng, badge chung `"xe/tàu/bay"`, và thiếu mẹo gửi xe máy phố cổ / dạo tối Ninh Bình
- **Mức độ:** `P2 — Minor`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 3–4 — 04/12/2026)
- **Hướng xử lý:** Sửa câu cuối `[E-TIMING-GUIDE]` chuyến một chiều thành `"kết thúc hành trình tại trung tâm ..."`, đồng bộ cách làm tròn km (`distance_meters // 1000`), hiển thị đúng tên phương tiện trên badge Hero (`Cần xác nhận giờ xe khách` / `giờ bay` / `giờ tàu`), và bổ sung mẹo thực tế (gửi xe máy rìa phố cổ Hội An, dạo tối Phố cổ Hoa Lư Ninh Bình).

---

## Phản ánh từ Vòng 3 (`vietroute-traveler-persona` — 04/12/2026) · `VERDICT: NEEDS_IMPROVEMENT`

> Kiểm tra 4 chuyến live (`round_3_readable.md`) + 3 chuyến trên trình duyệt `http://127.0.0.1:3000`. Hệ thống đã giải quyết xong toàn bộ `FB-010`–`FB-013` (đồng bộ giờ bến/sân bay 2 chiều, tọa độ Bến xe Cần Thơ `7.7 km`, mẹo gửi xe/chợ nổi), nhưng lộ ra **1 lỗi Blocker**, **2 lỗi Major** và **2 lỗi Minor** cần xử lý dứt điểm ở Round 4.

### `FB-014` — Chuyến phổ thông Hà Nội → Ninh Bình bị lỗi `504 PROVIDER_TIMEOUT` 2 lần liên tiếp trên trình duyệt web
- **Mức độ:** `P0 — Blocker`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** Kiểm tra kết nối TCP thực tế tới `api.heigit.org` (`129.206.5.53:443`) cho thấy mạng có hiện tượng rớt gói SYN ngắt quãng khiến `httpx` chờ Windows connect timeout ~21 giây rồi ném `ConnectTimeout`; `ProviderHttp.request()` bắt chung `httpx.TimeoutException` không retry và `httpx.Client` chưa cấu hình `HTTPTransport(retries=2)`.
- **Hướng xử lý & bằng chứng:** Tách `httpx.Timeout(total_timeout, connect=min(5.0, total_timeout))` và retry 1 lần riêng cho `httpx.ConnectTimeout` trong `app/adapters/http.py` (giữ nguyên hành vi không retry `ReadTimeout` để bảo toàn contract), đồng thời bật `httpx.HTTPTransport(retries=2)` trong `app/main.py`. Đã kiểm chứng log uvicorn thực tế tự phục hồi từ `openrouteservice transport error (attempt 1)` về `200 OK`, và toàn bộ 4/4 chuyến API + 3/3 chuyến trên trình duyệt trả về `HTTP 200` ngay lần bấm đầu.

### `FB-015` — Cần Thơ trên trình duyệt vẫn chọn điểm khuôn viên ĐH Cần Thơ (`"Khuôn viên Nông Nghiệp"`, `"Vườn Bàng"`) và Chợ nổi Cái Răng mặc định đi lúc `08:23`
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** Danh sách trộn 1:1 giữa danh thắng vùng và POI thô của ORS khiến POI trường đại học lọt lên top đầu khi tổ hợp sở thích thay đổi; đồng thời người dùng phổ thông không tự mở *Tùy chọn nâng cao* để chỉnh giờ `05:30`.
- **Hướng xử lý & bằng chứng:** Bổ sung bộ lọc từ khóa trường học/cơ quan (`khuon vien`, `dai hoc`, `hoc vien`, `vuon bang`, `benh vien`, `uy ban`...) và ưu tiên tuyệt đối danh thắng `S-VN-GUIDE-POI` có dấu tiếng Việt trong `app/adapters/ors.py` + thẻ sở thích chuẩn trong `vn_regional_pois.py`; thêm hộp nhắc và nút 1 chạm **`"Đổi xuất phát sớm 05:30 & tính lại"`** ngay trên thẻ `Bến tàu đi Chợ nổi Cái Răng` trong `PlanResultView.tsx` (đã kiểm chứng trên trình duyệt tính lại về `05:53 → 07:08`).

### `FB-016` — Đà Nẵng Ngày 2 & Ngày 3: xếp `Bãi biển Mỹ Khê` vào giữa trưa nắng (`12:43–14:13`), kết thúc sớm (`14:35`), và Ngày 3 nghỉ giữa buổi sáng (`10:22`)
- **Mức độ:** `P1 — Major`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Nguyên nhân gốc:** `_live_day_pois()` chia vòng tròn làm bãi biển dễ rơi vào giữa trưa hoặc sáng ngày về, và `_simulate_day` chèn ngay khoảng nghỉ 60 phút sau 2 điểm sáng dẫn tới đi biển lúc 12:43 và kết thúc ngày lúc 14:35.
- **Hướng xử lý & bằng chứng:** Giữ bãi biển ở các ngày trọn vẹn giữa chuyến (`1..days-2`), bổ sung `_adjust_live_afternoon_beach_break()` trong `timeline_v2.py` kéo giãn khoảng nghỉ tránh nắng buổi trưa để đẩy `Bãi biển Mỹ Khê` sang khung chiều mát `15:15 → 16:45` (kết thúc Ngày 2 lúc `17:07` trong giới hạn `18:00`), và điều chỉnh thời lượng/nhãn bữa ăn trưa sớm trước khi ra điểm đón chiều về Ngày 3 (`10:51 → 11:51`).

### `FB-017` — Ninh Bình còn lọt tên không dấu `"Chua Dau Long"` & tuyến đi bộ Hội An có vòng kéo xa
- **Mức độ:** `P2 — Minor`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý & bằng chứng:** Khi địa phương đã có `>= 4` danh thắng vùng chuẩn, lọc bỏ POI OSM không có dấu tiếng Việt ở phần bổ sung (`has_vietnamese_diacritics`) để Ninh Bình chọn chuẩn `Tràng An`, `Tam Cốc – Bích Động`, `Hang Múa – Đỉnh Ngọa Long`, `Cố đô Hoa Lư`; đồng thời bổ sung `Chùa Cầu (Cầu Nhật Bản)` vào tuyến Phố cổ Hội An giúp cả 3 chặng đi bộ Hội An chỉ `0.4–1.4 km` (`4–17 phút`).

### `FB-018` — Badge xe khách còn ghi chung `"chạy/bay"` và gõ đúng `"Đà Nẵng"` / `"Hội An"` vẫn hiện popup 422 hỏi lại
- **Mức độ:** `P2 — Minor`
- **Phân loại:** `FIX_NOW`
- **Trạng thái:** `Resolved` (Round 4 — 04/12/2026)
- **Hướng xử lý & bằng chứng:** Tách động từ theo phương tiện (`boardingVerbVi`: `xe chạy`, `tàu chạy`, `cất cánh`, `khởi hành`) trong `PlanResultView.tsx`; bổ sung bảng ánh xạ tỉnh chính `_PRIMARY_VN_TOURIST_PROVINCE` cho 15 đô thị du lịch lớn VN trong `OrsCatalog.resolve()` (chỉ kích hoạt ở chế độ live highlights) để tự phân giải `"Đà Nẵng"` / `"Hội An"` mà vẫn giữ 422 làm rõ cho địa danh trùng tên như `"Tân Phú"`.

---

## Tổng kết Vòng 4 (`vietroute-traveler-persona` — 04/12/2026) · `VERDICT: SATISFIED`

- **Kết quả đánh giá độc lập (`Round 4 Traveler Reviewer`):** **`VERDICT: SATISFIED`** (`0` Blocker, `0` Major).
- **Phạm vi đã kiểm chứng trực tiếp:**
  - Bộ 4 chuyến API live (`round_4_readable.md`, toàn bộ `HTTP 200`, 0 timeout): `Hà Nội → Ninh Bình` (Ô tô), `TP.HCM → Cần Thơ` (Xe khách + Ô tô), `Hà Nội → Đà Nẵng` (Máy bay + Ô tô), `Đà Nẵng → Hội An` (Xe máy + Đi bộ).
  - Kiểm tra trình duyệt thực tế tại `http://127.0.0.1:3000`: HN → NB chạy ngay lần bấm đầu; ĐN → HA gõ trực tiếp không popup 422; HCM → CT hiển thị `(xe chạy ~08:25)`, sạch điểm khuôn viên trường học, và bấm `"Đổi xuất phát sớm 05:30 & tính lại"` cập nhật Ngày 2 `Bến tàu đi Chợ nổi Cái Răng` về `05:53 → 07:08` (`final_step_16.png`).
  - Chất lượng tự động: Ruff sạch, `182 pytest` pass (`0` fail), Vite build pass, Benchmark Audit (`36/36` hard gate pass, `0` lỗi toán/timeline/mơ hồ).
- **Góp ý Minor giữ làm Backlog hoàn thiện sau (không chặn nghiệm thu lịch trình):**
  1. `Ngày 1 Đà Nẵng (máy bay)` xuống sân bay ~11:12 nên cân nhắc ăn trưa trước khi leo Ngũ Hành Sơn nếu đi mùa hè nắng gắt.
  2. Câu `"trước khi ra điểm đón chiều về"` ở bữa trưa ngày cuối có thể tinh chỉnh riêng cho tự lái ô tô / ra sân bay (`"trước khi khởi hành chiều về"` / `"trước khi ra sân bay"`).
  3. **`FB-002` (Backlog UI riêng):** Bảng kê chi phí toàn nhóm bên phải vẫn giữ nguyên trạng thái `DEFERRED_UI_BACKLOG` theo yêu cầu tách phạm vi của người dùng.

### `FB-022` — Lịch live còn ít điểm tham quan và lặp nhóm trải nghiệm

- **Nguồn:** Phản hồi người dùng ngày 10/12/2026.
- **Mức độ và phạm vi:** `P2`, `FIX_NOW` ở backend live cục bộ.
- **Điều chỉnh:** Dùng Gemini 3.5 Flash-Lite với khóa SE214 thuộc project đã tắt billing. Prompt lần lập đầu tiên ở chế độ live ưu tiên điểm gần nhau và khác loại. Mục tiêu mềm là ba điểm cho ngày trọn vẹn và hai điểm cho ngày đi hoặc về khi đủ thời gian và ngân sách.
- **Kiểm chứng:** Cùng chuyến Hà Nội ↔ Ninh Bình, 3 ngày, 2 người, ô tô, ngân sách 7 triệu. Gemini 2.5 Flash trả 404 và bộ dự phòng xếp 2–3–2. Flash-Lite với prompt ban đầu xếp 2–2–2. Sau điều chỉnh, API live ở cổng 8000 trả 2–3–2, với dự toán 2,73–5,28 triệu đồng. Lượt so sánh cho thấy ngày giữa tăng từ hai lên ba nhóm điểm. Dữ liệu kiểm chứng lưu tại `backend/out/local_itinerary_variety/`.

---

## Tổng hợp Hotfix trước bảo vệ (`SCRUM-66` — 21/12/2026)

> Xử lý toàn bộ các lỗi được tổng hợp từ `bug_audit_report.md` (đối chiếu trực tiếp trên `main @ 6053f8b` / `develop @ aad2e51`) mà vẫn giữ nguyên hợp đồng `/api/v2`, bộ `fixture`, `manifest.json` và 12 ca benchmark khóa.

### `FB-023` — Bản đồ hiển thị đi ~1 tiếng & lệch số liệu cột trái khi chặng liên tỉnh vượt `24:00`
- **Mức độ / Phân loại:** `P0` · `FIX_NOW` (`SCRUM-66`)
- **Trạng thái:** `Fixed` (chờ merge & smoke live)
- **Hướng xử lý:** Truyền phút tuyệt đối `arrivalMin`/`departureMin` từ `computeProjectedDayTimeline` sang `buildDayMapTimeline`; định dạng `HH:MM (+N ngày)` ở cột trái và thanh trượt bản đồ (giữ `map2d-clock-time` dạng `HH:MM` và gắn `(+N ngày)` ở phần buổi); cập nhật `periodOfDayVi` theo `% 1440`, `clockToMinutes` parse `(+N ngày)` và `freeTimeLabel`.

### `FB-024` — Các ô nhập số bị kẹt `0` hoặc giá trị mặc định (không xóa trắng được)
- **Mức độ / Phân loại:** `P0` · `FIX_NOW` (`SCRUM-66`)
- **Trạng thái:** `Fixed` (chờ merge & smoke live)
- **Hướng xử lý:** Thêm tiện ích `frontend/src/utils/numberInput.ts` và chuyển state toàn bộ ô số trong `TripInputForm.tsx` (10 ô) & `ReplanControlBar.tsx` (3 ô) sang `string`, tự loại bỏ số `0` dư ở đầu và chỉ parse số nguyên khi gửi/validate.

### `FB-025` — Tuyến đường bộ Hà Nội ↔ TP.HCM từ ORS cắt ngang qua Lào và Campuchia
- **Mức độ / Phân loại:** `P0` · `FIX_NOW` (`SCRUM-66`)
- **Trạng thái:** `Fixed` (chờ merge & smoke live)
- **Hướng xử lý:** Trong `backend/app/adapters/ors.py`, giữ nguyên lượt gọi đầu tiên (không tốn thêm quota với tuyến nội địa bình thường). Nếu `driving-car` đi vào vùng nội địa Lào/Campuchia hoặc vượt vĩ độ biên giới phía Bắc và còn `RequestBudget`, thử lại tối đa 1 lần (`<= 95 km` dùng `avoid_borders: "all"`, `> 95 km` chèn waypoint hành lang QL1A đúng chiều đi/về), fallback an toàn nếu lượt thử lại lỗi.

### `FB-026` — Lệch 4 luật validation giữa Frontend và Backend gây lỗi `422`
- **Mức độ / Phân loại:** `P1` · `FIX_NOW` (`SCRUM-66`)
- **Trạng thái:** `Fixed` (chờ merge & smoke live)
- **Hướng xử lý:** Đồng bộ `frontend/src/validation/planRequest.ts` với `contracts_v2.py`: bắt buộc `assumption` (`2–200` ký tự), kiểm `Number.isInteger` cho đơn giá ăn/ở, sửa regex `PII_REGEX` (bỏ lỗi `|` trong class, chặn `\d{7,}`, SĐT có dấu cách/chấm/gạch và địa chỉ số nhà), kiểm ngày lịch thực cho `start_date` và trần `9999-12-31`.

### `FB-027` — Chọn lịch mẫu không reset ghi chú sở thích & nhịp độ cũ
- **Mức độ / Phân loại:** `P1` · `FIX_NOW` (`SCRUM-66`)
- **Trạng thái:** `Fixed` (chờ merge & smoke live)
- **Hướng xử lý:** Trong `handleApplyPreset` (`TripInputForm.tsx`), reset `pace`, `preferenceNote` và `localOnly` theo lịch mẫu.

### `FB-028` — `origin_anchor` giữ tọa độ trung tâm thay vì tọa độ hub thực tế
- **Mức độ / Phân loại:** `P2` · `FIX_NOW` (`SCRUM-66`)
- **Trạng thái:** `Fixed` (chờ merge & smoke live)
- **Hướng xử lý:** Mở rộng điều kiện gắn `hub.hub_coordinates` trong `timeline_v2.py` cho cả `origin_anchor` và `destination_anchor` ở chế độ live (chỉ áp dụng cho `coach`/`train`/`flight` có tọa độ kiểm chứng).
