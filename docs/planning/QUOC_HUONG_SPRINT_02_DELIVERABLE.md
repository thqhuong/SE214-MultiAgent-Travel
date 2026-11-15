# Bàn giao Sprint 2 — Trần Hữu Quốc Hướng (MSSV: 24520644)

> **Issue liên kết:** GitHub Issue `#9` (`[S2][Backend] Coordinator/LangGraph v2, PlanValidator chung, sổ tài nguyên và vòng sửa hữu hạn`) · Jira `SCRUM-22`, `SCRUM-23`  
> **Vai trò:** Trưởng nhóm, Backend — Coordinator/LangGraph v2, `PlanValidatorV2` chung, `ResourceLedgerV2` và điều phối tích hợp E2E Sprint 2.

---

## 1. Tổng quan kiến trúc & Luồng điều phối LangGraph v2

Luồng **`CoordinatorPlanServiceV2`** tại [`backend/app/agents/coordinator_v2.py`](../../backend/app/agents/coordinator_v2.py) và bộ kiểm độc lập **`PlanValidatorV2`** tại [`backend/app/core/validator_v2.py`](../../backend/app/core/validator_v2.py) kết nối đầy đủ các module của Sprint 2 (`FixtureCatalog`, `TimelineScheduler`, `BudgetCalculator`) thành đồ thị trạng thái hữu hạn (`StateGraph`) phục vụ trực tiếp endpoint `POST /api/v2/plans`.

```mermaid
flowchart LR
    START(["START"]) --> POI["poi_agent<br/>(POIAgentV2)"]
    POI -->|"status == no_data<br/>(0 POIs)"| FIN["finalize<br/>(PlanResponseV2)"]
    POI -->|"has ranked POIs<br/>& locked ranges"| PLAN["planning_agent<br/>(TimelineScheduler)"]
    PLAN --> BUDGET["budget_agent<br/>(BudgetAgentV2)"]
    BUDGET --> VAL["validator<br/>(PlanValidatorV2)"]
    VAL -->|"should_repair == True<br/>(attempt <= 2 & progress)"| PLAN
    VAL -->|"accepted / no_progress /<br/>repair_limit / resource_limit"| FIN
    FIN --> END_NODE(["END"])
```

### Quy tắc bất biến và vòng sửa hữu hạn (Bounded Repair)
1. **Tối đa 2 vòng sửa (`1 initial + 2 repair`):**
   - `attempt = 0` (`CP-1`): lập lịch với danh sách POI đã xếp hạng và khóa khoảng thời gian tham quan (`poi_registry`).
   - `attempt = 1` (`CP-2` — Repair Round 1): nếu vi phạm `BUDGET_EXCEEDED`, giảm mật độ POI mỗi ngày về 1 POI/ngày; nếu vi phạm `DAY_WINDOW_EXCEEDED` hoặc `DAILY_TRAVEL_CAP_EXCEEDED`, bật `adaptive_trim` để cắt điểm tham quan tùy chọn cuối ngày mà không ép thời lượng tham quan về `0`.
   - `attempt = 2` (`CP-3` — Repair Round 2): ưu tiên thay thế các POI có phí vé cao bằng các POI miễn phí/thấp hơn hoặc thời lượng ngắn hơn trong `poi_registry` đã khóa.
2. **Dừng sớm chống lặp vô hạn (`termination_reason`):**
   - `accepted`: đạt `0` vi phạm cứng (`feasibility` là `feasible` hoặc `unverified`).
   - `no_progress`: fingerprint phương án trùng lặp hoặc không cải thiện số vi phạm / mức vượt ngưỡng so với vòng trước.
   - `repair_limit`: đã hết 2 vòng sửa tối đa.
   - `resource_limit`: chạm ngưỡng `ResourceLedgerV2` (`external_http_calls`, `model_calls`, `total_tokens`, `warm_deadline_seconds`).
   - `no_data`: điểm đến không có POI trong nguồn dữ liệu (`days = []`).
3. **Kiểm độc lập (`PlanValidatorV2`):**
   - Loại bỏ khỏi tập ứng viên (`rejected_from_candidates = True`) bất kỳ phương án nào vi phạm cấu trúc: tự bịa POI ngoài `poi_registry` (`POI_NOT_IN_CONTEXT`), tự sửa khoảng thời gian tham quan đã khóa (`POI_VISIT_RANGE_CHANGED`), tự đổi phương tiện người dùng đã chọn (`TRANSPORT_MODE_CHANGED`), tham chiếu nguồn/giả định chưa đăng ký (`UNREGISTERED_SOURCE_REF`, `UNREGISTERED_ASSUMPTION_REF`), hoặc sai lệch số học chi phí (`COST_ARITHMETIC_MISMATCH`).

---

## 2. Danh mục file bàn giao

