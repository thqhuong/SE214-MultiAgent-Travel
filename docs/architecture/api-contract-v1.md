# Hợp đồng API và agent v1 — Đích `/api/v2`

> Thiết kế đã thống nhất ngày **07/10/2026**; **backend hiện có vẫn là spike `/api/v1`, chưa triển khai `/api/v2`**. [Contract v0](api-contract-v0.md) giữ hợp đồng nền; ví dụ dưới đây là fixture thiết kế, không phải kết quả live. Semantics thời gian/tiền lấy từ [domain v1](../srs/trip-domain-v1.md), phạm vi từ [scope v1](../scope/mvp-v1.md).

## 1. Quy ước và endpoints đích

JSON UTF-8; integer không nhận bool/số thực; object không nhận field lạ. Tiền VND nguyên không âm; ISO 8601 timestamp có múi giờ; ngày `YYYY-MM-DD`, clock `HH:mm` theo `Asia/Ho_Chi_Minh`. Tọa độ `[longitude,latitude]` hữu hạn, trong khoảng [-180,180]/[-90,90], phải resolve thuộc Việt Nam.

ID chỉ có nghĩa trong một response/context; không dùng để tìm session server. Mọi ID tham chiếu phải tồn tại và đúng loại; request_id khác nhau cho mỗi lượt người dùng gửi lại. Không có booking, lịch sử server hoặc thao tác thay hard constraint ngầm.

| Endpoint | Kết quả |
| --- | --- |
| `GET /healthz` | 200 `{"status":"ok"}`: tiến trình API, không xác nhận provider còn quota. |
| `GET /api/v2/capabilities` | 200 các mode/capability đã xác minh, giới hạn request, timezone; không lộ dashboard/key. Capability thiếu chưa được gọi supported. |
| `GET /api/v2/places/search?q=...&limit=5` | 200 `{data_mode,places,sources}`; q trim 2–120 ký tự, limit 1–10; places có ResolvedPlace. |
| `POST /api/v2/plans` | 200 PlanResponse kể cả nghiệp vụ infeasible/no_data; lỗi transport/input theo envelope mục 7. |
| `POST /api/v2/plans/stream` | Cùng đầu vào và giới hạn của một lượt lập lịch. Luồng SSE gửi `agent_event`, kết thúc bằng `plan_result` hoặc `plan_error`. Khi máy chủ chưa hỗ trợ (404/405), giao diện có thể dùng `POST /api/v2/plans`. |
| `POST /api/v2/plans/resume?resume=…` | Nối lại đúng lượt SSE bị ngắt bằng giá trị `X-Request-ID` của luồng và cùng nội dung yêu cầu. Trả kết quả hoặc lỗi của lượt gốc. Không tạo lượt gọi nhà cung cấp mới. |

Khi mất kết nối SSE, backend tạm dừng trước lần gọi dịch vụ tiếp theo và chờ tối đa 2 giây để nối lại. Nút Hủy dừng đọc luồng và không gửi yêu cầu nối lại. Lời gọi dịch vụ đã gửi có thể hoàn tất. Kết quả cuối chỉ được giữ trong bộ nhớ của cùng một tiến trình tối đa 30 giây, tối đa 16 lượt gồm cả các lượt đang chạy. Mã chỉ có hiệu lực cho lần gửi đó. Nếu sai nội dung, hết hạn, đổi tiến trình hoặc đã hủy, backend trả 409 và giao diện để người dùng quyết định có gửi lượt mới hay không.

Place search không thay resolve/kiểm Việt Nam khi POST; ambiguous yêu cầu người dùng làm rõ. Public demo dùng live; fixture/snapshot chỉ dùng môi trường test/local/benchmark có nhãn rõ. Không tự tráo fixture khi provider lỗi.

Capabilities có `checked_at`, `intercity_modes`/`local_modes` là danh sách `{mode,capability}`; capability=`supported|road_reference_only|unavailable`. `limits` gồm `{external_http_calls:32,model_calls:5,total_tokens:16000,warm_deadline_seconds:90,max_concurrent_plans:2}`; quota tài khoản thấp hơn thắng. `supported` về routing không tự xác nhận tồn chỗ/lịch vận tải.

## 2. PlanRequest

