# Domain chuyến đi v1 — Timeline, ngân sách và ràng buộc

> Thiết kế đã được thống nhất ngày 07/10/2026. Đây là semantics đích cho [scope v1](../scope/mvp-v1.md) và [API `/api/v2`](../architecture/api-contract-v1.md), **chưa phải tính năng đã triển khai**. Scope/contract v0 và backend `/api/v1` giữ nguyên vai trò nền spike; không suy tài liệu v1 thành kết quả nghiệm thu.

## 1. Đơn vị chuyến đi

- `days` là 1–5 **ngày lịch liên tiếp**, gồm cả di chuyển đi/về; không phải 1–5 ngày tham quan cộng thêm thời gian di chuyển.
- `trip_type=round_trip` mặc định: Ngày 1 bắt đầu ở origin, ngày cuối kết thúc tại origin. `one_way`: ngày cuối kết thúc trong khu vực destination.
- Khi origin và destination cùng địa danh chuẩn, không có chặng liên vùng riêng; các chặng quanh điểm đến dùng mode local. Không phân loại chỉ bằng so sánh chuỗi người dùng.
- Origin khác địa danh destination thì các chặng kết nối hai nơi dùng mode intercity, kể cả cùng tỉnh. Phân loại `same_province/cross_province` để giải thích, không quyết định mode thay người dùng.
- `start_date` tùy chọn. Có ngày: dùng lịch ngày thực tại `Asia/Ho_Chi_Minh`; không có ngày: dùng Ngày 1..N với giờ địa phương tương đối.
- `date=null` do người dùng lập lịch tương đối không tự làm lịch bất khả thi. Nếu thiếu ngày để kiểm **một ràng buộc phụ thuộc ngày**, ràng buộc đó chưa xác minh.
- Mỗi ngày chỉ di chuyển/tham quan trong `day_start..day_end`; `day_start < day_end`. Chưa hỗ trợ di chuyển qua đêm hoặc chặng cắt qua hai ngày.
- Chặng dài hơn toàn bộ khung ngày là vi phạm đã biết; không tự chia thành nhiều ngày, tự đổi điểm đến hoặc chỉ gắn cảnh báo rồi gọi lịch khả thi.
- Đây là mô hình dự kiến, không phải booking, xác nhận tồn chỗ, lịch vận tải hay bảo đảm điều kiện ngoài đời.

### Hai phương tiện

`transport.intercity` và `transport.local` độc lập. Mode intercity: `suggest/car/motorbike/coach/train/flight/walk/other`; mode local: `suggest/car/motorbike/walk/other`.

`suggest` cho phép chọn trong capability hợp lệ và giải thích; kết quả phải là mode cụ thể, không để `selected_mode=suggest`. Lựa chọn cụ thể là hard constraint. `other` cần label công cộng 2–40 ký tự, không mang thông tin liên hệ/PII.

Nếu người dùng chọn coach/train/flight hoặc mode provider chưa có thời gian phù hợp, có thể trả đề xuất `unverified`. Không lấy route ô tô làm thời gian xe khách, lịch tàu hoặc chuyến bay. Quãng đường đường bộ tham khảo được hiển thị tách khỏi thời gian chặng bắt buộc.

Với car/walk và mode được provider xác minh hỗ trợ, thời gian vẫn là **ước tính tuyến** có nguồn và buffer, không gọi là lịch vận tải đã kiểm chứng. [Chính sách provider](../data/provider-policy-v1.md) quản lý capability và freshness.

## 2. Điểm neo, stops và legs

| Khái niệm | Semantics |
| --- | --- |
| `origin_anchor` | Địa danh công cộng đã resolve của origin; không gửi địa chỉ nhà tới model. |
| `destination_anchor` | Địa danh/khu vực destination đã resolve; điểm kết thúc chuyến một chiều. |
| `stay_area_anchor` | Khu vực lưu trú có nguồn geocoding, dùng làm điểm neo ước tính; không phải khách sạn có thật/tồn chỗ. |
| `poi` | Điểm tham quan từ provider, giữ POI ID và nguồn của thuộc tính. |
| `break` | Khoảng nghỉ/ăn uống do planner dành thời gian; không tự tạo nhà hàng. |

