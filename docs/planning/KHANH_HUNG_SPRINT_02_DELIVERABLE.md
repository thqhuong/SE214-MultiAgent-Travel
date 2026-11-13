# Báo cáo Bàn giao Sprint 2 — Trần Lê Khánh Hưng (Backend)

> **Mã công việc**: `Backend` / Issue #12 — **Tính chi phí chuyến đi**  
> **Người thực hiện**: Trần Lê Khánh Hưng (`@by-hung` – MSSV: `24520629`)  
> **Nhánh phát triển**: `feat/12-trip-cost-calculator` (tách từ `origin/develop`)  
> **Gói bàn giao**: Module tính chi phí nhóm `BudgetCalculator`, danh mục giá mẫu `FixtureCostCatalog`, tích hợp dịch vụ kế hoạch `DraftPlanService`, bộ ca kiểm thử tự động `test_budget_v2.py` và tệp ví dụ JSON `budget_examples_v2.json`  
> **Thời điểm hoàn thành**: 02/11/2026 (Đúng hạn Sprint 2: 28/10 – 03/11/2026)

---

## 1. Tóm tắt kết quả thực hiện trong Sprint 2

Căn cứ theo bản giao việc cá nhân `SPRINT_02_Khanh_Hung.docx` và các đặc tả kỹ thuật chuẩn (`docs/srs/trip-domain-v1.md`, `docs/architecture/api-contract-v1.md`), thành viên **Trần Lê Khánh Hưng** đã hoàn thành toàn diện Issue #12 với các kết quả cụ thể:

1. **Bộ máy tính toán chi phí chuyến đi (`backend/app/core/budget_v2.py`)**:
   - Hiện thực lớp `BudgetCalculator` xử lý độc lập mọi loại chi phí cho cả nhóm theo đầy đủ 7 hạng mục bắt buộc: `C-OUT` (liên vùng đi), `C-RETURN` (liên vùng về), `C-LOCAL` (nội vùng), `C-STAY` (lưu trú), `C-FOOD` (ăn uống), `C-ACTIVITY` (vé tham quan), `C-OTHER` (chi phí khác).
   - Tự động liên kết `basis_refs` tới đúng ID của các chặng (`leg_id`) và điểm dừng (`stop_id`) thực tế từ hành trình.
   - Tính toán cơ sở số lượng `QuantityBasis` chuẩn xác bằng công thức:
     - $\text{room\_count} = \lceil \text{travelers} / \text{cost\_preferences.room\_people} \rceil$.
     - $\text{nights} = \max(0, \text{days} - 1)$ (chuyến 1 ngày có 0 đêm, chi phí lưu trú tự động chuyển sang `not_applicable` với giá trị 0đ).
     - $\text{person\_meals} = \text{travelers} \times \text{days} \times \text{cost\_preferences.meals\_per\_person\_per\_day}$.
   - Áp dụng số học chính xác bằng kiểu `Decimal` và làm tròn lên (`ROUND_CEILING`) cho từng cận VND, tuyệt đối không dùng số học làm tròn xấp xỉ của LLM.

2. **Dữ liệu bảng giá mẫu (`backend/app/data/dev_fixture/prices.json`)**:
   - Cung cấp lớp tra cứu `FixtureCostCatalog` đọc từ tệp dữ liệu mẫu có gắn nhãn nguồn kiểm chứng `S-FX-PRICE` (`provider="dev-fixture"`, `provenance_mode="snapshot"`).
   - Định mức giá đầy đủ cho tất cả các địa danh mẫu trong hệ thống (Hà Nội, Ninh Bình, Cần Thơ, TP.HCM, Đà Nẵng, Hải Châu, Sơn Trà, Hội An, Hòa Bình), bao gồm đơn giá đi lại theo chặng/trọn gói, giá phòng khách sạn, định mức suất ăn và giá vé từng POI (kèm các POI miễn phí 0đ).