| Field | Kiểu/ràng buộc | Mặc định/ý nghĩa |
| --- | --- | --- |
| origin, destination | PlaceQuery `{query:string,province:string|null}`; query/province trim 2–120 | Bắt buộc; địa danh công cộng, không PII. |
| trip_type | `round_trip|one_way` | round_trip; days tính cả đi/về. |
| days, travelers | integer 1–5, 1–10 | Bắt buộc. |
| budget_vnd | integer >0 | Tổng cả nhóm, hard constraint theo cận trên. |
| interpret_with_gemini | Boolean nghiêm ngặt, mặc định false | Client PR #41 tự động gửi `true` khi có ghi chú hợp lệ, máy chủ bật tính năng và người dùng không chọn xử lý cục bộ; mặc định backend vẫn `false`. |
| extra_activity | Object tùy chọn | Bổ sung một điểm vào lịch hiện tại. Chỉ dùng khi máy chủ hỗ trợ. |
| preference_note | Chuỗi tùy chọn, tối đa 300 ký tự sau khi bỏ khoảng trắng ở hai đầu | Mong muốn bổ sung bằng tiếng Việt. Chỉ gửi khi `supports_preference_note=true`. Chuỗi trống tương đương bỏ qua. |
| interests | 0–5 tag duy nhất | `nature/culture/food/family/relaxation/adventure`; mặc định []. |
| transport.intercity | PreferenceInput | Bắt buộc; `suggest/car/motorbike/coach/train/flight/walk/other`. |
| transport.local | PreferenceInput | Bắt buộc; `suggest/car/motorbike/walk/other`. |
| constraints | Object theo bảng dưới | Mặc định nếu thiếu object/field. |
| cost_preferences | `{room_people:integer,meals_per_person_per_day:integer}` | 1–4/mặc định 2; 1–3/mặc định 3; không được agent tự sửa. |
| price_assumptions | Object chứa tối đa hai UserPrice hoặc null | `food_per_person_meal_vnd`, `stay_per_room_night_vnd`; mặc định null. |
| start_date | `YYYY-MM-DD|null` | Mặc định null; lịch tương đối Ngày 1..N. |

PreferenceInput=`{preference,label}`; label trim 2–40 chỉ có khi other, không PII/thông tin liên hệ; các preference khác label=null. UserPrice=`{range_vnd:{lower,upper},assumption}`; cận integer ≥0/lower≤upper, assumption 2–200 ký tự không PII. Giá người dùng luôn estimate, không verified.

| constraints field | Ràng buộc | Mặc định |
| --- | --- | --- |
| day_start, day_end | HH:mm; start<end, cùng ngày | 07:00, 21:00 |
| intercity_departure_time | null hoặc HH:mm, trước day_end; được sớm hơn day_start, chỉ áp dụng cho chặng liên tỉnh ngày 1 | null (bỏ khỏi JSON) |
| max_daily_travel_minutes | integer 30–720; kiểm upper+buffer | 240 |
| transfer_buffer_minutes | integer 0–60; mỗi leg có di chuyển, same_location dùng 0 | 15 |
| min_break_minutes_per_day | integer 0–180 | 60 |

```json
{
  "origin": {"query": "Khu vực A", "province": "Đà Nẵng"},
  "destination": {"query": "Khu vực A", "province": "Đà Nẵng"},
  "trip_type": "round_trip",
  "days": 1,
  "travelers": 2,
  "budget_vnd": 1000000,
  "interests": ["culture"],
  "transport": {
    "intercity": {"preference": "car", "label": null},
    "local": {"preference": "walk", "label": null}
  },
  "constraints": {
    "day_start": "08:00", "day_end": "18:00",
    "max_daily_travel_minutes": 240, "transfer_buffer_minutes": 15,
    "min_break_minutes_per_day": 60
  },
  "cost_preferences": {"room_people": 2, "meals_per_person_per_day": 3},
  "price_assumptions": null,
  "start_date": null
}
```

Địa danh/POI của ví dụ là nhãn synthetic, không khẳng định provider live nhận các tên này. Người dùng sửa điều kiện gửi toàn bộ request mới; UI giữ kết quả trước đến khi có kết quả/lỗi mới. API/model không nhận private address ở đường đi giải thích.

## 3. PlanResponse và các schema con

| Field | Kiểu/ý nghĩa |
| --- | --- |
| request_id, generated_at, timezone | string, ISO datetime, `Asia/Ho_Chi_Minh` |
| status | `complete|partial|no_data`; dữ liệu nghiệp vụ đủ/thiếu/không có itinerary có chứng cứ. |
| feasibility | `feasible|unverified|infeasible`; độc lập status, do validator tính. |
| data_mode | `live|fixture`; snapshots benchmark có fixture và SourceRef.provenance_mode=snapshot. |
| resolved_locations | `{origin:ResolvedPlace,destination:ResolvedPlace,relation:same_province|cross_province}` |
| transport | `{intercity:ModeSelection,local:ModeSelection}` |
| days | ItineraryDay[]; day_number 1..request.days, no_data=[] |
| budget | BudgetSummary; đủ manifest mới có tổng. |
| sources, assumptions, rag_citations, explanations | SourceRef[], Assumption[], ChunkRef[], Explanation[] |
| validation | ValidationReport; feasibility phải khớp outer field. |
| warnings | `{code,message,affected_refs:string[]}[]` |
| resource_usage | `{external_http_calls,model_calls,total_tokens,elapsed_ms,repair_rounds,termination_reason}` |

ResolvedPlace=`{place_id,name,province,country_code:"VN",coordinates,source_ids}`. ModeSelection=`{requested_mode,selected_mode,route_support,reason}`; selected_mode cụ thể; route_support=`supported|unavailable|not_applicable` (intercity không cần chặng có thể not_applicable). Không đổi requested_mode cụ thể.