`stop_id` duy nhất trong toàn response, kể cả khi quay lại cùng điểm neo. POI dùng `poi_id`; điểm neo dùng `place_id`; `break` có cả hai null. Lặp điểm neo là hợp lệ; lặp cùng POI du lịch cần lý do nghiệp vụ và validator cho phép rõ.

Break tại cùng vị trí một stop đã có dùng `location_ref_stop_id` trỏ non-break stop ngay trước nó trong cùng ngày; null với stops còn lại. Validator giải vị trí theo tham chiếu này, không suy từ tên/note. Không cho tham chiếu vòng hoặc một break khác; nếu nghỉ nơi khác thì phải có địa điểm công cộng đã resolve và chặng thật, không tự tạo venue.

Ngày đầu có origin anchor. Ngày giữa bắt đầu ở khu vực lưu trú kết thúc ngày trước; mỗi đêm dùng cùng `place_id` để chứng minh liên tục nhưng `stop_id` khác. Ngày cuối kết thúc theo `trip_type`. Nếu nhóm thay khu vực nghỉ, phải có chặng nối và chi phí phù hợp.

Trước mỗi đêm có `stay_area_anchor` cuối ngày và đầu ngày tiếp theo. Khoảng qua đêm ở nơi nghỉ không tính là di chuyển qua đêm; thời gian hoạt động vẫn nằm trong từng khung ngày.

Khu vực lưu trú cần source và `assumption_id` nói rõ tọa độ đại diện khu vực, chưa chọn chỗ nghỉ thực. Không hứa chính xác thời gian hotel-to-POI; buffer/cận thời gian phải bao quát ước tính này. Nếu không có căn cứ đủ để đặt cận, đánh dấu `unverified`.

### Khoảng thời gian tham quan đã khóa

Mỗi `PoiCandidate` có `visit_minutes_range={lower,upper}` với hai cận integer 1–480 và lower ≤ upper. Provider/POI preparation lấy căn cứ nguồn hoặc timing assumption rõ trước khi Planner chạy, rồi khóa registry theo `poi_id` trong request context. Đầu ra POI Agent phải giữ range và tham chiếu nguồn/giả định này; model không được tự đặt lại cận.

Nếu nguồn không có thời lượng tham quan phù hợp, preparation dùng **policy mặc định 30–120 phút/POI**, evidence là estimate và thêm timing assumption nói rõ đây là giả định lập lịch v1, không phải thời lượng thực ngoài đời. Giá trị mặc định không giả thành thuộc tính provider; thay policy cần phiên bản/quyết định review, không do vòng repair.

Stop kind=poi bắt buộc có `visit_minutes_range` bằng đúng range registry; `visit_minutes` được chọn trong range. Non-POI có range=null; điểm neo 0 phút và break có duration riêng. Planner có thể chọn thời lượng khác **trong khoảng đã khóa**, nhưng không giảm minimum để nhét thêm POI/đạt cửa sổ hoặc vẫn tính POI đã tham quan ở 0 phút.

Fixture benchmark với dwell n có range `{n,n}` (1–480), nguồn/giả định synthetic có nhãn; ví dụ API hiện dùng 90 phút nên range `{90,90}`. Validator đối chiếu registry trước khi kiểm clock/soft score: range bị sửa sinh `POI_VISIT_RANGE_CHANGED`, visit ngoài range sinh `POI_VISIT_DURATION_OUT_OF_RANGE`; **reject candidate**, không chuyển thành unverified hoặc tính POI/interest là đạt. Repair chỉ đổi thời lượng trong range gốc, đổi/bỏ POI được phép hoặc đổi thứ tự; minimum bất biến qua mọi lượt.

### Quy tắc timeline