3. **Chính sách đánh giá ngân sách bảo thủ & Nguyên tắc "Missing $\ne$ 0"**:
   - Khoản chưa rõ giá được đánh dấu `evidence_level="unavailable"` và `amount_range_vnd = None`, được liệt kê trong `missing_cost_ids`, đồng thời `total_range_vnd = None` và `manifest_complete = False` — **tuyệt đối không coi là miễn phí (0đ)**.
   - Khoản thực sự miễn phí (`amount = {0, 0}`) được phân biệt rõ ràng với trạng thái `not_applicable` (chuyến một chiều hoặc đi bộ).
   - So sánh ngân sách theo đúng 4 quy tắc nghiêm ngặt:
     1. Tổng cận dưới đã biết vượt ngân sách $\rightarrow$ Báo vi phạm `BUDGET_EXCEEDED` ngay cả khi còn khoản thiếu giá.
     2. Còn khoản thiếu giá và cận dưới chưa vượt $\rightarrow$ Giữ `within_budget = None` và cảnh báo `PRICE_DATA_UNAVAILABLE`.
     3. Đủ giá và cận trên $\le$ ngân sách $\rightarrow$ `within_budget = True`.
     4. Đủ giá nhưng cận trên vượt ngân sách $\rightarrow$ `within_budget = False` (báo vi phạm theo chính sách bảo thủ).

4. **Tích hợp trong suốt với backend `/api/v2` (`backend/app/agents/draft_plan_v2.py`)**:
   - Nâng cấp `DraftPlanService` nhận tham số tùy chọn `cost_catalog`. Khi không truyền catalog (mặc định), hệ thống giữ nguyên 100% snapshot ban đầu của Issue #11, bảo toàn tất cả các test hiện có.
   - Khi truyền `FixtureCostCatalog()`, hệ thống tự động sinh bảng kê chi phí hoàn chỉnh cho toàn bộ chuyến đi.

---

## 2. Bảng tính tay chi tiết (Manual Calculations & Verifications)

Bảng dưới đây trình bày kết quả tính tay chi tiết đối chiếu với kết quả trả về từ `BudgetCalculator`:

### Tình huống 1: 2 người đi 2 ngày Hà Nội – Ninh Bình (Ngân sách 3.000.000đ)
- **Thông số**: Khứ hồi, `days = 2`, `travelers = 2`, `budget_vnd = 3.000.000đ`, phương tiện ô tô liên vùng + xe máy nội vùng, `room_people = 2`, `meals_per_day = 3`.
- **Cơ sở số lượng**: $\text{room\_count} = \lceil 2 / 2 \rceil = 1$ phòng; $\text{nights} = 2 - 1 = 1$ đêm; $\text{person\_meals} = 2 \times 2 \times 3 = 12$ suất ăn.

| Hạng mục | Mã khoản | Số lượng & Đơn vị | Đơn giá mẫu (VND) | Thành tiền tính tay (VND) | Trạng thái chứng cứ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Liên vùng chiều đi | `C-OUT` | 1 group_leg | 300.000 | 300.000 | `estimate` |
| Liên vùng chiều về | `C-RETURN` | 1 group_leg | 300.000 | 300.000 | `estimate` |
| Đi lại nội vùng | `C-LOCAL` | 1 group_trip | 0 (gộp xe máy) | 0 | `not_applicable` |
| Lưu trú (khách sạn) | `C-STAY` | 1 phòng × 1 đêm = 1 room_night | 500.000 | 500.000 | `estimate` |
| Ăn uống cả nhóm | `C-FOOD` | 12 person_meal | 80.000 | 960.000 | `estimate` |
| Vé tham quan POI | `C-ACTIVITY` | 2 người × 2 POI = 4 person_visit | 100.000 | 400.000 | `estimate` |
| Chi phí khác | `C-OTHER` | 0 group_trip | — | 0 | `not_applicable` |
| **Tổng dự toán chuyến đi** | — | **Đủ bảng kê (7/7 khoản)** | — | **2.460.000** | **`within_budget = True`** |