ItineraryDay=`{day_number,date:null|YYYY-MM-DD,stops,legs}`. Stop=`{stop_id,kind,place_id:null|string,poi_id:null|string,location_ref_stop_id:null|string,name,coordinates:null|[lon,lat],arrival_time:null|HH:mm,departure_time:null|HH:mm,visit_minutes,visit_minutes_range:null|{lower,upper},opening_hours:null|string,source_ids,assumption_ids}`, thêm `estimated_cost_per_person_vnd`, `estimated_cost_group_vnd` (`{lower,upper}`) và `cost_note` (string), bỏ khỏi JSON khi null. Kind=`origin_anchor|destination_anchor|stay_area_anchor|poi|break`; anchor có place_id, poi có poi_id, break không tự tạo venue. Break cùng vị trí tham chiếu location_ref_stop_id của non-break stop ngay trước trong cùng ngày; các stops khác null; không cho tham chiếu vòng. Mỗi name/coordinates/opening_hours factual phải có source phù hợp; giả định tách bằng assumption_ids.

POI stop bắt buộc có visit_minutes_range integer 1–480/lower≤upper, bằng range trong registry PoiCandidate và có source/timing assumption. visit_minutes phải thuộc range; non-POI range=null. Chọn dwell trong range được phép, đổi minimum/range không được. Thiếu căn cứ thì preparation khóa policy estimate 30–120 phút trước planning, không model tự chọn cận. Vi phạm sinh POI_VISIT_DURATION_OUT_OF_RANGE/POI_VISIT_RANGE_CHANGED và reject candidate, không trả partial/unverified để hợp thức hóa POI 0 phút. Fixture dwell n có range {n,n}; cận mặc định không xác nhận thời lượng thực ngoài đời.

Leg=`{leg_id,from_stop_id,to_stop_id,scope:intercity|local,mode,route_support:supported|unavailable,distance_meters:null|integer,duration_minutes_range:null|{lower,upper},buffer_minutes,departure_time:null|HH:mm,arrival_time:null|HH:mm,source_ids,assumption_ids}`. Range phút integer≥0. Khi unavailable, duration bắt buộc null; tham khảo ô tô được ghi riêng trong Explanation, không đưa vào duration của mode khác. Trường mode không nhận suggest.

Trên nhánh tích hợp SCRUM-52, mỗi chặng có thêm trường phản hồi tùy chọn `route_polyline` (chuỗi hoặc null). Giá trị lấy từ `routes[0].geometry` của chính lượt [ORS Directions dạng JSON](https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/requests-and-return-types) đã dùng để tính chặng. Giải mã thành các cặp vĩ độ và kinh độ với độ chính xác 5 chữ số thập phân cho Leaflet. Tọa độ điểm dừng trong API vẫn theo thứ tự kinh độ, vĩ độ. Backend lược bỏ trường này khi thiếu đường đi. Giao diện dùng nét đứt nếu thiếu hoặc không giải mã được, bỏ chặng không di chuyển và không dùng đường mô phỏng để tính lại chi phí hay thời gian. Dữ liệu cũ vẫn đọc được, request giữ nguyên.

Duration upper+buffer tạo clock và travel cap. Chặng thiếu thời gian khiến clock phụ thuộc null, feasibility không feasible. date null cho lịch tương đối vẫn có thể feasible nếu không có kiểm tra phụ thuộc ngày bị thiếu. Danh sách ID, mối nối, ngày/điểm neo và nguồn phải đạt validator, không chấp nhận “partial” để hợp thức hóa lỗi dữ liệu nội bộ.

SourceRef=`{id,provider,kind,url:null|string,retrieved_at,source_updated_at:null|ISO datetime,attribution,provenance_mode}`; kind=`geocoding|poi|route|price|rag|policy`, mode=`live|snapshot|catalog|user`. Attribution bắt buộc; nguồn công khai có URL khi biết; source_updated_at null được giải thích khi kiểm freshness, không lấy retrieved_at thay ngày cập nhật.

Assumption=`{assumption_id,kind,text,source_ids}`; kind=`timing|access|stay_area|price|quantity|not_applicable`. Text là tiếng Việt, công khai cho UI. Source IDs có thể rỗng với giả định người dùng/policy rõ, không biến giả định thành nguồn xác thực.

ChunkRef=`{citation_id,document_id,chunk_id,corpus_version,title,source_url,license,source_updated_at:null|ISO datetime,excerpt}`. Explanation=`{explanation_id,text,source_ids,citation_ids,assumption_ids}`. Citation chỉ từ chunk đã retrieve, excerpt chỉ phần được phép; claim được link cụ thể, không dùng một bibliography để bảo chứng mọi text.

## 4. BudgetSummary

