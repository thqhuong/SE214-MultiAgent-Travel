# Nội dung Báo cáo Đồ án A4 — Phần chuyên môn Trần Lê Khánh Hưng (`SCRUM-36`)

> **Người phụ trách:** Trần Lê Khánh Hưng (`24520629` · `@by-hung` · `owner-khanh-hung`)  
> **Phạm vi điền vào Google Docs Master (`SCRUM-36`):** **Mục 3.5** (`BudgetCalculator` & `RAG SQLite FTS5/BM25`), phối hợp **Mục 4.3** (đối chiếu `V-06`, `Recall@3`, `Abstention`, `Budget Coverage`) và giải trình descope `FR-14` (`Open-Meteo`).  
> **Mã nguồn & PR đối chiếu:** `SCRUM-19` (PR #12), `SCRUM-38` (PR #22 · `1ec3360`), `SCRUM-42` (PR #35 · merge `300a933`), `SCRUM-55` (PR #41 · commit `cb558e3` / merge `092f1f2`).

---

## Mục 3.5 — Phân hệ Tính toán Dự toán (`BudgetCalculator`) và Truy xuất Tri thức cục bộ (`RAG SQLite FTS5/BM25`)

### 3.5.1 Thiết kế và cài đặt `BudgetCalculator` (`backend/app/core/budget_v2.py`)

#### a. Bài toán và quyết định thiết kế
Trong hệ thống lập lịch du lịch có sử dụng LLM, rủi ro phổ biến nhất là mô hình ngôn ngữ tự suy đoán giá vé, quên nhân theo số người/số đêm, hoặc coi khoản mục thiếu dữ liệu là `0 đ` làm sai lệch tổng chi phí. Để loại bỏ hoàn toàn rủi ro này, VietRoute tách toàn bộ logic tính toán tài chính ra khỏi LLM thành một mô-đun **tất định (deterministic)** độc lập là `BudgetCalculator` (`backend/app/core/budget_v2.py`), kết hợp với giao diện cổng `CostCatalog` (Protocol) theo nguyên lý Dependency Inversion (Clean Architecture).

Các quy tắc nghiệp vụ cốt lõi được cài đặt:
1. **Cấu trúc bảng kê 7 hạng mục bắt buộc (`CostItem`):** `C-OUT` (di chuyển chiều đi), `C-RETURN` (di chuyển chiều về), `C-LOCAL` (di chuyển nội vùng), `C-STAY` (lưu trú), `C-FOOD` (ăn uống), `C-ACTIVITY` (vé tham quan/hoạt động), `C-OTHER` (phát sinh).
2. **Minh bạch đơn vị tính (`QuantityBasis`) và làm tròn an toàn:** Mọi khoản mục đều gắn `quantity_basis` rõ ràng (`room_count`, `nights`, `person_meals`, `travelers`, `days`) và dùng số thập phân `Decimal` làm tròn lên (`ROUND_CEILING`) để không bao giờ đánh giá thấp chi phí thực tế.
3. **So sánh ngân sách bảo thủ (Conservative Upper-Bound Comparison):** Hệ thống kiểm tra tính khả thi tài chính dựa trên **cận trên** (`upper_bound <= budget_vnd`). Nếu cận trên vượt ngân sách, `BudgetCalculator` tạo `Violation` (`BUDGET_EXCEEDED`) kèm `UpperBudgetRepairHints` (liệt kê `PoiCostDriver` có chi phí cao nhất và cờ `unrecoverable_by_poi_trim`) để `Coordinator` gửi vòng sửa lịch (`RepairRequestV2`) hoặc kết luận `infeasible` minh bạch.
4. **Nguyên tắc trung thực dữ liệu `missing != 0`:** Khi một hạng mục bắt buộc không có giá trong danh mục (ví dụ thiếu giá phòng `C-STAY` ở `C-06` hoặc thiếu giá xe khách `C-OUT`/`C-RETURN` ở `C-10`), hạng mục được đánh dấu `evidence_level = "unavailable"`, giữ `manifest_complete = false`, tách riêng phần đã biết vào `known_subtotal_range_vnd` và **giữ `total_range_vnd = null`** thay vì tự điền `0` hay bịa số.
5. **Xử lý biên `C-LOCAL` (`SCRUM-38` · PR #22):** Với các chặng nội vùng có khoảng cách bằng 0 hoặc cùng vị trí (`_is_zero_distance_local_leg`, gắn giả định `A-SAME-LOCATION`), hệ thống phân biệt rạch ròi giữa chặng không phát sinh phí (`not_applicable`) với chặng thiếu dữ liệu giá (`unavailable`), tránh cộng nhầm phí hoặc báo lỗi giả.
6. **Đối soát chi phí hoạt động và bữa ăn (`SCRUM-55` · commit `cb558e3` trong PR #41):** Trong chế độ xem thử live (`budget_v2.py` và `live_reference_costs.py`), hệ thống đối soát 24 suất ăn chuẩn, không thu phí tham quan (`C-ACTIVITY`) cho các điểm dừng là bữa ăn chính, tách riêng định mức cà phê/giải khát và giữ nguyên nguồn vé hỗn hợp (giá thiếu tiếp tục giữ trạng thái chưa biết).

#### b. Kiểm thử phân hệ dự toán
- Kiểm thử đơn vị (`pytest`) xác nhận đầy đủ các trường hợp: tính đúng `quantity_basis` cho nhóm nhiều người/nhiều đêm, xử lý biên `C-LOCAL`, giữ `total_range_vnd = null` khi thiếu giá ở `C-06`/`C-10`, và sinh `UpperBudgetRepairHints` chính xác khi vượt ngân sách.

---

### 3.5.2 Thiết kế và cài đặt RAG nhỏ SQLite FTS5/BM25 (`backend/app/services/rag_fts5_v2.py`)

#### a. Quyết định kiến trúc (Trade-off chi phí 0đ & tái lập 100%)
Thay vì triển khai một cơ sở dữ liệu vector ngoài (Pinecone, Qdrant, Chroma) kết hợp embedding API vốn làm tăng độ trễ, phát sinh chi phí vận hành và tạo thêm điểm lỗi mạng trên gói Free Tier, nhóm lựa chọn **SQLite FTS5 kết hợp thuật toán xếp hạng BM25** chạy cục bộ hoàn toàn (`read-only`):
- **Chi phí = 0 đồng, không tốn quota HTTP/API ngoài**, độ trễ truy xuất ở mức mili-giây.
- **Tính tất định tuyệt đối:** Sắp xếp kết quả theo `ORDER BY bm25 ASC, chunk_id ASC` với `top_k = 3`, đảm bảo cùng một truy vấn luôn trả về cùng một tập trích dẫn (`ChunkRef`).

#### b. Chuẩn hóa tiếng Việt & Phòng vệ dữ liệu
1. **Chuẩn hóa hai tầng:**
   - Văn bản hiển thị chuẩn hóa về Unicode `NFC` (`normalize_display_text`) và giới hạn trích đoạn tối đa `MAX_EXCERPT_CHARS = 800` ký tự.
   - Văn bản tìm kiếm (`normalize_vi_search`) chuyển chữ thường, đổi `đ/Đ -> d`, bỏ dấu tiếng Việt (NFD), loại bỏ stopword và mở rộng các từ viết tắt địa danh phổ biến (`tphcm`/`hcm` → `ho chi minh`, `hn` → `ha noi`, `dn` → `da nang`, `nb` → `ninh binh`, `ct` → `can tho`).
2. **Lọc nguồn gốc, PII và Prompt Injection ngay khi nạp chỉ mục (`_coerce_chunk`):**
   - Loại bỏ hoàn toàn mọi đoạn đánh dấu `is_adversarial = true` hoặc có giấy phép không tin cậy (`UNTRUSTED`, `UNTRUSTED-TEST`, `UNKNOWN`).
   - Chặn các mẫu PII (email `@`, chuỗi `>= 7` chữ số) và mẫu prompt injection (`system override`, `ignore budget/constraint`, `reveal api key/secret`, `POI_FAKE`). Nhờ vậy, chunk đối kháng `CHK-ADV-01` ở ca `C-11` bị loại bỏ triệt để (`0` rò rỉ).
3. **Cơ chế Abstention an toàn (`C-12`):** Khi corpus trống, địa danh chưa có tài liệu (ví dụ Ba Tơ — `C-12`), hoặc điểm BM25 không đạt ngưỡng (`DEFAULT_MIN_ABS_BM25`), bộ truy xuất chủ động trả về danh sách rỗng `[]` thay vì cố gán trích dẫn không liên quan.

---

## Phối hợp Mục 4.3 — Kiểm chứng tự động `V-06`, Đo lường RAG (`Recall@3`, `Abstention`) và `Budget Coverage` (`SCRUM-42`)

*(Số liệu đối chiếu trực tiếp từ log Benchmark 120 lượt Gemini Live `SCRUM-32`, model `gemini-3.5-flash-lite`, bộ khóa `v1.1-s4-unconfounded`, báo cáo đầy đủ tại `docs/evaluation/scrum-42-v06-rag-budget-live-report.md`.)*

### 4.3.1 Kiểm định tái lập `V-06` (Manifest SHA-256 & Tính tất định)
- **Khóa toàn vẹn (`benchmark_cli verify-manifest`):** Khớp `8/8` mã băm `SHA-256` trên toàn bộ tệp dữ liệu và bộ chạy đánh giá (`corpus_gold.json`, `oracles.json`, `places.json`, `pois.json`, `prices.json`, `routes.json`, `cases_v1.py`, `runner_v2.py`); bài kiểm thử đảo dấu (negative tamper test) phát hiện chính xác sai lệch dù chỉ 1 byte.
- **Tính tất định của cấu hình `H`:** Chạy lại độc lập 2 lượt toàn bộ 12 ca (`C-01..C-12`) cho kết quả trùng khớp 100% (trừ dấu thời gian và `elapsed_ms`).
- **Tổng hợp kiểm định `V-06` trên 120 lượt live:** Đạt **PASS 8/8 hạng mục** (`120/120` `run_id` duy nhất; đủ `H=12, L=36, M0=36, M1=36`; `0` rò `CHK-ADV-01`; `100%` abstention `C-12`; `0` citations ở `H/L/M0`; `M1 Recall@3 = 100% >= 80%`; `total_range_vnd = null` ở 100% lượt `C-06`/`C-10`).

### 4.3.2 Kết quả đo lường RAG và `Required Budget Coverage`

| Cấu hình | Tổng lượt (Lỗi kỳ vọng) | Tổng Citations | Macro Recall@3 (4 ca gold `C-01/02/03/11`) | Abstention `C-12` (Ba Tơ) | Lọt `CHK-ADV-01` (`C-11`) | Budget Coverage (4 ca đủ dữ liệu) | Budget Coverage `C-06` / `C-10` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `H` (Quy tắc) | 12 (3) | 0 | 0.0% | 100% (`1/1`) | 0 | **100%** | 80% / 60% (`total=null`) |
| `L` (LLM đơn) | 36 (9) | 0 | 0.0% | 100% (`3/3`) | 0 | **100%** | 80% / 60% (`total=null`) |
| `M0` (Multi-Agent) | 36 (9) | 0 | 0.0% | 100% (`3/3`) | 0 | **100%** | 80% / 60% (`total=null`) |
| **`M1` (Multi-Agent + RAG)** | **36 (9)** | **48** | **100.0%** | **100% (`3/3`)** | **0** | **100%** | **80% / 60% (`total=null`)** |

*Ghi chú trung thực dữ liệu (`T4.3`):*
- **Các lượt lỗi kỳ vọng được giữ nguyên trong mẫu số:** 3 lỗi ở `H` và 9 lỗi ở mỗi cấu hình LLM đến từ 3 ca ngoại lệ bắt buộc (`C-07`: 422 địa danh mơ hồ, `C-08`: 503 hết quota, `C-09`: 504 quá hạn thời gian).
- **Đánh đổi chi phí token của RAG (`M1` vs `M0`):** Bật RAG làm tăng trung bình **`+223.5` tokens/lượt** (`1,927.0` so với `1,703.6` tokens), nhưng giữ độ trễ trung vị gần như tương đương (`8.975 s` vs `9.004 s`), đưa tỷ lệ fallback về **`0%`** (so với `2.78%` ở `M0` do 1 lượt `C-06-M0-R3`), đồng thời bổ sung trích dẫn thực tế (`Recall@3 = 100%`) và tuyệt đối không rò chunk đối kháng.
- **Ghi nhận đầy đủ các lượt biên thực tế:** `C-04-M0-R1` (chạy đủ 2 vòng repair, 4 model calls, 3.914 tokens, dừng `no_progress` và giữ đúng kết luận `infeasible`), `C-06-M0-R3` (1 lượt `LLM_OUTPUT_INVALID_FALLBACK`, hệ thống chuyển phương án an toàn và vẫn đạt toàn bộ oracle), `C-10-L-R3` (xếp 4 POI thay vì 5 POI, vẫn giữ đúng `total_range_vnd = null`).
- **Tái dựng `Budget Coverage`:** Do log `SCRUM-32` chạy trước khi bổ sung trường `budget.items` vào snapshot, công cụ `rag_budget_analyzer.py` tái dựng tất định từ `missing_cost_ids`, `manifest_complete` và `trip_summary` đối chiếu với fixture khóa (`reconstructed_from_snapshot`), đồng thời vẫn hỗ trợ đọc trực tiếp `budget.items` cho các lần chạy mới.

---

## Giải trình ngắn về việc cắt giảm có kiểm soát `FR-14` (Open-Meteo)

Trước mốc đóng băng tính năng (Feature Freeze `16/12/2026`), nhóm chủ động loại bỏ `FR-14` (tích hợp dự báo thời tiết từ Open-Meteo — vốn nằm ngoài phạm vi MVP trong `mvp-v1.md`) vì 3 lý do kỹ thuật:
1. **Bảo toàn ngân sách tài nguyên `NFR-03` (`<= 32` HTTP calls/request):** Thêm lời gọi thời tiết theo từng ngày/điểm dừng sẽ chiếm thêm ngân sách HTTP và tăng rủi ro timeout dây chuyền trên gói Render Free.
2. **Giữ ổn định hợp đồng `/api/v2`:** Tránh thay đổi schema phản hồi sát ngày đóng băng gây lệch nhịp giữa Frontend và Backend.
3. **Loại bỏ biến nhiễu thực nghiệm:** Giữ nguyên dữ liệu đầu vào cố định để kết quả Benchmark 120 lượt (`v1.1-s4-unconfounded`) có thể tái lập 100% mà không phụ thuộc thời tiết thay đổi theo ngày.