1. `arrival_time`/`departure_time` dùng `HH:mm`, cùng ngày, hoặc null khi chưa đủ dữ liệu để xác định. `visit_minutes` là số nguyên không âm; POI phải đạt range đã khóa với minimum≥1, điểm neo có thể 0.
2. Departure của stop bằng arrival cộng visit; khoảng chờ/ăn/nghỉ được biểu diễn bằng stop `break`, không giấu trong giờ rỗng không giải thích.
3. Mỗi cặp stops liên tiếp có đúng một leg, nối `from_stop_id → to_stop_id`. Không có leg mồ côi; thứ tự legs phải đúng thứ tự stops.
4. Leg có `duration_minutes_range={lower,upper}` hoặc null; cận không âm, lower ≤ upper. `buffer_minutes` không âm và nằm ngoài duration để tránh cộng hai lần.
5. Đặt timeline bảo thủ: `leg.arrival = leg.departure + duration.upper + buffer`. Leg departure bằng stop trước departure; leg arrival bằng stop tiếp arrival.
6. Khung ngày chứa tất cả stops/legs. Tổng `duration.upper + buffer` của legs không vượt `max_daily_travel_minutes`, kể cả chặng đi/về liên vùng.
7. `min_break_minutes_per_day` mặc định 60; tổng visit của các stop break trong mỗi ngày có hoạt động đạt mức này. Người dùng có thể chọn 0–180 khi nhập.
8. Một chặng bắt buộc thiếu duration phù hợp mode khiến clock của chặng và các stop phụ thuộc nó null. Không tự điền 0; cả phương án ít nhất `unverified`.
9. Các stop trước chặng chưa rõ vẫn có clock nếu đủ dữ liệu. Khoảng thời gian dự kiến mang tính giả định được công khai, không thay clock null bằng giờ “chắc chắn”.
10. `route_support=unavailable` không thể trở thành supported chỉ nhờ lời giải thích LLM. Duration tham khảo có thể để trong note, không đi vào phép kiểm khả thi.
11. Leg 0 phút chỉ hợp lệ khi cùng `place_id`/địa điểm đã xác định (kể cả break có location_ref_stop_id hợp lệ) và không có di chuyển thực; cần lý do `same_location`, không dùng tọa độ gần nhau để suy ra 0. Buffer của leg không di chuyển bằng 0; các leg khác dùng transfer_buffer_minutes đã nhập.
12. Opening hours có nguồn: chuẩn hóa thành cửa sổ khi hiểu được; không hiểu/không có thì công khai giả định tiếp cận. Có chứng cứ POI đóng ở giờ dự kiến là vi phạm, không phải unknown.

Ràng buộc theo ngày/giờ thực chưa thể xác minh vì `start_date=null` tạo unknown riêng. POI ngoài trời không có ràng buộc theo ngày có thể vẫn được lập lịch tương đối khả thi theo giả định đã nêu.

## 3. Hard, soft và hai trạng thái

| Mức | Các điều kiện | Khi không đạt |
| --- | --- | --- |
| Hard | Việt Nam, số ngày/người, loại chuyến, mode cụ thể, điểm đầu/cuối, khung giờ, travel cap, POI dwell range đã khóa, break minimum, không qua đêm, nguồn/ID hợp lệ, ngân sách theo cận trên. | Không tự nới; sửa phương án trong lựa chọn được phép hoặc trả infeasible/unverified. |
| Soft | Độ phù hợp sở thích, đa dạng POI, giảm đi lại, tăng số phút tham quan, ít giả định/chuyển chỗ nghỉ. | Dùng để xếp hạng phương án hợp lệ, không lấn hard constraints. |

Tối ưu v1 là heuristic hữu hạn. Thứ tự chọn: ít vi phạm hard nhất → ít unknown bắt buộc nhất → đáp ứng sở thích tốt hơn → ít thời gian di chuyển hơn → cận chi phí thấp hơn. Không gọi đây là tối ưu toàn cục.

`feasibility`:

- `infeasible`: có vi phạm hard đã biết, kể cả không đạt ngân sách theo policy cận trên. Không khẳng định mọi phương án trên đời đều bất khả thi.
- `unverified`: không có vi phạm đã biết nhưng còn unknown bắt buộc, như thời gian đúng mode, clock nối chuyến hoặc khoản chi phí bắt buộc.
- `feasible`: validator không có vi phạm/unknown bắt buộc; lịch khả thi **theo dữ liệu, khoảng và giả định được công khai**.

`status` độc lập:

- `complete`: có itinerary và dữ liệu bắt buộc đủ cho kiểm timeline/ngân sách/provenance; không thiếu mục manifest. Không đòi có RAG hoặc lời giải thích Gemini.
- `partial`: có đề xuất/POI có nguồn nhưng còn dữ liệu bắt buộc thiếu hoặc một phần không xếp được.
- `no_data`: không có POI đủ chứng cứ để lập itinerary; `days=[]`. Không biến geocode mơ hồ hay lỗi mạng thành no_data.