BudgetSummary=`{items,quantity_basis,manifest_complete,missing_cost_ids,known_subtotal_range_vnd,total_range_vnd:null|MoneyRange,within_budget:null|boolean}`. MoneyRange=`{lower:integer≥0,upper:integer≥lower}`. QuantityBasis=`{room_count,nights,person_meals}`; room_count=ceil(travelers/room_people), nights=days−1, person_meals=travelers×days×meals_per_person_per_day; room_count là giả định công thức, không phải phòng đã đặt. Manifest stay.quantity=room_count×nights, food.quantity=person_meals.

CostItem=`{cost_id,category,basis_refs,required,quantity:null|number,unit,unit_price_range_vnd:null|MoneyRange,amount_range_vnd:null|MoneyRange,evidence_level,source_ids,assumption_ids}`. Category=`transport|stay|food|activity|other`; quantity hữu hạn ≥0, tối đa 3 chữ số thập phân; units và sinh manifest theo domain. `required=true` cho mọi item manifest, kể cả item đã xét là không áp dụng.

- `verified`: source phù hợp dịch vụ/thời điểm/đơn vị, cận giá bằng nhau; `estimate`: assumption và căn cứ; `unavailable`: quantity/giá thiếu, amount=null; `not_applicable`: quantity=0, price=null, amount={0,0}, assumption lý do.
- Tổng tính bằng decimal, ceil(quantity×unit_price) từng cận/item rồi cộng; không tin amount do model đưa ra. Giá 0 với quantity>0 phải có nguồn/giả định miễn phí.
- `manifest_complete` kiểm **tập nghĩa vụ từ lịch**, không chỉ all(items đã gửi có giá). Missing không được bỏ khỏi items; `missing_cost_ids` và totals phải khớp.
- Total=null khi manifest thiếu. Subtotal lower>budget → within_budget=false; thiếu khoản và lower≤budget → null. Manifest đủ → chỉ true khi total.upper≤budget, ngược lại false theo policy bảo thủ.
- `within_budget=false` tạo hard violation. Nếu lower≤budget<upper, thông báo “không đạt theo cận trên”, không khẳng định chi phí thực chắc chắn vượt.

## 5. Ví dụ response đầy đủ và nhất quán

Tương ứng request mục 2: một POI synthetic, hai leg walk upper 30 phút + buffer 15 phút, tham quan 90 phút với range fixture {90,90}, break 60 phút. Kết thúc 12:00; travel=90 phút; food=6×{80k,100k}, activity=2×{50k,70k}; total={580k,740k}. Giả định tiếp cận/dwell POI công khai, không xác nhận giờ mở cửa/thời lượng thực live.