*Kết luận*: $2.460.000 \le 3.000.000$ VND $\rightarrow$ Kết quả đạt trong ngân sách, không phát sinh vi phạm.

---

### Tình huống 2: Giữ các khoản trên nhưng giảm ngân sách xuống 1.000.000đ
- **Thông số**: Giữ nguyên toàn bộ lịch trình và đơn giá của Tình huống 1, chỉ thay đổi `budget_vnd = 1.000.000đ`.
- **Kết quả tính toán**:
  - `total_range_vnd`: `{"lower": 2460000, "upper": 2460000}`.
  - `manifest_complete`: `True`.
  - `within_budget`: `False`.
  - `violations`: `[{"code": "BUDGET_EXCEEDED", "observed": {"total_upper_vnd": 2460000}, "limit": {"budget_vnd": 1000000}}]`.
  - **Bảo toàn ràng buộc**: Tất cả các khoản `C-STAY` (500.000đ) và `C-FOOD` (960.000đ) vẫn giữ nguyên đầy đủ số lượng và thành tiền, hệ thống **không tự ý cắt xén khoản ăn hoặc giảm số phòng** để ép tổng tiền nhỏ hơn ngân sách.

---

### Tình huống 3: Bỏ thông tin giá nghỉ trong ví dụ đầu tiên
- **Thông số**: Ngân sách 3.000.000đ, nhưng danh mục giá không có thông tin cho khách sạn tại Ninh Bình (`stay` unavailable).
- **Kết quả tính toán**:
  - Khoản `C-STAY`: `quantity = 1.0`, `evidence_level = "unavailable"`, `amount_range_vnd = None` (**không ghi bằng 0đ**).
  - Khoản đã biết: $300.000 + 300.000 + 0 + 960.000 + 400.000 + 0 = 1.960.000$ VND.
  - `known_subtotal_range_vnd`: `{"lower": 1960000, "upper": 1960000}`.
  - `total_range_vnd`: `None` (chưa thể kết luận tổng chuyến đi).
  - `manifest_complete`: `False`.
  - `missing_cost_ids`: `["C-STAY"]`.
  - `within_budget`: `None` (vì $1.960.000 \le 3.000.000$đ nhưng chưa rõ tiền phòng nên chưa thể kết luận có vượt hay không).
  - `warnings`: Mã `PRICE_DATA_UNAVAILABLE` liệt kê `["C-STAY"]`.

---

### Tình huống mở rộng: Chuyến đi một chiều 5 ngày 4 người TP.HCM – Cần Thơ (Scenario C-03 / S-01)
- **Thông số**: `trip_type = "one_way"`, `days = 5`, `travelers = 4`, `budget_vnd = 15.000.000đ`, `room_people = 2`, `meals_per_day = 3`. Giá người dùng nhập: phòng 800.000đ/đêm, ăn uống 100.000đ/bữa.
- **Cơ sở số lượng**:
  - $\text{room\_count} = \lceil 4 / 2 \rceil = 2$ phòng.
  - $\text{nights} = 5 - 1 = 4$ đêm $\rightarrow \text{stay\_quantity} = 2 \times 4 = 8$ room_night.
  - $\text{person\_meals} = 4 \times 5 \times 3 = 60$ person_meal.
  - Chuyến một chiều: `C-RETURN` là `not_applicable` (0đ).
  - 10 chặng ô tô nội vùng $\times 30.000$đ = 300.000đ.
  - 2 điểm tham quan có phí $\times 4$ người $\times 100.000$đ = 800.000đ (các điểm còn lại miễn phí 0đ có chứng cứ).
- **Tổng chi phí**:
  $$\text{Tổng} = 500.000 + 0 + 300.000 + (8 \times 800.000) + (60 \times 100.000) + 800.000 + 0 = 14.000.000 \text{ VND}$$