Do đó `complete + infeasible` hợp lệ: biết đủ dữ liệu để xác định phương án vi phạm. `partial + unverified` hợp lệ. Các lỗi tham chiếu/nguồn nội bộ là candidate bị loại, không phải kết quả được phép hiển thị dưới nhãn partial.

## 4. Manifest chi phí bắt buộc

Ngân sách là tổng VND cho cả nhóm. Mỗi chi phí có `cost_id`, category, `basis_refs` nối stop/leg, quantity, unit, khoảng đơn giá/thành tiền, evidence và giả định/nguồn. Manifest được sinh **từ chuyến đi**, không từ các giá tình cờ tra được.

| Hạng mục | Số lượng/đơn vị bắt buộc | Quy tắc |
| --- | --- | --- |
| Liên vùng đi | Một group_leg hoặc travelers person_leg; vehicle_km khi dùng chi phí xe theo quãng đường. | Cùng địa danh chuẩn: quantity=0, not_applicable. Tách chi phí thuê xe/nhiên liệu/cầu đường khi cần. |
| Liên vùng về | Như đi, gắn chặng trở về. | Một chiều hoặc cùng địa danh chuẩn: quantity=0. |
| Local | Theo từng leg có phát sinh phí: group_leg/person_leg/vehicle_km. | Walk: chi phí trực tiếp 0, not_applicable; không suy mode khác cũng miễn phí. |
| Lưu trú | `ceil(travelers/room_people) × (days−1)` room_night. | Mặc định mọi đêm giữa ngày ở khu vực lưu trú; days=1 không cần đêm. |
| Ăn uống | `travelers × days × meals_per_person_per_day` person_meal. | Mặc định 3 bữa/người/ngày; nhập 1–3. Tính cả ngày đi/về, kể cả lịch hoạt động ngắn. |
| Tham quan | Theo từng POI: travelers person_visit hoặc group_trip theo bảng giá hợp lệ. | POI miễn phí cần nguồn/giả định “không tính phí”, không suy giá thiếu thành 0. |
| Other | Khoản bắt buộc được suy ra từ lựa chọn, như parking/toll/thuê xe. | Nếu không phát sinh, giữ một item quantity=0 với lý do; không bỏ khoản đã biết cần thiết. |

`room_people` là giả định số người/phòng, số nguyên 1–4, mặc định 2; không tự tăng để hạ giá. Không mô hình hóa trẻ em/khuyến mại ở v1: giá và số người theo giả định nhóm đã khai báo.

Đơn vị được phép: `group_leg`, `person_leg`, `vehicle_km`, `room_night`, `person_meal`, `person_visit`, `group_trip`. Quantity ≥ 0 với tối đa 3 chữ số thập phân; null khi chưa biết. Tính bằng decimal và làm tròn **lên** thành tiền VND nguyên cho từng cận; không dùng số học LLM.

Một manifest có thể nhiều item cùng category, nhưng mỗi nghĩa vụ chi phí chỉ bao phủ một lần. `basis_refs`/quy tắc catalog phải ngăn cộng vé theo nhóm lần nữa theo người hoặc fuel hai lần khi giá thuê đã bao gồm fuel.

### Missing, zero và evidence

| `evidence_level` | Điều kiện |
| --- | --- |
| `verified` | Quote đúng dịch vụ/ngày/đơn vị/nhóm, source hợp lệ và freshness đạt; lower=upper. Không biến giá snapshot benchmark thành giá live verified. |
| `estimate` | Quantity và khoảng giá có căn cứ catalog/công thức/user assumption; có assumption_id, không nhận số model đoán. Cận có thể bằng nhau nhưng vẫn là estimate. |
| `unavailable` | Quantity hoặc giá chưa đủ căn cứ; amount_range=null, không gọi là 0. |
| `not_applicable` | Quantity=0, amount_range={0,0}, unit price null, có lý do không phát sinh. Đây là item đã được quyết định, không phải giá thiếu. |