```json
{
  "request_id": "fixture-plan-001",
  "generated_at": "2026-10-07T09:00:00+07:00",
  "timezone": "Asia/Ho_Chi_Minh",
  "status": "complete", "feasibility": "feasible", "data_mode": "fixture",
  "resolved_locations": {
    "origin": {"place_id":"P-A","name":"Khu vực A (fixture)","province":"Đà Nẵng","country_code":"VN","coordinates":[108.2,16.05],"source_ids":["S-GEO"]},
    "destination": {"place_id":"P-A","name":"Khu vực A (fixture)","province":"Đà Nẵng","country_code":"VN","coordinates":[108.2,16.05],"source_ids":["S-GEO"]},
    "relation": "same_province"
  },
  "transport": {
    "intercity":{"requested_mode":"car","selected_mode":"car","route_support":"not_applicable","reason":"Cùng địa danh chuẩn; không có chặng liên vùng."},
    "local":{"requested_mode":"walk","selected_mode":"walk","route_support":"supported","reason":"Thời gian đi bộ từ fixture có nhãn."}
  },
  "days": [{
    "day_number":1, "date":null,
    "stops": [
      {"stop_id":"D1-S1","kind":"origin_anchor","place_id":"P-A","poi_id":null,"location_ref_stop_id":null,"name":"Khu vực A (fixture)","coordinates":[108.2,16.05],"arrival_time":"08:00","departure_time":"08:00","visit_minutes":0,"visit_minutes_range":null,"opening_hours":null,"source_ids":["S-GEO"],"assumption_ids":[]},
      {"stop_id":"D1-S2","kind":"poi","place_id":null,"poi_id":"POI-1","location_ref_stop_id":null,"name":"POI văn hóa mẫu (fixture)","coordinates":[108.21,16.06],"arrival_time":"08:45","departure_time":"10:15","visit_minutes":90,"visit_minutes_range":{"lower":90,"upper":90},"opening_hours":null,"source_ids":["S-POI"],"assumption_ids":["A-ACCESS","A-DWELL"]},
      {"stop_id":"D1-S3","kind":"break","place_id":null,"poi_id":null,"location_ref_stop_id":"D1-S2","name":"Nghỉ và ăn uống tại cùng khu vực POI","coordinates":null,"arrival_time":"10:15","departure_time":"11:15","visit_minutes":60,"visit_minutes_range":null,"opening_hours":null,"source_ids":[],"assumption_ids":["A-BREAK"]},
      {"stop_id":"D1-S4","kind":"origin_anchor","place_id":"P-A","poi_id":null,"location_ref_stop_id":null,"name":"Khu vực A (fixture)","coordinates":[108.2,16.05],"arrival_time":"12:00","departure_time":"12:00","visit_minutes":0,"visit_minutes_range":null,"opening_hours":null,"source_ids":["S-GEO"],"assumption_ids":[]}
    ],
    "legs": [
      {"leg_id":"L1","from_stop_id":"D1-S1","to_stop_id":"D1-S2","scope":"local","mode":"walk","route_support":"supported","distance_meters":1500,"duration_minutes_range":{"lower":20,"upper":30},"buffer_minutes":15,"departure_time":"08:00","arrival_time":"08:45","source_ids":["S-ROUTE"],"assumption_ids":["A-BUFFER"]},
      {"leg_id":"L2","from_stop_id":"D1-S2","to_stop_id":"D1-S3","scope":"local","mode":"walk","route_support":"supported","distance_meters":0,"duration_minutes_range":{"lower":0,"upper":0},"buffer_minutes":0,"departure_time":"10:15","arrival_time":"10:15","source_ids":[],"assumption_ids":["A-BREAK"]},
      {"leg_id":"L3","from_stop_id":"D1-S3","to_stop_id":"D1-S4","scope":"local","mode":"walk","route_support":"supported","distance_meters":1500,"duration_minutes_range":{"lower":20,"upper":30},"buffer_minutes":15,"departure_time":"11:15","arrival_time":"12:00","source_ids":["S-ROUTE"],"assumption_ids":["A-BUFFER","A-BREAK"]}
    ]
  }],
  "budget": {
    "items": [
      {"cost_id":"C-OUT","category":"transport","basis_refs":["D1-S1"],"required":true,"quantity":0,"unit":"group_leg","unit_price_range_vnd":null,"amount_range_vnd":{"lower":0,"upper":0},"evidence_level":"not_applicable","source_ids":[],"assumption_ids":["A-NO-INTERCITY"]},
      {"cost_id":"C-RETURN","category":"transport","basis_refs":["D1-S4"],"required":true,"quantity":0,"unit":"group_leg","unit_price_range_vnd":null,"amount_range_vnd":{"lower":0,"upper":0},"evidence_level":"not_applicable","source_ids":[],"assumption_ids":["A-NO-INTERCITY"]},
      {"cost_id":"C-LOCAL","category":"transport","basis_refs":["L1","L2","L3"],"required":true,"quantity":0,"unit":"group_trip","unit_price_range_vnd":null,"amount_range_vnd":{"lower":0,"upper":0},"evidence_level":"not_applicable","source_ids":[],"assumption_ids":["A-WALK"]},
      {"cost_id":"C-STAY","category":"stay","basis_refs":[],"required":true,"quantity":0,"unit":"room_night","unit_price_range_vnd":null,"amount_range_vnd":{"lower":0,"upper":0},"evidence_level":"not_applicable","source_ids":[],"assumption_ids":["A-NO-NIGHT"]},
      {"cost_id":"C-FOOD","category":"food","basis_refs":["D1-S3"],"required":true,"quantity":6,"unit":"person_meal","unit_price_range_vnd":{"lower":80000,"upper":100000},"amount_range_vnd":{"lower":480000,"upper":600000},"evidence_level":"estimate","source_ids":["S-PRICE"],"assumption_ids":["A-FOOD"]},
      {"cost_id":"C-ACTIVITY","category":"activity","basis_refs":["D1-S2"],"required":true,"quantity":2,"unit":"person_visit","unit_price_range_vnd":{"lower":50000,"upper":70000},"amount_range_vnd":{"lower":100000,"upper":140000},"evidence_level":"estimate","source_ids":["S-PRICE"],"assumption_ids":["A-ACTIVITY"]},
      {"cost_id":"C-OTHER","category":"other","basis_refs":[],"required":true,"quantity":0,"unit":"group_trip","unit_price_range_vnd":null,"amount_range_vnd":{"lower":0,"upper":0},"evidence_level":"not_applicable","source_ids":[],"assumption_ids":["A-NO-OTHER"]}
    ],
    "quantity_basis":{"room_count":1,"nights":0,"person_meals":6},
    "manifest_complete":true, "missing_cost_ids":[],
    "known_subtotal_range_vnd":{"lower":580000,"upper":740000},
    "total_range_vnd":{"lower":580000,"upper":740000}, "within_budget":true
  },
  "sources": [
    {"id":"S-GEO","provider":"benchmark-fixture","kind":"geocoding","url":null,"retrieved_at":"2026-10-07T08:59:00+07:00","source_updated_at":null,"attribution":"Dữ liệu synthetic dùng thiết kế; không phải geocode live.","provenance_mode":"snapshot"},
    {"id":"S-POI","provider":"benchmark-fixture","kind":"poi","url":null,"retrieved_at":"2026-10-07T08:59:00+07:00","source_updated_at":null,"attribution":"POI synthetic; không phải địa điểm thực được xác nhận.","provenance_mode":"snapshot"},
    {"id":"S-ROUTE","provider":"benchmark-fixture","kind":"route","url":null,"retrieved_at":"2026-10-07T08:59:00+07:00","source_updated_at":null,"attribution":"Thời gian/quãng đường synthetic có nhãn fixture.","provenance_mode":"snapshot"},
    {"id":"S-PRICE","provider":"benchmark-fixture","kind":"price","url":null,"retrieved_at":"2026-10-07T08:59:00+07:00","source_updated_at":null,"attribution":"Giả định giá fixture, không phải báo giá thị trường.","provenance_mode":"snapshot"}
  ],
  "assumptions": [
    {"assumption_id":"A-ACCESS","kind":"access","text":"Fixture giả định có thể tiếp cận POI trong giờ đặt lịch; không xác nhận giờ mở cửa live.","source_ids":["S-POI"]},
    {"assumption_id":"A-DWELL","kind":"timing","text":"POI-1 của fixture khóa thời lượng tham quan 90–90 phút trước planning; không xác nhận thời lượng thực ngoài đời.","source_ids":["S-POI"]},
    {"assumption_id":"A-BUFFER","kind":"timing","text":"Dành thêm 15 phút mỗi chặng có di chuyển; dùng cận trên thời gian tuyến.","source_ids":[]},
    {"assumption_id":"A-BREAK","kind":"timing","text":"Nghỉ tại cùng vị trí POI, không phát sinh di chuyển; L2 là same_location. L3 bắt đầu từ vị trí POI.","source_ids":["S-POI"]},
    {"assumption_id":"A-NO-INTERCITY","kind":"not_applicable","text":"Origin và destination cùng địa danh chuẩn, không có chi phí liên vùng.","source_ids":["S-GEO"]},
    {"assumption_id":"A-WALK","kind":"not_applicable","text":"Đi bộ không có chi phí vận tải trực tiếp trong fixture.","source_ids":[]},
    {"assumption_id":"A-NO-NIGHT","kind":"not_applicable","text":"Một ngày có 0 đêm lưu trú.","source_ids":[]},
    {"assumption_id":"A-FOOD","kind":"price","text":"2 người × 1 ngày × 3 bữa; 80–100 nghìn VND/người/bữa theo fixture, kể cả ngoài giờ hoạt động.","source_ids":["S-PRICE"]},
    {"assumption_id":"A-ACTIVITY","kind":"price","text":"Hai lượt tham quan theo fixture 50–70 nghìn VND/người.","source_ids":["S-PRICE"]},
    {"assumption_id":"A-NO-OTHER","kind":"not_applicable","text":"Fixture không có phí khác; không áp kết luận này cho chuyến live bất kỳ.","source_ids":[]}
  ],
  "rag_citations": [],
  "explanations": [{"explanation_id":"E1","text":"Lịch tương đối kết thúc 12:00; dự toán nhóm 580–740 nghìn VND, trong ngân sách theo cận trên của fixture.","source_ids":["S-ROUTE","S-PRICE"],"citation_ids":[],"assumption_ids":["A-BUFFER","A-FOOD","A-ACTIVITY"]}],
  "validation": {"candidate_id":"CP-1","feasibility":"feasible","violations":[],"unknowns":[],"soft_score":{"interest_match":1.0,"travel_minutes_upper":90,"budget_upper_vnd":740000}},
  "warnings": [{"code":"FIXTURE_DATA","message":"Ví dụ thiết kế dùng dữ liệu synthetic; không phải kết quả live.","affected_refs":[]}],
  "resource_usage": {"external_http_calls":0,"model_calls":0,"total_tokens":0,"elapsed_ms":20,"repair_rounds":0,"termination_reason":"accepted"}
}
```