- **Đánh giá**: $14.000.000 \le 15.000.000$ VND $\rightarrow$ `within_budget = True`, khớp chính xác tuyệt đối với Oracle lý thuyết trong `docs/evaluation/cases-v1.md`.

---

## 3. Danh sách tệp bàn giao

| Đường dẫn file | Thao tác | Mục đích & Nội dung |
| :--- | :---: | :--- |
| `backend/app/core/budget_v2.py` | Tạo mới | Bộ máy tính toán chi phí `BudgetCalculator`, giao diện `CostCatalog`, lớp dữ liệu `FixtureCostCatalog` |
| `backend/app/data/dev_fixture/prices.json` | Tạo mới | Bảng giá mẫu snapshot cho các tuyến liên vùng, nội vùng, lưu trú, ăn uống và POIs |
| `backend/app/agents/draft_plan_v2.py` | Cập nhật | Tích hợp `BudgetCalculator` vào `DraftPlanService`, hỗ trợ `cost_catalog` và `max_pois_per_day` |
| `backend/tests/unit/test_budget_v2.py` | Tạo mới | 8 ca kiểm thử đơn vị & tích hợp bao quát toàn diện các tình huống trong file Word và ca biên |
| `backend/examples/v2/budget_examples_v2.json` | Tạo mới | Dữ liệu JSON mẫu đầu ra của 3 tình huống tự kiểm phục vụ các thành viên khác tích hợp |
| `backend/examples/v2/README.md` | Cập nhật | Tài liệu hướng dẫn sử dụng và phối hợp cho Quốc Hướng (#9) và Quang Huy (#13) |
| `docs/planning/KHANH_HUNG_SPRINT_02_DELIVERABLE.md` | Tạo mới | Báo cáo bàn giao chi tiết công việc Sprint 2 của Trần Lê Khánh Hưng |

---

## 4. Hướng dẫn chạy kiểm thử tự động

Từ thư mục gốc dự án:
```bash
# 1. Kiểm tra định dạng và quy chuẩn mã nguồn bằng Ruff
backend/.venv/bin/ruff check backend/app backend/tests
backend/.venv/bin/ruff format --check backend/app backend/tests

# 2. Chạy toàn bộ 54 ca kiểm thử backend (bao gồm cả test cũ và test mới)
backend/.venv/bin/pytest -q backend

# 3. Chạy riêng bộ kiểm thử tính chi phí của Issue #12
backend/.venv/bin/pytest -v backend/tests/unit/test_budget_v2.py
```

**Kết quả kiểm tra thực tế trên môi trường**:
- `ruff check`: Đạt 100% không có cảnh báo/lỗi (`All checks passed!`).
- `pytest`: **54/54 passed** trong 1.05s.

---

## 5. Hướng dẫn phối hợp với các thành viên

- **Gửi Trần Hữu Quốc Hướng (`@thqhuong` — Issue #9 Coordinator)**:
  - Khi ghép luồng lập lịch và tính tiền, Hướng chỉ cần truyền `cost_catalog=FixtureCostCatalog()` vào `DraftPlanService` hoặc gọi trực tiếp:
    ```python
    from app.core.budget_v2 import BudgetCalculator, FixtureCostCatalog
    calc = BudgetCalculator(FixtureCostCatalog())
    res = calc.calculate(request=request, resolved_locations=resolved, transport=transport, days=days)
    budget_summary = res.budget
    ```
  - Mọi trường dữ liệu đều tuân thủ 100% hợp đồng `BudgetSummaryV2` tại `app.models.contracts_v2`.

- **Gửi Phạm Viết Quang Huy (`@phamhuy273` — Issue #13 Kết quả giao diện)**:
  - Cấu trúc trường `budget` chi tiết đã có sẵn trong `backend/examples/v2/budget_examples_v2.json`.
  - Frontend có thể dựa vào `manifest_complete`, `missing_cost_ids`, `within_budget` và `known_subtotal_range_vnd` để hiển thị hộp tổng dự toán chi phí và dải cảnh báo thiếu giá tương ứng.