Khoản thực sự miễn phí nhưng quantity>0 vẫn là verified/estimate với đơn giá {0,0} và chứng cứ/giả định. Khác với not_applicable.

`known_subtotal_range_vnd` cộng những item có amount, gồm giá estimate; tên subtotal không có nghĩa tất cả giá đã được verified. `manifest_complete` chỉ true khi mọi nghĩa vụ có item và không còn unavailable/quantity null. `missing_cost_ids` liệt kê item chưa định giá/định lượng.

`total_range_vnd` chỉ có khi manifest_complete; nếu không thì null. Các khoản không áp dụng vẫn có mặt để người kiểm thấy đã xét. `within_budget` theo policy bảo thủ:

1. Tổng lower của các khoản đã biết > budget: false dù còn missing.
2. Manifest chưa đủ và lower chưa vượt: null; subtotal upper vượt chưa chứng minh các khoản thật chắc chắn vượt.
3. Manifest đủ: true chỉ khi `total.upper ≤ budget`; ngược lại false, sinh `BUDGET_UPPER_EXCEEDED`.
4. Trường hợp lower ≤ budget < upper là **không đạt theo policy bảo thủ**, không phải khẳng định giá thực chắc chắn vượt. UI nêu khoảng và lý do; không đổi nhãn estimate thành verified.

Hai trường nhập giá tùy chọn: `price_assumptions.food_per_person_meal_vnd` và `stay_per_room_night_vnd`, mỗi trường có range và assumption text. Chỉ dùng như estimate; không ghi PII và không override bằng 0 một hạng mục khác chưa biết.

## 5. Hai scenario tính tay

**S-01 — Một chiều, 5 ngày, 4 người; fixture minh họa, không phải giá thị trường.** `room_people=2`, meals=3/người/ngày. Mọi khoảng dưới đây có hai cận bằng nhau, nhưng evidence vẫn estimate từ fixture.

| Hạng mục | Công thức | VND |
| --- | --- | ---: |
| Đi liên vùng | 1 group_leg × 500.000 | 500.000 |
| Về liên vùng | 0 vì one_way | 0 |
| Local | 10 group_leg × 30.000 | 300.000 |
| Lưu trú | ceil(4/2) × 4 đêm × 800.000 | 6.400.000 |
| Ăn uống | 4 × 5 × 3 × 100.000 | 6.000.000 |
| Tham quan | 4 người × 2 POI × 100.000 | 800.000 |
| Other | 0, fixture xác định không có khoản thêm | 0 |
| **Tổng nhóm** | Manifest đủ | **14.000.000** |

Budget 14 triệu: within_budget=true; budget 13 triệu: false. Thiếu quote lưu trú: total=null, missing chứa stay; subtotal=7,6 triệu. Budget 8 triệu lúc này là null; budget 7 triệu là false vì subtotal lower đã vượt.

**S-02 — Khứ hồi 1 ngày không đủ thời gian.** Khung 08:00–18:00=600 phút; hai leg liên vùng có cận trên 240 phút/leg, buffer 15/leg; tham quan 120 phút, break 60 phút. Tổng=690 phút, hơn khung 90 phút; travel=510 phút.

Nếu travel cap=540 thì vẫn vi phạm day window; travel cap=480 còn vi phạm travel cap. Validator sinh lỗi cụ thể; không đổi thành 2 ngày hay bỏ chặng về. Có thể sửa chọn POI gần hơn nếu vẫn đạt destination/mode; nếu không thì giữ infeasible và hướng dẫn người dùng tự đổi điều kiện ở lượt mới.

Nếu thời gian của một leg không biết, không thực hiện phép tính 690 với giá trị bịa: đánh dấu missing_duration, clock phụ thuộc null và unverified, trừ khi phần đã biết tự nó vi phạm hard.

## 6. Validator và vòng sửa

`CandidatePlan` là phương án nội bộ, chưa phải response đáng tin. `PlanValidator` độc lập kiểm:

- Địa danh/nguồn có thật trong context, source IDs/citation IDs tồn tại; không nhận model tạo entity mới.
- ID duy nhất, nối legs đúng, điểm neo liên tục qua ngày, đủ hành trình đi/về; đúng số ngày và mode cụ thể.
- Registry POI dwell/range bất biến, visit nằm trong khoảng; reject candidate dưới/trên khoảng hoặc đổi cận, không chấm POI/interest ở visit=0.
- Clock/duration upper/buffer/break, day windows, travel cap, giờ đóng có nguồn; ghi unknown thay vì bịa.
- Sinh/đối chiếu manifest, quantity/unit, đơn giá/cận, phép cộng, thiếu-vs-zero và ngân sách tổng nhóm.
- Ranh giới lời giải thích: từng claim factual chỉ tham chiếu dữ liệu/chunk được cung cấp.

`ValidationReport` gồm feasibility, violations, unknowns và soft score. Mỗi violation có code, affected_refs, observed/limit và thông điệp Việt; unknown có code/ref/lý do và requirement cần xác minh.

`RepairRequest` từ Budget/validator gồm candidate_id, reason_codes, violations, missing_cost_ids, allowed_changes và remaining resource budget. Planning chỉ chọn/bỏ/thay POI được cung cấp, chọn dwell trong range đã khóa, đổi thứ tự, thay khu vực lưu trú có nguồn, hoặc đổi mode **đang suggest**. Không đổi hard request/room_people/meal count hoặc registry dwell minimum.

Coordinator cho 1 lượt đầu + tối đa 2 lượt sửa. Fingerprint theo POI/order/anchors/modes/manifest để ngăn cùng phương án lặp. Không tiến bộ theo thứ tự mục 3 thì dừng; giữ phương án hợp lệ tốt nhất, không lấy lượt cuối chỉ vì được sinh sau.

`best_valid` không có vi phạm hard, có thể còn unknown; `best_diagnostic` đúng nguồn/schema/tham chiếu nhưng có vi phạm được chỉ rõ. Khi không tìm được best_valid, có thể trả best_diagnostic với infeasible để người dùng hiểu nguyên nhân. Không gọi đó là itinerary đã được nghiệm thu; không trả no_data chỉ vì biết chuyến không khả thi.

Mỗi lượt dùng chung giới hạn toàn request: **32 external_http_calls, 5 model_calls, 16.000 input+output generation tokens, deadline warm 90 giây; tối đa 2 plan đang chạy/instance**. External calls tính mọi outbound HTTP, gồm provider, model generation và token-count từ xa; model_calls là subset generation attempts. Mọi retry/call sửa đều tính. Quota thấp hơn thắng; bỏ explanation tùy chọn trước, không làm thiếu validator để vừa trần.

Hết resource budget: nếu nghiệp vụ đã đủ và được kiểm thì vẫn có thể trả complete, bỏ explanation tùy chọn. Chỉ trả partial khi đã có phương án qua kiểm nguồn/tham chiếu và mô tả phần thiếu rõ; nếu không có dữ liệu nền cần thiết thì error có envelope. Không bắt đầu call mới khi không còn thời gian/call/token được cấp.

## 7. Use case và các nhánh cần kiểm

**UC-PLAN — Nhập → lập → sửa yêu cầu**, actor là người tổ chức chuyến đi; tiền điều kiện: app có cấu hình provider/capability phù hợp, không yêu cầu login. Hậu điều kiện: response có nguồn/trạng thái/giới hạn hoặc error an toàn, không thay đổi hard input.

1. UI nói rõ ngày bao gồm di chuyển và loại chuyến; nhập phương tiện liên vùng/local, room_people, bữa và ngân sách nhóm.
2. API validate shape/PII, admission và resource ledger; resolve địa danh, xác nhận Việt Nam/mức mơ hồ.
3. Coordinator lấy POI/route có trần theo vùng; POI Agent chọn shortlist; Planner tạo timeline candidate.
4. Budget sinh manifest đủ nghĩa vụ; Validator kiểm nguồn/ID/time/cost; Coordinator quyết định accept hoặc repair hữu hạn.
5. Lời giải thích dùng template hoặc model trên dữ liệu đã kiểm; UI hiển thị status và feasibility riêng, mở được nguồn/giả định.
6. Người dùng sửa một điều kiện; UI gửi full request mới. Không reset ledger giữa vòng sửa nội bộ; ledger mới chỉ cho request người dùng mới có admission.