## 6. Hợp đồng nội bộ và giới hạn

`PoiCandidate={poi_id,name,coordinates:null|[lon,lat],categories,opening_hours:null|string,source_ids,visit_minutes_range,visit_minutes_source_ids,visit_minutes_assumption_ids}`. Categories dùng enum interests; range hai cận integer 1–480/lower≤upper; ít nhất một visit_minutes_source_ids hoặc timing assumption ID hợp lệ. Preparation lấy căn cứ, hoặc tạo policy estimate 30–120 phút có assumption công khai; registry theo poi_id khóa range/basis trước Planning và cả vòng repair. Fixture dwell n khóa {n,n}. Stop range và timing refs phải giữ đúng registry, không tin range model trả.

`CandidatePlan={candidate_id,days,transport,cost_manifest,assumptions,source_ids}`. POI shortlist chỉ có ID/thuộc tính/range từ registry context; Planner sinh candidate; Budget sinh manifest/repair; Validator là code độc lập. Không gửi raw provider schema hoặc raw query người dùng tới model. Registry là context nội bộ request, không phải mutable field do Planner tự tạo trong candidate/response.

`ValidationReport={candidate_id,feasibility,violations,unknowns,soft_score}`. Violation=`{code,affected_refs,observed,limit,message}`; observed/limit là object JSON nhỏ không PII. Unknown=`{code,affected_refs,requirement,message}`. soft_score có interest_match 0..1, travel_minutes_upper/budget_upper_vnd nullable khi thiếu dữ liệu; không dùng soft score vượt hard.

