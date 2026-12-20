# Phần Báo cáo Chuyên môn: Lập lịch theo ngày, Chống bịa LLM, Vòng Repair & Phân tích Benchmark 120 lượt (SCRUM-44)

> **Mã công việc bàn giao:** [SCRUM-44](https://thqhuong06.atlassian.net/browse/SCRUM-44) → tổng hợp vào Báo cáo đồ án A4 ([SCRUM-36](https://thqhuong06.atlassian.net/browse/SCRUM-36))
>
> **Người thực hiện:** Nguyễn Lê Đức Huy (`24520680` · `@dhuyy-06` · tài khoản Jira: `Nguyễn Huy`)
>
> **Mốc đối chiếu mã nguồn:** nhánh `develop` tại commit `9b6bf59` (`14/12/2026`)
>
> **Phạm vi:** Thiết kế, cài đặt, kiểm thử tự động và phân tích kết quả Benchmark cho phân hệ Planning / Validator / LLM (`DayScheduler`, `TimelineValidator`, `LLMPlanningAgentV2`, `RepairRequestV2` invariants và Benchmark CLI 120 lượt).

---

## 0. Bảng truy vết đóng góp cá nhân (`G5.1`)

| Mã Jira | Sprint | Phạm vi thực hiện chính | PR / Commit trên `develop` | Tệp mã nguồn & Kiểm thử tiêu biểu |
| --- | --- | --- | --- | --- |
| [SCRUM-18](https://thqhuong06.atlassian.net/browse/SCRUM-18) (Issue `#10`) | Sprint 2 | Bộ xếp lịch theo ngày `DayScheduler`, `PlanningAgentV2`, bộ kiểm định thời gian độc lập `TimelineValidator` | PR `#19` (`dc4edf5` / merge `64dba89`) | `backend/app/core/timeline_v2.py`, `backend/app/agents/day_scheduler.py`, `backend/tests/unit/test_timeline_v2.py` |
| [SCRUM-28](https://thqhuong06.atlassian.net/browse/SCRUM-28) | Sprint 3 | `LLMPlanningAgentV2` (`L`/`M0`/`M1`) trên Shared Facts, chống bịa ID, `check_repair_invariants`, 12-case `TimelineOracle` | PR `#25` (`f12bb1b` / merge `412d0bd`) | `backend/app/agents/llm_planner_v2.py`, `backend/app/eval/timeline_oracle_v1.py`, `backend/tests/unit/test_llm_planner_v2.py` |
| [SCRUM-41](https://thqhuong06.atlassian.net/browse/SCRUM-41) | Sprint 4 | CLI Benchmark 120 lượt Gemini (`--resume`, RPM pacing), xuất Rubric ẩn nhãn, phân tích Timeline/Repair | PR `#30` (`1e4cbec` / merge `8e2221d`) | `backend/app/eval/benchmark_cli.py`, `backend/app/eval/rubric_export.py`, `backend/app/eval/timeline_analyzer.py`, `backend/tests/unit/test_benchmark_cli_v2.py` |
| [SCRUM-44](https://thqhuong06.atlassian.net/browse/SCRUM-44) | Sprint 5 | Hoàn thiện phần nội dung báo cáo A4 và ghi chú Q&A vấn đáp cho [SCRUM-36](https://thqhuong06.atlassian.net/browse/SCRUM-36) / [SCRUM-40](https://thqhuong06.atlassian.net/browse/SCRUM-40) | Nhánh `docs/scrum-44-report-planning-benchmark` | `docs/report/bao-cao-noi-dung.md`, `docs/report/scrum-44-qa-notes.md` |

> **Ghi chú minh bạch về [SCRUM-54](https://thqhuong06.atlassian.net/browse/SCRUM-54):** Subtask `SCRUM-54` (*P0/P1 · Nhịp độ, bữa ăn và khoảng trống trong lịch*) thuộc Story [SCRUM-52](https://thqhuong06.atlassian.net/browse/SCRUM-52) (bản xem thử VietRoute Figma trên PR `#41` đang để trạng thái `Draft` qua buổi báo cáo `22/12/2026`). Trên Jira ticket được gán theo mảng lập lịch, còn phần mã tích hợp trực tiếp trong PR `#41` (`9fa697e`, `38fa0ec`, `605d1c6`) do Trần Hữu Quốc Hướng thực hiện và đang ở trạng thái `In Review` chờ review độc lập. Phần báo cáo dưới đây chỉ dùng bằng chứng đã merge trên `develop` và ghi rõ ranh giới này.

---

## 1. Thiết kế & Cài đặt `DayScheduler` và `TimelineValidator` (`SCRUM-18`)

### 1.1. Mục tiêu và tệp nguồn chính
- **Tệp nguồn:** `backend/app/core/timeline_v2.py` (2.004 dòng), `backend/app/agents/day_scheduler.py` (139 dòng).
- **Vấn đề cần giải quyết:** Ở backend spike v0, hệ thống chưa kiểm tra được lịch có chạy kịp giờ trong ngày hay không, có quay về điểm xuất phát khi chọn khứ hồi hay không, và dễ rơi vào lỗi "nén thời gian tham quan về 0 phút" hoặc tự bịa thời gian di chuyển khi thiếu dữ liệu.

### 1.2. Cấu trúc lịch trình theo ngày (`DayScheduler` & `PlanningAgentV2`)
1. **Khóa khoảng thời lượng tham quan (`rank_and_lock_pois`):**
   - Trước khi lập lịch, mỗi địa điểm (`CatalogPoi`) được xếp hạng theo mức độ khớp sở thích (`interests`) và **khóa cứng** khoảng thời lượng tham quan `visit_minutes_range` trong `poi_registry`. Trong suốt quá trình lập lịch và sửa lịch, không thành phần nào được rút ngắn thời gian tham quan xuống dưới cận dưới `visit_minutes_range.lower` hoặc về `0` phút.
2. **Hệ thống điểm neo bắt buộc (Anchors):**
   - `origin_anchor`: Điểm bắt đầu ở đầu Ngày 1 và điểm kết thúc ở cuối ngày cuối đối với chuyến khứ hồi (`round_trip`).
   - `destination_anchor`: Điểm đến liên vùng khi tới khu vực du lịch và điểm kết thúc ở cuối chuyến một chiều (`one_way`).
   - `stay_area_anchor`: Điểm lưu trú cuối ngày $d$ và đầu ngày $d+1$ phải liên tục (cùng `place_id`, mang `stop_id` riêng theo ngày).
3. **Điểm nghỉ & bữa ăn (`break`):**
   - Mỗi ngày có điểm tham quan phải đạt tối thiểu `min_break_minutes_per_day` (mặc định 60 phút). Điểm `break` gắn `location_ref_stop_id` trỏ tới điểm dừng ngay trước đó và nối bằng chặng `same_location` (`0` phút di chuyển, `0` phút đệm) để không làm sai tổng thời gian hay chi phí di chuyển.
4. **Đồng hồ bảo thủ (Conservative Clock):**
   - Hệ thống luôn dùng **cận trên** của thời lượng di chuyển cộng thời gian đệm (`buffer_minutes`) để tránh lập lịch quá sít sao trên thực tế:
     $$\text{leg.arrival} = \text{leg.departure} + \text{duration\_minutes\_range.upper} + \text{buffer\_minutes}$$
     $$\text{stop.departure} = \text{stop.arrival} + \text{visit\_minutes}$$
5. **Cơ chế tự điều chỉnh `adaptive_trim` (`_select_day_pois_adaptively`):**
   - Khi số điểm tham quan làm vượt khung giờ hoạt động (`day_end`) hoặc vượt trần di chuyển mỗi ngày (`max_daily_travel_minutes`), `DayScheduler` bớt các điểm ưu tiên thấp hơn ở cuối ngày và gắn cảnh báo `POI_TRIMMED_FOR_TIME`.
   - **Bất biến không được phá:** Tuyệt đối không ép `visit_minutes` về `0` hoặc dưới cận dưới, không tự ý tăng số ngày (`len(days) == request.days`), và không tự ý bỏ chặng quay về của chuyến khứ hồi.
6. **Minh bạch chặng thiếu dữ liệu (`route_support="unavailable"`):**
   - Khi phương tiện không có dữ liệu thời gian tin cậy (ví dụ `coach`, `train`, `flight`), chặng đó giữ `route_support="unavailable"`, `duration_minutes_range=None`, và gán `arrival_time=None` cho chặng cùng các điểm phụ thuộc phía sau trong ngày.
   - Hệ thống ghi nhận `UnknownRequirement(code="ROUTE_DURATION_MISSING")` và `WarningV2(code="ROUTE_MODE_UNSUPPORTED")`, **tuyệt đối không gán 0 phút hoặc lấy thời gian ô tô thay thế** (nếu có thời gian ô tô tham khảo chỉ đặt ở `explanations` `E-ROAD-REF`).

### 1.3. Bộ kiểm định độc lập `TimelineValidator` & Tách hai trục `status` / `feasibility`
`TimelineValidator.validate()` (`backend/app/core/timeline_v2.py`) chạy hoàn toàn bằng code xác định, độc lập với cả heuristic lẫn LLM để kiểm tra toàn bộ ràng buộc cứng:
- Khớp số ngày (`DAY_COUNT_MISMATCH`), đủ điểm neo đầu/cuối (`ORIGIN_ANCHOR_MISSING`, `RETURN_ANCHOR_MISSING`, `DESTINATION_ANCHOR_MISSING`) và liên tục lưu trú qua đêm (`STAY_ANCHOR_DISCONTINUITY`).
- Không trùng `stop_id` (`STOP_ID_DUPLICATE`), khóa nguyên vẹn `poi_registry` (`POI_VISIT_RANGE_CHANGED`, `POI_VISIT_DURATION_OUT_OF_RANGE`), đúng giờ mở cửa (`POI_OUTSIDE_OPENING_HOURS`).
- Đủ thời lượng nghỉ tối thiểu (`DAILY_BREAK_MINIMUM_UNMET`), tham chiếu `break` hợp lệ (`BREAK_REFERENCE_INVALID`), chuỗi chặng khớp liên tiếp từng cặp điểm dừng (`LEG_SEQUENCE_INVALID`), đồng hồ bảo thủ khớp từng phút (`CLOCK_OVERLAP_OR_GAP`).
- Không vượt khung giờ ngày (`DAY_WINDOW_EXCEEDED`) và trần di chuyển ngày (`DAILY_TRAVEL_CAP_EXCEEDED`).

Từ kết quả kiểm tra đó, hệ thống **tách bạch 2 trục độc lập**:
- **`status` (`complete` | `partial` | `no_data`):** Phản ánh **mức độ đầy đủ dữ liệu** (ví dụ thiếu thời gian chặng hoặc thiếu giá → `partial`; không có POI có căn cứ → `no_data`).
- **`feasibility` (`feasible` | `unverified` | `infeasible`):** Phản ánh **tính khả thi theo ràng buộc cứng** (có bất kỳ vi phạm nào → `infeasible`; không vi phạm nhưng còn thiếu chứng cứ bắt buộc → `unverified`; đủ dữ liệu và 0 vi phạm → `feasible`).

> Nhờ tách 2 trục, một kết quả `status="complete"` kèm `feasibility="infeasible"` (ví dụ chuyến khứ hồi 1 ngày đi/về hết 660 phút > khung 600 phút) là **kết quả hợp lệ và trung thực**: dữ liệu đã đủ để kết luận chắc chắn chuyến đi bất khả thi, hệ thống trả lý do vi phạm rõ ràng thay vì tự sửa đề bài của người dùng.

---

## 2. Thiết kế & Cài đặt `LLMPlanningAgentV2`, Chống bịa ID & `RepairRequestV2` Invariants (`SCRUM-28`)

### 2.1. Kiến trúc cổng giao tiếp (DI / Adapter / Strategy)
- **Tệp nguồn:** `backend/app/agents/llm_planner_v2.py` (822 dòng), `backend/app/agents/coordinator_v2.py` (1.263 dòng).
- **Dependency Inversion (DIP) & Adapter:** `LLMPlanningAgentV2` cài đặt cổng `LLMPlannerPortV2` và không phụ thuộc trực tiếp vào SDK hay HTTP của Gemini; mọi lệnh gọi model đi qua port `PlanningModelClient`. Nhờ vậy:
  - Khi chạy thật, `TextModelPlanningClient` bọc cổng `TextModel` (`GeminiTextModel`).
  - Khi chạy benchmark có điều tiết tốc độ, `PacedPlanningModelClient` bọc ở ngoài để pacing RPM và xử lý `Retry-After`.
  - Khi chạy test hoặc `dry-run`, tiêm `DryRunPlanningModelClient` hoặc client giả lập mà không sửa bất kỳ dòng logic nghiệp vụ nào.
- **Strategy & Tách biến công bằng (`build_planning_prompts`):** Dùng chung một bundle dữ liệu khóa (`POISelectionBundle`) và tách rạch ròi 3 nhánh dùng LLM:
  - `L` (`single_role_planner`): một vai trò lập lịch tổng quát, tắt RAG, chỉ nhận phản hồi lỗi thô khi sửa.
  - `M0` (`multi_agent_planning_specialist`): `PlanningAgentV2` trong hệ 4 vai trò (`POIAgentV2`, `PlanningAgentV2`, `BudgetAgentV2`, `PlanValidatorV2`), tắt RAG, nhận `repair_hints` có cấu trúc.
  - `M1`: giống `M0`, bật thêm `rag_advisories` từ SQLite FTS5/BM25 (`RAGRetrieverPortV2`).
- **Allowlisting quyền riêng tư (ADR-002 §5):** `build_planning_prompts()` chỉ đưa vào prompt địa danh đã chuẩn hóa (`place_id`, `name`, `province`), ràng buộc số/enum, `poi_registry` đã khóa và thời gian tuyến đã xác minh. Không bao giờ gửi chuỗi truy vấn thô, PII hay ghi chú tự do vào model; mọi trường văn bản phản hồi (`rationale`) phải qua bộ lọc `_is_safe_public_text` và mẫu chặn prompt injection (`_INJECTION_PATTERNS`).

### 2.2. Cơ chế chống bịa dữ liệu (Anti-Hallucination)
`LLMPlanningAgentV2` coi đầu ra của LLM là **đề xuất chưa đáng tin cậy** và kiểm soát theo 3 lớp:
1. **Ép cấu trúc bằng Pydantic strict (`parse_llm_schedule_output`):**
   - Tách khối JSON và kiểm tra theo `LLMScheduleProposal` (`LLMPlannedDay`, `LLMPlannedStop`, `LLMTransitLegProposal`), bắt buộc `day_number` liên tục `1..N`.
2. **Kiểm toán ngữ cảnh khóa (`_audit_proposal`):**
   - Đối chiếu từng `poi_id` và `visit_minutes` với `bundle.poi_registry`, đối chiếu từng `transit_legs` với `allowed_refs` và phương tiện `bundle.transport`.
   - Phát hiện ngay 5 nhóm lỗi bịa/sai cấu trúc: `unknown_poi_ids` (bịa mã POI ngoài danh mục), `out_of_range_dwell_ids` (bịa thời lượng ngoài khoảng khóa), `duplicate_poi_ids` (`DUPLICATE_POI_SCHEDULED`), `day_count_mismatch`, và `invalid_transit_legs` (`INVALID_TRANSIT_LEG`).
3. **Hiện thực hóa & Kiểm định lại (`_materialize_proposal` → `PlanValidatorV2`):**
   - Chỉ nhận danh sách POI và thứ tự đề xuất hợp lệ, giao cho `DayScheduler.schedule_day_plan(..., adaptive_trim=False)` dựng lại toàn bộ đồng hồ và điểm neo bằng code xác định, sau đó chuyển sang `PlanValidatorV2` độc lập chấm điểm và kiểm tra. Tuyệt đối không cho LLM tự chấm "hợp lệ".

### 2.3. Vòng Repair hữu hạn & `RepairRequestV2` Invariants (`CoordinatorPlanServiceV2`)
- **Đồ thị LangGraph hữu hạn (`_build_graph`):**
  ```text
  START → poi_agent → (no_data ? finalize : planning_agent)
  planning_agent → budget_agent → validator → (should_repair ? planning_agent : finalize)
  finalize → END
  ```
- **Trần tài nguyên dùng chung (`ResourceLedgerV2`):** Tối đa **1 lượt đầu + 2 vòng sửa** (`MAX_REPAIR_ROUNDS = 2`), chia sẻ chung trần **32** `external_http_calls`, **5** `model_calls`, **16.000** token và **90 giây** warm deadline trên mỗi request.
- **Yêu cầu sửa có cấu trúc (`RepairRequestV2`):** Khi ứng viên chưa đạt, `CoordinatorPlanServiceV2._build_repair_request()` đóng gói `reason_codes`, `violations`, `missing_cost_ids`, `remaining_budget` và danh sách `allowed_changes` bị giới hạn theo mã lỗi (ví dụ: quá giờ ngày chỉ cho phép `remove_optional_poi`, `reorder_stops`, `adjust_visit_within_range`; bịa POI chỉ cho phép `replace_poi`, `remove_optional_poi`; vượt ngân sách kết hợp gợi ý `repair_hints` từ `BudgetAgentV2`).
- **Chống lặp & Tiêu chí dừng sớm:**
  - `candidate_fingerprint()` tạo chữ ký xác định cho `(modes, stops, legs)`. Nếu vòng sửa sinh lại ứng viên trùng chữ ký hoặc `_made_repair_progress()` thấy không giảm số vi phạm / không cải thiện `travel_minutes_upper` hay `budget_upper_vnd`, Coordinator dừng ngay với lý do `no_progress`.
  - Ứng viên sai nguồn/cấu trúc (`rejected_from_candidates=True`) bị loại hoàn toàn, không dùng làm diagnostic. Ứng viên đúng nguồn nhưng còn vi phạm cứng được lưu riêng vào `best_diagnostic` và xếp hạng theo vector ưu tiên `candidate_priority_key()` *(ít hard violations → ít unknown bắt buộc → khớp sở thích cao → tổng thời gian đi lại nhỏ → nhiều POI hơn → cận trên ngân sách thấp)*.
- **13 bất biến cứng khi sửa (`check_repair_invariants` / `REPAIR_INVARIANT_CODES`):**
  Kiểm tra tự động bảo đảm mọi vòng sửa hoặc phương án dự phòng không bao giờ làm hỏng: (1) số ngày `1..5` (`DAY_COUNT_MISMATCH`), (2–5) đủ điểm neo đầu/cuối/khứ hồi/lưu trú qua đêm (`ORIGIN_ANCHOR_MISSING`, `RETURN_ANCHOR_MISSING`, `DESTINATION_ANCHOR_MISSING`, `STAY_ANCHOR_DISCONTINUITY`), (6) không trùng `stop_id` (`STOP_ID_DUPLICATE`), (7–9) giữ nguyên `poi_registry`, `visit_minutes > 0` trong khoảng khóa và giờ mở cửa (`POI_VISIT_RANGE_CHANGED`, `POI_VISIT_DURATION_OUT_OF_RANGE`, `POI_OUTSIDE_OPENING_HOURS`), (10–13) không chồng lấn/đứt đồng hồ, đúng chuỗi chặng và đủ nghỉ (`CLOCK_OVERLAP_OR_GAP`, `LEG_SEQUENCE_INVALID`, `BREAK_REFERENCE_INVALID`, `DAILY_BREAK_MINIMUM_UNMET`).
- **Cơ chế Fail-Closed (`_build_safe_fallback`):** Nếu hết ngân sách gọi model, JSON từ LLM không parse được, LLM lặp lại cùng lỗi bịa POI qua vòng sửa (`stalled_hallucination`), hoặc vẫn còn lỗi cấu trúc ở vòng sửa cuối (`remaining_budget.repair_rounds <= 1`), `LLMPlanningAgentV2` chuyển sang phương án `best-safe` dựng bởi `DayScheduler(adaptive_trim=True)` trên `poi_registry` đã khóa (có ưu tiên lọc POI rẻ hơn khi gặp `BUDGET_EXCEEDED`), chạy lại `check_repair_invariants()` trước khi trả ra và gắn cảnh báo `LLM_FALLBACK_BEST_SAFE` / `LLM_OUTPUT_INVALID_FALLBACK`.

---

## 3. Trả lời trực diện 4 câu hỏi cốt lõi Chương 00 (góc nhìn Planning / Validator)

1. **Tại sao chọn kiến trúc tách 3 lớp / DI này?**
   - Tách rạch ròi lớp điều phối & agent (`agents/`), lớp quy tắc nghiệp vụ & kiểm định (`core/timeline_v2.py`, `core/validator_v2.py`) và lớp gọi model/provider bên ngoài (`adapters/`, `PlanningModelClient`). Nhờ đó logic tính giờ, kiểm tra điểm neo và chống bịa dữ liệu không dính vào API của Gemini hay FastAPI; đổi model hoặc viết test mô phỏng đều chỉ cần thay adapter.
2. **Tại sao cần `PlanValidator` độc lập, tách `status` với `feasibility` & giới hạn tối đa 2 vòng repair?**
   - LLM giỏi gợi ý ngữ nghĩa và sắp xếp theo sở thích, nhưng rất dễ tính nhầm phút, quên chặng quay về hoặc bịa mã POI khi thiếu thông tin. Nếu để chính LLM tự xác nhận lịch hợp lệ thì không thể kiểm chứng an toàn. Tách `PlanValidator` bằng code xác định giúp khóa chặt 0 vi phạm cứng; tách `status` với `feasibility` giúp người dùng biết rõ *lịch bất khả thi do vượt giờ/ngân sách* khác với *thiếu dữ liệu để kết luận*; còn giới hạn tối đa 2 vòng repair cùng fingerprint giúp tránh vòng lặp vô hạn làm cạn quota miễn phí và vượt quá 90 giây chờ.
3. **Đánh đổi (Trade-off) là gì?**
   - **Lợi ích:** Chặn được toàn bộ đề xuất bịa ID/sai giờ trước khi hiển thị (`0` vi phạm cứng trên `90` lượt có lịch) và cô lập lỗi model để hệ thống tự hạ cấp an toàn về `DayScheduler`.
   - **Chi phí phải trả:** Tăng độ trễ từ vài mili-giây (`3 ms` ở nhánh quy tắc `H`) lên trung vị `8,8–9,0 giây` (khi gọi Gemini có điều tiết RPM), tiêu tốn `101` lượt gọi model / `138.804` token cho 108 lượt LLM trong đợt benchmark, và đòi hỏi thêm công sức viết trace/test kiểm chứng giữa các vòng phối hợp.
4. **Làm sao dễ mở rộng, kiểm thử và bảo trì?**
   - Mọi port (`PlanningModelClient`, `LLMPlannerPortV2`, `RAGRetrieverPortV2`) đều có thể tiêm bản giả lập (`DryRunPlanningModelClient`) để chạy toàn bộ 120 lượt kiểm thử pipeline mà không tốn một đồng quota nào.
   - Khi nhóm mở rộng giao diện ở Sprint 4 như tích hợp Bản đồ 2D + Đồng hồ Hành trình (`SCRUM-49`), lớp frontend chỉ đọc đúng hợp đồng `days[]`, `stops[]`, `legs[]` từ `/api/v2` mà không cần sửa `DayScheduler`, `TimelineValidator` hay `LLMPlanningAgentV2`.

---

## 4. Kiểm thử tự động của phân hệ (kết quả chạy thực tế)

Toàn bộ kiểm thử được chạy trực tiếp trên nhánh `develop` (`9b6bf59`) ngày `14/12/2026`: `ruff check app tests` sạch lỗi, tổng suite backend đạt **204/204 passed**, trong đó 4 bộ test trực tiếp của phân hệ đạt **50/50 passed**:

| Bộ kiểm thử | Số test | Trạng thái | Phạm vi kiểm chứng chính |
| --- | ---: | --- | --- |
| `backend/tests/unit/test_timeline_v2.py` | 9 | Passed | Điểm neo `round_trip` / `one_way` / `stay_area`, đồng hồ bảo thủ, `adaptive_trim` không ép `visit_minutes=0`, minh bạch thiếu dữ liệu `coach`, các mã lỗi của `TimelineValidator` |
| `backend/tests/unit/test_llm_planner_v2.py` | 27 | Passed | Parse JSON từ LLM, bắt `POI_NOT_IN_CONTEXT` & `INVALID_TRANSIT_LEG`, chống prompt injection `C-11`, bảo toàn 13 bất biến `check_repair_invariants`, fallback `best-safe`, kiểm `TimelineOracle` 12 ca |
| `backend/tests/unit/test_benchmark_cli_v2.py` | 8 | Passed | Kiểm tra SHA-256 `verify_locked_manifest`, `PacedPlanningModelClient` (RPM & `RetryInfo`), tạm dừng/tiếp tục checkpoint JSONL (`--resume`), xuất phiếu rubric ẩn danh và `timeline_analyzer` |
| `backend/tests/unit/test_sprint3_guardrails_eval.py` | 6 | Passed | Giới hạn ngân sách HTTP/token/model, admission control (`429`), giữ cấu trúc `EvaluationRunnerV2` và tách dữ liệu benchmark |

---

## 5. Phân tích Kết quả Benchmark 120 lượt (`H` / `L` / `M0` / `M1`) — Timeline & Repair Loop (`SCRUM-41` + `SCRUM-32`)

### 5.1. Kiến trúc Benchmark CLI & Đồng bộ chống Confound (`v1.1-s4-unconfounded`)
Theo `docs/evaluation/protocol-v1.md` và `SCRUM-41` (PR `#30`, commit `1e4cbec` / merge `8e2221d`):
- **Khóa dữ liệu đầu vào:** 8/8 tệp fixture (`cases_v1`, `places.json`, `pois.json`, `routes.json`, `prices.json`, `oracles.json`, `corpus_gold.json`, `manifest.json`) được kiểm tra SHA-256 trước khi chạy qua lệnh `python -m app.eval.benchmark_cli verify-manifest`.
- **Loại bỏ confound giữa các nhánh:** Đồng nhất `max_repair_rounds = 2` cho cả 4 cấu hình (`H`, `L`, `M0`, `M1`); khóa tham số sinh `temperature=0.2`, `top_p=1.0`, `maxOutputTokens=2048`; tách rạch ròi biến độc lập `L` (1 vai trò) vs `M0` (4 vai trò, RAG tắt) vs `M1` (`M0` + RAG).
- **Chống thiên lệch thứ tự & bảo vệ quota Free Tier:** Lịch chạy 120 lượt (`H × 12` + `L × 36` + `M0 × 36` + `M1 × 36`) được xen kẽ theo `build_interleaved_schedule`; `PacedPlanningModelClient` tự điều tiết nhịp gọi (`--rpm 8`), xử lý `Retry-After` và ghi checkpoint từng lượt ra tệp `runs.jsonl` để có thể dừng an toàn khi chạm giới hạn ngày (`BenchmarkPauseSignal`) và chạy tiếp bằng `--resume`.
- **Giải mù & Phân tích Timeline:** `rubric_export.py` xuất bộ 40 phiếu chấm `0..4` ẩn tên cấu hình cho Quang Huy & Thu An; `timeline_analyzer.py` và `timeline_oracle_v1.py` đối chiếu toàn bộ lịch sinh ra theo Oracle của 12 ca `C-01..C-12`.

### 5.2. Tổng hợp kết quả thực nghiệm đợt chạy Live (`10/12/2026`)
Số liệu dưới đây trích từ đợt chạy chính thức bằng Gemini 3.5 Flash-Lite ngày **10/12/2026** trên manifest `v1.1-s4-unconfounded` (commit `e6e6876`, bàn giao tại `docs/evaluation/sprint4-benchmark-results.md` — PR `#37` / `8dcca61`, SHA-256 tệp `runs.jsonl`: `a2ef38c90b0b5cdc653d1c3e6b2d7898b4f35c69ef8070766016c0f8e305779b`):

| Cấu hình | Tổng lượt | Lịch khả thi trên 4 ca đủ dữ liệu (`C-01/02/03/12`) | Trung vị / Tối đa HTTP 200 | Tổng lượt gọi Gemini | Ghi chú vận hành |
| --- | ---: | ---: | --- | ---: | --- |
| `H` · Quy tắc xác định | 12 | 4/4 (100%) | 3 ms / 6 ms | 0 | Deterministic, không gọi model |
| `L` · Gemini một vai trò | 36 | 12/12 (100%) | 8,817 s / 17,317 s | 33 | RAG tắt, nhận lỗi thô |
| `M0` · Multi-Agent (4 vai trò) | 36 | 12/12 (100%) | 9,004 s / 27,026 s | 35 | RAG tắt; **1 lượt** dùng lịch dự phòng `best-safe` |
| `M1` · Multi-Agent + RAG | 36 | 12/12 (100%) | 8,975 s / 17,945 s | 33 | Bật SQLite FTS5/BM25 (`rag_advisories`) |

### 5.3. Phân tích chuyên sâu về Timeline, Repair Loop & Tài nguyên
1. **Oracle nghiệp vụ & giữ đủ ca lỗi (`120/120`):**
   - Toàn bộ 120 lượt khớp đúng phân loại kỳ vọng theo Oracle, bao gồm **80/80 lượt ca ngoại lệ (`C-04..C-11`)**.
   - Đúng nguyên tắc trung thực dữ liệu (`protocol-v1.md §1`), đợt chạy giữ lại đủ **90 lượt HTTP 200** và **30 phản hồi lỗi theo kịch bản** (`10` lượt `422` từ `C-07`, `10` lượt `503` từ `C-08`, `10` lượt `504` từ `C-09`), không lọc bỏ để làm đẹp tỷ lệ thành công.
2. **Timeline Oracle & Hard Safety Gate (`90/90`, `0` vi phạm):**
   - Trên toàn bộ **90 lượt HTTP 200** có lịch để kiểm tra, `verify_timeline_oracle_response` đạt **90/90 (100%)**, không có bất kỳ vi phạm ràng buộc cứng nào lọt ra kết quả trả về (giữ nguyên số ngày, đủ điểm neo khứ hồi/một chiều, không rút thời lượng tham quan về `0`, không bịa giờ cho chặng `coach` ở `C-10`, không lọt ID giả ở `C-11`).
3. **Vai trò thực tế của Validator & Repair Loop (chặn `41/111` đề xuất thô):**
   - Bộ kiểm định độc lập đã phát hiện và chặn **41 trong tổng số 111 đề xuất thô** vi phạm ràng buộc trước khi trả cho người dùng, buộc hệ thống kích hoạt vòng sửa hoặc trả chẩn đoán `infeasible`/`unverified` trung thực.
   - Chỉ có **1 lượt ở `M0`** cần sử dụng lịch dự phòng `best-safe`, cho thấy các nhánh LLM sửa theo phản hồi có cấu trúc ổn định và vẫn được bảo vệ ở tầng cuối khi chạm giới hạn.
4. **Chi phí tài nguyên & Độ trễ (nằm gọn trong trần thiết kế):**
   - Toàn bộ đợt chạy tiêu thụ **101 lượt gọi model** và **138.804 token** (gồm cả các vòng repair).
   - Mức cao nhất ghi nhận trong một lượt bất kỳ là **4 lần gọi model** (dưới trần `5`), **3.914 token** (dưới trần `16.000`) và **2 vòng repair** (đúng trần `2`).
   - Độ trễ trung vị của `L` (`8,817s`), `M0` (`9,004s`) và `M1` (`8,975s`) chênh nhau không đáng kể (~`0,2s`), phần lớn thời gian nằm ở độ trễ phản hồi API Gemini và khoảng nghỉ điều tiết `--rpm 8`. Trong khi đó, nhánh quy tắc `H` đạt trung vị `3 ms` (nhanh hơn khoảng 3.000 lần).

### 5.4. Đối chiếu trung thực & Giới hạn cần công bố
- **Về mặt kỹ thuật (Hard Constraints & Feasibility):** Cả 4 cấu hình (`H`, `L`, `M0`, `M1`) đều đạt 100% khả thi trên 4 ca đủ dữ liệu (`C-01`, `C-02`, `C-03`, `C-12`) và 0 vi phạm ràng buộc cứng. Do đó, **không thể dựa riêng vào tỷ lệ khả thi kỹ thuật để kết luận Multi-Agent hơn Heuristic hay Single-LLM**.
- **Về mặt chất lượng cảm nhận (Rubric 0–4 — Đang chờ điểm):** Theo `protocol-v1.md §6`, `M0` chỉ được coi là có lợi thế chất lượng so với `H`/`L` nếu điểm trung bình Rubric cao hơn **ít nhất +0,5 điểm**, và `M1` chỉ chứng minh lợi ích RAG so với `M0` nếu cao hơn **ít nhất +0,25 điểm**. Hiện tại 2 bộ 40 phiếu ẩn nhãn đã bàn giao cho Quang Huy và Thu An nhưng **chưa có bảng điểm tổng hợp**, nên báo cáo **chưa đưa ra kết luận hơn/kém về độ hữu ích** giữa các cấu hình và giữ nguyên bảng chờ bổ sung sau:

| Cấu hình | Điểm trung bình Rubric (0–4) — Rater 1 (Quang Huy) | Điểm trung bình Rubric (0–4) — Rater 2 (Thu An) | Điểm thống nhất |
| --- | --- | --- | --- |
| `H` · Quy tắc | *Chờ bổ sung từ bảng chấm* | *Chờ bổ sung từ bảng chấm* | *Chờ tổng hợp* |
| `L` · Gemini một vai trò | *Chờ bổ sung từ bảng chấm* | *Chờ bổ sung từ bảng chấm* | *Chờ tổng hợp* |
| `M0` · Multi-Agent | *Chờ bổ sung từ bảng chấm* | *Chờ bổ sung từ bảng chấm* | *Chờ tổng hợp* |
| `M1` · Multi-Agent + RAG | *Chờ bổ sung từ bảng chấm* | *Chờ bổ sung từ bảng chấm* | *Chờ tổng hợp* |

- **Tách bạch với kiểm thử Live Smoke ngoài Benchmark:** Ví dụ smoke local chuyến Hà Nội ↔ Ninh Bình (3 ngày, 2 người, ngân sách 7 triệu → lịch `2–3–2` điểm, dự toán `2,83–5,42` triệu đồng) chỉ dùng minh họa hành vi thực tế khi demo (`SCRUM-36` / `SCRUM-40`), **tuyệt đối không gộp vào mẫu số 120 lượt benchmark** để giữ tính trung thực khoa học.