| Nhánh | Kết quả bắt buộc |
| --- | --- |
| Địa danh mơ hồ/ngoài Việt Nam | 422 có field/cách sửa, không đoán nơi đầu tiên. |
| POI rỗng hợp lệ | 200 no_data/unverified, unknown NO_POI_EVIDENCE; không chuyển thành lỗi mạng. |
| Clock/mode time bắt buộc thiếu | Partial/unverified, thời gian phụ thuộc null; không dùng tuyến tham khảo thay. |
| Dữ liệu đủ nhưng return/window/budget vi phạm | Complete hoặc partial theo dữ liệu, feasibility=infeasible, violations cụ thể. |
| Giá chưa đủ nhưng subtotal lower đã vượt | within_budget=false và violation; vẫn total=null để không giả đủ giá. |
| RAG không có tài liệu/Gemini không dùng được | Vẫn lập nghiệp vụ; explanation mẫu, warning nếu có tác động. |
| Không còn tài nguyên sau khi có candidate sạch ID/nguồn | Giữ phương án tốt nhất, warning phần thiếu; không bắt đầu vòng mới. |
| Lỗi khi người dùng lập lại | UI giữ kết quả cũ và báo đó là kết quả lượt trước, không gắn nó với input mới. |

Validator nên có bất biến được kiểm tái lập: đổi số travelers phải đổi quantity meal/ticket; đổi days phải đổi nights và vị trí return; one_way phải bỏ nghĩa vụ return; đổi room_people chỉ đổi phòng/chi phí liên quan; thêm một leg unknown không được giữ feasible; POI dwell 0/dưới minimum/trên maximum hoặc stop tự đổi range bị reject kể cả JSON/clock đúng. Dùng [12 ca](../evaluation/cases-v1.md) cho kiểm miền, không tạo kết quả đo giả.

## 8. Điều kiện bảo vệ thiết kế

Một lịch đúng JSON chưa chứng minh khả thi; một nguồn hiện diện chưa chứng minh claim được nguồn hỗ trợ; một subtotal đẹp chưa chứng minh đủ ngân sách. Phải bảo vệ bằng bất biến và scenario tính tay, rồi [giao thức đánh giá](../evaluation/protocol-v1.md) so cùng dữ liệu giữa các cấu hình.

Mọi thay đổi thiết kế phải đồng bộ domain/API/evaluation, giữ migration v0 và ghi trạng thái thực thi theo bằng chứng. [Thiết kế hệ thống](../architecture/system-design-v1.md) quyết định ports/DI/state machine; tài liệu này là nguồn semantics chuyến đi và tiền.


## Chính sách nhịp độ cho lịch live SCRUM-52

Mục tiêu mỗi ngày là 2–3 điểm khi thư thả, 3–4 khi cân bằng, 4–5 khi khám phá tối đa. Ngày có chặng liên tỉnh ưu tiên thời gian đi và về. Bữa chính và cà phê không tính vào mục tiêu tham quan. Mốc kết thúc là giới hạn muộn nhất. Khi còn hơn 90 phút, bộ lập lịch xem xét hoạt động phù hợp trước khi giải thích khoảng trống. Không thêm hoạt động sau khi đã về điểm xuất phát.

Bữa sáng nằm trong 07:00–09:00, trưa 11:30–13:30, ăn nhẹ 14:30–17:00, tối 17:30–19:30. Điểm tối nằm trong 18:00–21:00. Kiểm cả giờ mở cửa, thời lượng và giờ người dùng chọn. Một khung bữa chính có tối đa một quán mỗi ngày. Chỉ gắn quán khi có tọa độ, nguồn và giờ phù hợp. Khi thiếu quán, khoảng nghỉ tại chỗ vẫn dùng quy tắc `break` với tham chiếu đến điểm liền trước. Bữa ăn có địa chỉ không thay thế số phút nghỉ bắt buộc.

`C-FOOD` vẫn tính theo tổng số suất của cả chuyến và có thể tham chiếu các điểm ăn chính trong `basis_refs`. `C-ACTIVITY` loại bữa chính và cà phê. `C-OTHER` dự phòng theo định mức riêng cho cà phê khi có thể lập dự toán. Các chặng di chuyển phát sinh vẫn được tính. Một điểm miễn phí cần căn cứ về giá vé vào cửa.
