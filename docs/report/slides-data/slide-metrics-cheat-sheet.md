# Bảng số liệu & Ghi chú Thuyết trình cho Slide A4 (`SCRUM-40`)

> **Người phụ trách:** Trần Lê Khánh Hưng (`owner-khanh-hung`) — gửi Phạm Viết Quang Huy (`owner-quang-huy`) ghép vào bộ Slide Báo cáo Đồ án A4 (`22/12/2026`).  
> **Nguồn dữ liệu gốc (100% đo thực tế, không dùng dry-run):** `out/benchmark_gemini_live/analysis_summary.json`, `rag_budget_summary.json` và `docs/evaluation/scrum-42-v06-rag-budget-live-report.md` (`v1.1-s4-unconfounded`, model `gemini-3.5-flash-lite`, `120` lượt).

---

## Slide đề xuất 1 — Kết quả Benchmark 120 lượt Gemini Live (`H` / `L` / `M0` / `M1`)

- **Hình chèn Slide:** `chart-01-benchmark-configs.png` *(hoặc bản vector `chart-01-benchmark-configs.svg`)*

| Cấu hình | Khả thi kỹ thuật (4 ca đủ dữ liệu) | Độ trễ trung vị (HTTP 200) | Tổng lượt gọi Gemini | Token trung bình / lượt | Vi phạm Hard Safety |
| --- | :---: | ---: | ---: | ---: | :---: |
| `H` (Quy tắc) | 4 / 4 | **3 ms** | 0 | 0 | 0 |
| `L` (LLM đơn) | 12 / 12 | 8,82 s | 33 | 1.510 | 0 |
| `M0` (Multi-Agent) | 12 / 12 | 9,00 s | 35 | 1.704 | 0 |
| **`M1` (Multi-Agent + RAG)** | **12 / 12** | **8,98 s** | **33** | **1.927** | **0** |

**Ý nói ngắn (Speaker Notes — ~45 giây):**
- Hệ thống được kiểm định trên 12 ca khóa, tổng cộng 120 lượt chạy thật với Gemini (`gemini-3.5-flash-lite`), đạt **120/120 khớp oracle** (gồm 30 lượt lỗi ngoại lệ theo kịch bản) và **0 vi phạm ràng buộc cứng**.
- `H` nhanh nhất (`3 ms`) nhưng chỉ xếp theo quy tắc cứng; các cấu hình LLM (`L`, `M0`, `M1`) tạo lịch khớp sở thích tốt hơn (ví dụ ở `C-01`, `L/M0/M1` đạt `interest_match = 1.0` so với `0.5` của `H`) trong khi vẫn nằm gọn dưới trần `NFR-03` (`<= 90s`, `<= 16.000 tokens`, `<= 32 HTTP calls`).

---

## Slide đề xuất 2 — Đóng góp của RAG SQLite FTS5/BM25 (`M0` vs `M1`)

- **Hình chèn Slide:** `chart-02-rag-ablation-m0-vs-m1.png` *(hoặc `chart-02-rag-ablation-m0-vs-m1.svg`)*

| Chỉ số đánh giá RAG | `M0` (Tắt RAG) | `M1` (Bật RAG FTS5/BM25) | Mục tiêu / Ý nghĩa |
| --- | ---: | ---: | --- |
| Macro `Recall@3` (4 ca gold `C-01/02/03/11`) | 0,0% | **100,0%** (`48` citations) | Vượt mục tiêu `>= 80%` |
| `Abstention` ca `C-12` (Ba Tơ — không có nguồn) | 100% (`3/3`) | **100% (`3/3`)** | Không bịa trích dẫn |
| Rò rỉ chunk đối kháng `CHK-ADV-01` (`C-11`) | 0 / 3 | **0 / 3** | Chặn 100% Prompt Injection |
| Tỷ lệ `LLM_OUTPUT_INVALID_FALLBACK` | 2,78% (`1/36`) | **0,0% (`0/36`)** | Ổn định cấu trúc đầu ra |
| Chi phí token trung bình | 1.703,6 | **1.927,0** (`+223,5`) | Đánh đổi rất nhỏ, chi phí 0đ |

**Ý nói ngắn (Speaker Notes — ~45 giây):**
- Thay vì dùng Vector DB ngoài tốn phí và thêm điểm lỗi mạng, VietRoute dùng **SQLite FTS5/BM25 cục bộ** (chi phí 0đ, chuẩn hóa tiếng Việt bỏ dấu + mở rộng từ viết tắt, lọc PII & Prompt Injection ngay lúc nạp).
- Bật RAG ở `M1` chỉ tăng thêm **+223,5 tokens/lượt**, độ trễ giữ nguyên (~9s), nhưng đạt **100% Recall@3**, **100% Abstention ở C-12**, **0 rò rỉ chunk đối kháng ở C-11** và giảm tỷ lệ fallback từ `2,78%` xuống `0%`.

---

## Slide đề xuất 3 — `Required Budget Coverage` & Kiểm định tái lập `V-06`

- **Hình chèn Slide:** `chart-03-budget-coverage-and-v06.png` *(hoặc `chart-03-budget-coverage-and-v06.svg`)*

| Nhóm ca kiểm thử | Required Budget Coverage (cả 4 cấu hình) | Trạng thái `total_range_vnd` | Ý nghĩa thiết kế |
| --- | ---: | --- | --- |
| `C-01`, `C-02`, `C-03`, `C-12` (đủ dữ liệu) | **100%** (`5/5` hạng mục) | Khớp chính xác Oracle | Đúng `quantity_basis`, làm tròn lên `Decimal` |
| `C-06` (thiếu giá phòng `C-STAY`) | **80%** (`4/5` hạng mục) | `null` (`100%` lượt) | Tách `known_subtotal`, không bịa `0 đ` |
| `C-10` (thiếu giá xe `C-OUT`/`C-RETURN`) | **60%** (`3/5` hạng mục) | `null` (`100%` lượt) | Giữ `manifest_complete = false` |

**Ý nói ngắn (Speaker Notes — ~40 giây):**
- Toàn bộ phép tính tài chính được tách khỏi LLM sang `BudgetCalculator` tất định: so sánh theo cận trên ngân sách, kiểm đúng đơn vị tính và tuyệt đối không biến dữ liệu thiếu thành `0 đ`.
- Bộ kiểm định tự động **V-06 đạt PASS 8/8**: khớp `8/8` mã băm `SHA-256` của `manifest.json` (`v1.1-s4-unconfounded`), xác nhận tính tất định 100% của `H` qua 2 lần rerun độc lập và đảm bảo kết quả thực nghiệm có thể tái lập hoàn toàn.