`RepairRequest={candidate_id,reason_codes,violations,missing_cost_ids,allowed_changes,remaining_budget}`. Allowed changes=`remove_optional_poi|replace_poi|adjust_visit_within_range|reorder_stops|change_stay_area|change_suggested_mode`; không đổi request hard/registry dwell minimum. Remaining budget=`{external_http_calls,model_calls,total_tokens,remaining_ms,repair_rounds}` là mức còn, không phải counters đã dùng.

Coordinator chỉ 1 lượt đầu + 2 lượt sửa, giữ phương án hợp lệ tốt nhất; dừng khi fingerprint lặp/không tiến bộ/hết resource. Termination reason=`accepted|no_progress|repair_limit|resource_limit|no_data`; repair_rounds 0–2.

Trần **external_http_calls=32** tính mọi outbound HTTP: geocoding/POI/route, model generation, token-count từ xa, kể cả từng retry attempt. **model_calls=5** chỉ là subset generation attempts; **total_tokens=16.000** tổng input+output generation cả retries. Admission tối đa **2 plan đang chạy/instance**, **warm deadline 90 giây** tính từ nhận admission đến sẵn sàng response; cold start đo riêng.

Ước tính token locally trước call và giới hạn output để không vượt phần còn; nếu không đảm bảo được thì bỏ optional call. Khi failed attempt không có usage, ledger giữ phần token đã reserve theo cận để không đánh giá thiếu retries. Retry tối đa 1 lần/call khi còn deadline/quota; reuse dữ liệu không đổi trong request. Client bỏ kết nối: hủy task, không mở call mới; counters không được reset giữa vòng sửa. Đạt cap không bỏ validator để trả JSON chưa kiểm.

## 7. Lỗi, kiểm thử và migration

Envelope=`{request_id,error:{code,message,retryable,details}}`; details chỉ field/ref/hướng sửa an toàn. `X-Request-ID` ở mọi response; không gửi exception/provider payload/key. Nếu biết chờ bao lâu thì `Retry-After` cho 429/503.

| HTTP/code | Chính sách |
| --- | --- |
| 422 INVALID_INPUT / OUTSIDE_VIETNAM / LOCATION_AMBIGUOUS | Không retry tự động; người dùng sửa/làm rõ, details có field. |
| 429 REQUEST_LIMIT_REACHED | Admission/rate ứng dụng; không tạo hàng đợi plan vô hạn. |
| 503 PROVIDER_QUOTA_EXHAUSTED / PROVIDER_UNAVAILABLE | Không lấy fixture thay live; quota biết hết không retry. Map cả upstream daily-quota403 và minute429 khi phù hợp. |
| 504 PROVIDER_TIMEOUT / REQUEST_DEADLINE_EXCEEDED | Không đủ dữ liệu nền để trả proposal đáng tin; retry từ client là lượt mới có admission. |
| 503 RESOURCE_BUDGET_EXHAUSTED | Hết cap trước khi có candidate đủ nguồn/tham chiếu; không tăng trần âm thầm. |
| 500 INTERNAL_ERROR | Log an toàn; không lộ stack trace/PII. |

Optional Gemini lỗi/quota không tự làm toàn lượt 503: dùng lời giải thích mẫu trên dữ liệu đã kiểm, warning MODEL_UNAVAILABLE; RAG rỗng cũng không chặn domain. Có proposal thiếu một phần thì 200 partial/unverified kèm warning cụ thể; infeasible với chứng cứ là 200, không 422. Empty POI hợp lệ là 200 no_data/unverified, unknown NO_POI_EVIDENCE; lỗi provider không giả thành empty list.

Kiểm đích: tham chiếu IDs/clock/day anchors; POI dwell0/dưới lower/trên upper/tự đổi range bị reject, fixture range{n,n} và fallback30..120 có timing assumption; upper-bound timing; manifest đủ/missing/free/not_applicable; quantities 4 người/2 phòng/4 đêm; sửa không nới hard/minimum dwell; model bịa source/citation; cap tính retries/model/token-count HTTP; admission/deadline; thiếu RAG/model vẫn có nghiệp vụ. [12 ca](../evaluation/cases-v1.md) và [traceability](../srs/traceability-v1.md) là checklist, không phải test v1 đã chạy.