| File | Mô tả |
| --- | --- |
| [`backend/app/core/validator_v2.py`](../../backend/app/core/validator_v2.py) | `PlanValidatorV2` và `PlanValidationOutcome`: kiểm độc lập timeline, bảng kê chi phí 6 hạng mục nghĩa vụ bắt buộc, nguồn/giả định và tính toàn vẹn tham chiếu. |
| [`backend/app/agents/coordinator_v2.py`](../../backend/app/agents/coordinator_v2.py) | `ResourceLedgerV2`, `POIAgentV2`, `BudgetAgentV2`, `CoordinatorPlanServiceV2` (LangGraph `StateGraph`), `candidate_fingerprint`, `candidate_priority_key`. |
| [`backend/app/agents/planning_graph.py`](../../backend/app/agents/planning_graph.py) | Re-export `CoordinatorPlanServiceV2` cùng các thành phần v2, giữ tương thích ngược với `PlanService` v1. |
| [`backend/app/agents/draft_plan_v2.py`](../../backend/app/agents/draft_plan_v2.py) | Dọn sạch các hàm private dư thừa theo nhận xét review PR `#19`, ủy quyền chọn phương tiện cho `timeline_v2.py`. |
| [`backend/app/models/contracts_v2.py`](../../backend/app/models/contracts_v2.py) | Bổ sung các model nội bộ Coordinator/Validator (`AllowedChange`, `RemainingBudget`, `RepairRequestV2`, `CandidatePlanV2`). |
| [`backend/app/main.py`](../../backend/app/main.py) | Mặc định gắn `CoordinatorPlanServiceV2(catalog_v2)` cho `/api/v2/plans`. |
| [`backend/tests/unit/test_coordinator_v2.py`](../../backend/tests/unit/test_coordinator_v2.py) | Bộ unit/integration test kiểm chứng 3 kịch bản trọng tâm (`TC-09-01`, `TC-09-02`, `TC-09-03`), khôi phục qua repair (`CP-2`), giới hạn tài nguyên và chống giả mạo (`PlanValidatorV2`). |
| [`backend/examples/v2/coordinator_examples_v2.json`](../../backend/examples/v2/coordinator_examples_v2.json) | Snapshot JSON đầu ra chuẩn của 3 kịch bản `TC-09-01`, `TC-09-02`, `TC-09-03`. |

---

## 3. Ba kịch bản kiểm thử trọng tâm (Issue `#9` / `SCRUM-22` & `SCRUM-23`)

| Mã ca | Kịch bản | Đầu vào chính | Kết quả thực tế (`CoordinatorPlanServiceV2`) |
| --- | --- | --- | --- |
| **`TC-09-01`** | Chuyến hợp lệ 2 ngày 2 người Hà Nội ↔ Ninh Bình | `days=2, travelers=2, round_trip, car+motorbike, budget_vnd=5_000_000` | `status="complete"`, `feasibility="feasible"`, `candidate_id="CP-1"`, `repair_rounds=0`, `termination_reason="accepted"`, `total_range_vnd=2.660.000đ` (`within_budget=True`), `violations=[]`, `unknowns=[]`. |
| **`TC-09-02`** | Chuyến bất khả thi ngân sách / khung giờ sau vòng sửa hữu hạn | `budget_vnd=1_000_000` (hoặc `days=1, max_daily_travel_minutes=120`) | `status="complete"`, `feasibility="infeasible"`, `repair_rounds=2`, `termination_reason="repair_limit"`, ghi nhận `BUDGET_EXCEEDED` (hoặc `DAILY_TRAVEL_CAP_EXCEEDED`), **giữ nguyên ràng buộc cứng** (`origin_anchor`, `return_anchor`, `visit_minutes >= 60`, nghỉ `>= 60` phút, đủ 6 khoản chi phí bắt buộc). |
| **`TC-09-03`** | Chuyến thiếu dữ liệu giá / thời gian tuyến / không có POI | Thiếu giá `stay`, hoặc `intercity="coach"`, hoặc điểm đến `Hội An` | `status="partial"` + `feasibility="unverified"` (`total_range_vnd=null`, `known_subtotal=2.160.000đ`, `unknowns=["COST_QUOTES_MISSING"]` hoặc `["ROUTE_DURATION_MISSING"]`); với Hội An trả `status="no_data"`, `days=[]`, `termination_reason="no_data"`. |

---

## 4. Cách chạy kiểm chứng

```powershell
cd project/backend
.\.venv\Scripts\python.exe -m ruff check app tests
.\.venv\Scripts\python.exe -m pytest -q
```

- **Kết quả kiểm thử:** `69 passed` (gồm 7 test mới trong `tests/unit/test_coordinator_v2.py` và 62 test hiện hữu), `ruff check` đạt 0 lỗi.

