# Báo cáo Bàn giao Sprint 2 — Nguyễn Lê Đức Huy (Backend)

> **Mã công việc**: `Backend` / Issue #10 — **Tạo lịch trình theo ngày**  
> **Người thực hiện**: Nguyễn Lê Đức Huy (`@dhuyy-06` – MSSV: `24520680`)  
> **Nhánh phát triển**: `feat/10-day-scheduler` (tách từ `origin/develop`)  
> **Gói bàn giao**: Bộ xếp lịch trình theo ngày `DayScheduler`, tác tử lập lịch `PlanningAgentV2`, bộ kiểm định thời gian độc lập `TimelineValidator`, tích hợp dịch vụ `DraftPlanService`, bộ ca kiểm thử tự động `test_timeline_v2.py` và tệp ví dụ JSON `timeline_examples_v2.json`  
> **Thời điểm hoàn thành**: 03/11/2026 (Đúng hạn Sprint 2: 28/10 – 03/11/2026)

---

## 1. Tóm tắt kết quả thực hiện trong Sprint 2

Căn cứ theo bản giao việc cá nhân `SPRINT_02_Duc_Huy.docx` và các đặc tả kỹ thuật chuẩn (`docs/srs/trip-domain-v1.md`, `docs/architecture/api-contract-v1.md`), thành viên **Nguyễn Lê Đức Huy** đã hoàn thành toàn diện Issue #10 với các kết quả cụ thể:

1. **Bộ xếp lịch trình theo ngày (`backend/app/core/timeline_v2.py` & `backend/app/agents/day_scheduler.py`)**:
   - Hiện thực lớp `DayScheduler` và `PlanningAgentV2` nhận thông tin chuyến đi (`PlanRequestV2`), địa danh đã phân giải (`ResolvedPlaceV2`) và danh sách địa điểm (`CatalogPoi`) cùng thời gian tuyến từ `PlaceCatalog` (Issue #11 – Nguyễn Huy).
   - Xếp hạng POI theo mức độ khớp sở thích (`interests`) và khóa bất biến khoảng thời gian tham quan `visit_minutes_range` trong `poi_registry` trước khi lập lịch.
   - Thiết lập đầy đủ các **Điểm neo (Anchors)** theo đúng loại chuyến:
     - `origin_anchor`: Điểm bắt đầu Ngày 1 và điểm kết thúc ngày cuối đối với chuyến khứ hồi (`round_trip`).
     - `destination_anchor`: Điểm trung chuyển liên vùng và điểm kết thúc đối với chuyến một chiều (`one_way`).
     - `stay_area_anchor`: Điểm lưu trú liên tục cuối ngày $d$ và đầu ngày $d+1$ (giữ cùng `place_id` nhưng `stop_id` riêng biệt).
   - Chèn điểm nghỉ/ăn uống (`break`) đạt mức tối thiểu `min_break_minutes_per_day` (mặc định 60 phút) gắn `location_ref_stop_id` trỏ tới điểm dừng ngay trước đó, nối bằng chặng `same_location` (`0` phút di chuyển, `0` phút đệm).
   - Áp dụng đồng hồ bảo thủ (Conservative Clock):
     $$\text{leg.arrival} = \text{leg.departure} + \text{duration.upper} + \text{buffer\_minutes}$$
     $$\text{stop.departure} = \text{stop.arrival} + \text{visit\_minutes}$$

2. **Cơ chế tự động điều chỉnh khi lịch quá dày (`adaptive_trim`) & Bảo toàn ràng buộc cứng**:
   - Khi số điểm tham quan trong ngày làm vượt khung giờ hoạt động (`day_end`) hoặc trần di chuyển (`max_daily_travel_minutes`), `DayScheduler` tự động sắp xếp lại ưu tiên POI hoặc bớt điểm tham quan cuối ngày kèm cảnh báo `POI_TRIMMED_FOR_TIME`.
   - **Tuyệt đối không ép `visit_minutes` về `0` phút** hoặc dưới cận dưới `visit_minutes_range.lower` để nhồi nhét thêm điểm.
   - **Tuyệt đối không tự ý thêm ngày** (`len(days) == request.days`) hoặc **tự ý bỏ chặng quay về** của chuyến khứ hồi.

3. **Xử lý minh bạch chặng thiếu dữ liệu di chuyển & Kiểm định độc lập (`TimelineValidator`)**:
   - Khi một chặng chưa có thời gian di chuyển cho phương tiện đã chọn (`route_support="unavailable"`), giữ `duration_minutes_range = None` và đặt `arrival_time = None` cho chặng đó cùng các điểm dừng phụ thuộc phía sau trong ngày — **tuyệt đối không gán bằng 0 phút và không lấy thời gian ô tô thay thế** (số liệu ô tô chỉ để ở `explanations` `E-ROAD-REF`).
   - Cung cấp lớp `TimelineValidator` kiểm tra độc lập toàn bộ bất biến thời gian, điểm neo, khoảng tham quan đã khóa và chuỗi chặng.

---

## 2. Bảng tính tay & Kết quả tự kiểm 3 tình huống bắt buộc

### Tình huống 1 (`TC-10-01`): Hà Nội đi Ninh Bình, 2 ngày khứ hồi (Lịch hợp lý)
- **Đầu vào**: `origin="Hà Nội"`, `destination="Ninh Bình"`, `days=2`, `trip_type="round_trip"`, `intercity="car"` (`100–130` phút + `15` phút đệm = `145` phút), `local="motorbike"` (`25–40` phút + `15` phút đệm = `55` phút), khung ngày `08:00–18:00` (`600` phút), nghỉ `60` phút/ngày.
- **Kết quả tính tay & đối chiếu thực tế**:
  - **Ngày 1**:
    - `08:00` (`D1-S1` `origin_anchor` Hà Nội) $\xrightarrow{+145\text{p (car)}}$ `10:25` (`D1-S2` `destination_anchor` Ninh Bình)
    - $\xrightarrow{+55\text{p}}$ `11:20–12:50` (`D1-S3` `FX-NB-P1`, tham quan `90`p)
    - $\xrightarrow{+0\text{p (same\_location)}}$ `12:50–13:50` (`D1-S4` `break`, nghỉ `60`p)
    - $\xrightarrow{+55\text{p}}$ `14:45–16:15` (`D1-S5` `FX-NB-P4`, tham quan `90`p)
    - $\xrightarrow{+55\text{p}}$ `17:10` (`D1-S6` `stay_area_anchor` Ninh Bình).
    - Tổng di chuyển Ngày 1 = $145 + 55 + 0 + 55 + 55 = 310 \le 360$ phút; kết thúc `17:10` $\le$ `18:00`.
  - **Ngày 2**:
    - `08:00` (`D2-S1` `stay_area_anchor` Ninh Bình) $\xrightarrow{+55\text{p}}$ `08:55–10:55` (`D2-S2` `FX-NB-P2`, tham quan `120`p)
    - $\xrightarrow{+0\text{p}}$ `10:55–11:55` (`D2-S3` `break`, nghỉ `60`p)
    - $\xrightarrow{+55\text{p}}$ `12:50–13:50` (`D2-S4` `FX-NB-P3`, tham quan `60`p)
    - $\xrightarrow{+55\text{p}}$ `14:45` (`D2-S5` `destination_anchor` Ninh Bình) $\xrightarrow{+145\text{p (car)}}$ `17:10` (`D2-S6` `origin_anchor` Hà Nội).
    - Tổng di chuyển Ngày 2 = $55 + 0 + 55 + 55 + 145 = 310 \le 360$ phút; kết thúc `17:10` $\le$ `18:00`.
  - **Kết luận**: `status="complete"`, `feasibility="feasible"`, `travel_minutes_upper=620`, `violations=[]`.

### Tình huống 2 (`TC-10-02`): Một ngày có 600 phút hoạt động nhưng riêng 2 chặng đi/về cần 660 phút
- **Đầu vào**: `days=1`, `trip_type="round_trip"`, khung `08:00–18:00` (`600` phút), mỗi chặng liên vùng đi/về cần `315` phút + `15` phút đệm = `330` phút (tổng 2 chặng đi/về = `660` phút > `600` phút).
- **Kết quả thực tế**:
  - Đã tự động bớt từ 3 POI xuống 1 POI (`FX-NB-P1`, giữ nguyên `visit_minutes=90`, không ép về `0`).
  - Giữ nguyên `days=1` (không tự ý đổi thành 2 ngày) và giữ nguyên chặng về `origin_anchor` Hà Nội cuối ngày.
  - Báo `feasibility="infeasible"` với 2 vi phạm rõ ràng: `DAY_WINDOW_EXCEEDED` và `DAILY_TRAVEL_CAP_EXCEEDED`.

### Tình huống 3 (`TC-10-03`): Một chặng chưa có thời gian di chuyển đáng tin cậy (`coach`)
- **Đầu vào**: Hà Nội $\rightarrow$ Ninh Bình, 2 ngày khứ hồi, `intercity="coach"`, `local="motorbike"`.
- **Kết quả thực tế**:
  - Chặng đi `D1-L1` và chặng về `D2-L5` có `mode="coach"`, `route_support="unavailable"`, `duration_minutes_range=None` (không gán `0` phút).
  - Ngày 1: `D1-S1` xuất phát `08:00`, từ `D1-S2` trở đi có `arrival_time=None`, `departure_time=None`.
  - Ngày 2: Các điểm nội vùng trước chặng về (`D2-S1`..`D2-S5`) vẫn tính giờ đầy đủ (`08:00` đến `14:45`), riêng `D2-L5` và `D2-S6` có `arrival_time=None`.
  - Ghi nhận `UnknownRequirement(code="ROUTE_DURATION_MISSING")`, `WarningV2(code="ROUTE_MODE_UNSUPPORTED")` và giải thích tham khảo đường bộ `E-ROAD-REF`.

---

## 3. Hướng dẫn phối hợp & Cách gọi cho các thành viên

- **Cho Quốc Hướng (`@thqhuong` – Issue #9 Coordinator & Validator)**:
  ```python
  from app.agents.day_scheduler import PlanningAgentV2, schedule_daily_itinerary

  agent = PlanningAgentV2(catalog, adaptive_trim=True)
  schedule_res = agent.plan_days(request, origin=origin, destination=destination)
  # Kiểm định độc lập timeline:
  val_res = agent.validator.validate(
      request, resolved_locations, schedule_res.days, poi_registry=schedule_res.poi_registry
  )
  ```
- **Cho Khánh Hưng (`@by-hung` – Issue #12 Budget)**:
  - Truyền trực tiếp `days=schedule_res.days` và `transport=schedule_res.transport` vào `BudgetCalculator.calculate(...)`; các mã `leg_id` (`D1-L1`...) và `stop_id` (`D1-S3`...) giữ đúng quy ước khớp với `basis_refs`.

---

## 4. Cách chạy kiểm thử tự động

```powershell
cd backend
.\.venv\Scripts\python.exe -m ruff check app tests
.\.venv\Scripts\python.exe -m pytest -q
```