Migration theo domain và API đã thống nhất: triển khai schema/validator v2 song song v1 → test contracts/provider fakes → frontend chuyển endpoint có cấu hình → live smoke có nguồn. V0 không được đổi response shape ngầm; xóa/deprecate chỉ bằng quyết định riêng sau khi không còn consumer. [Thiết kế hệ thống](system-design-v1.md) và [chính sách nguồn](../data/provider-policy-v1.md) dùng các type/counters trên.


## Bổ sung tùy chọn ở bản xem thử SCRUM-52

`GET /api/v2/capabilities` trả thêm `supports_pace`. Chỉ gửi `pace` khi giá trị này là `true`. Máy chủ cũ và fixture tiếp tục nhận payload cũ. POST `/api/v2/plans` nhận `pace` thuộc `relaxed | balanced | intensive`, mặc định `balanced`. Phản hồi live trả lại nhịp độ đã dùng để xuất JSON và đối chiếu khi sửa.

| Trường tùy chọn | Ý nghĩa |
| --- | --- |
| `days[].stops[].purpose` | `visit` tham quan, `meal` bữa chính, `cafe` ăn nhẹ, `evening` tham quan tối. Đều dùng `kind=poi` cùng ID, tọa độ và nguồn trong danh mục. |
| `days[].stops[].meal_slot` | `breakfast`, `lunch` hoặc `dinner` dành cho bữa chính có quán. |
| `days[].free_time_reason` | Lý do còn thời gian tự do cuối ngày. Không suy ra thêm lượt tham quan từ trường này. |

Dữ liệu cũ thiếu các trường này vẫn dùng `kind`. Không đổi hình dạng lỗi, cách tính `status` và `feasibility`. Giờ mở cửa của quán là thông tin tham khảo. Client hiển thị dự toán nhóm, không coi giá là báo giá của từng quán.

### Ghi chú và chỉnh từng ngày · SCRUM-52

`GET /api/v2/capabilities` công bố `supports_preference_note`, `supports_gemini_preferences` và `supports_extra_activity`. Cờ thiếu được hiểu là tắt. Client bỏ các trường không được hỗ trợ. Khi có ghi chú hợp lệ (sau bỏ khoảng trắng) và `supports_gemini_preferences=true`, giao diện xem thử PR #41 tự động gửi `interpret_with_gemini=true` khi người dùng bấm lập/sửa lịch (không gửi trong lúc đang gõ) và hiển thị thông báo rõ ngay dưới ô nhập kèm lựa chọn chuyển sang **Chỉ xử lý trong VietRoute**. Ghi chú trống/khoảng trắng hoặc đã xóa sẽ bỏ cả `preference_note` và `interpret_with_gemini`. Sửa hoặc tính lại giữ nguyên chế độ xử lý đã chọn (không tự động gửi lại ghi chú cũ từng chọn xử lý cục bộ). Không nhập dữ liệu riêng. Chuỗi dài quá 300 ký tự, email, số điện thoại, URL hoặc một số mẫu địa chỉ riêng trả 422.

Với `interpret_with_gemini=true`, khi bật cờ phía máy chủ, live M1 được phân tích phần ghi chú du lịch đã kiểm tra theo [ADR-002](adr-002-planning-and-agent-design.md). Schema backend vẫn mặc định `interpret_with_gemini=false` để giữ tương thích với client cũ, fixture và bộ kiểm thử hiện có; xử lý cục bộ vẫn là mặc định ở máy chủ khi chưa bật cờ hoặc khi không có `interpret_with_gemini=true`. Trường hợp nghi ngờ về dữ liệu, lỗi mô hình hoặc JSON không đạt sẽ dùng đối chiếu trong danh mục. Mô hình lập lịch chỉ nhận ý định đã kiểm định và mã công cộng kèm điểm. Các ràng buộc người dùng đã chọn trên biểu mẫu giữ nguyên. Không đưa ghi chú vào tệp xuất. `E-PREFERENCES` đối chiếu điểm thực sự xuất hiện. `E-WISH-*` giải thích cách xử lý, điều đã hiểu và điều chưa thể xác nhận.

`days[].available_extras` có thể liệt kê `visit`, `cafe`, `evening` nếu ngày còn trống và có ứng viên. Đây là lựa chọn cần thử, chưa phải cam kết đặt được. Dùng lại POST lập lịch với `extra_activity.day` đánh số từ 1, `kind` thuộc ba giá trị trên và `baseline` là mảng theo ngày, mỗi ngày 1–12 mục gồm `poi_id`, `purpose`, `visit_minutes`, `meal_slot` nếu có. Máy chủ tra cứu lại ID, loại, khung giờ và thời lượng, tính lại đường đi và chi phí. Không nhận giá, giờ đến hoặc tọa độ từ lịch cũ. Mã lạ, trùng hoặc sai loại bị từ chối. Không chuyển baseline vào mô hình. Chỉ thay lịch trên client nếu vẫn đủ các điểm cũ, thêm đúng loại vào ngày đã chọn và kết quả đạt `complete` cùng `feasible`. Nếu không, giữ bản trước. Chọn giữ thời gian tự do chỉ thay đổi trạng thái giao diện.
