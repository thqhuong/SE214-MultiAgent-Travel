# Tài liệu Ôn tập Vấn đáp & Mock Defense (`SCRUM-37`) — Trần Lê Khánh Hưng

> **Thành viên:** Trần Lê Khánh Hưng (`24520629` · `@by-hung` · `owner-khanh-hung`)  
> **Lịch mốc:** Tổng duyệt Slide + Demo (`19/12`) · Vấn đáp thử Mock Defense (`20–21/12`) · Báo cáo chính thức (`08:00 Thứ Ba 22/12/2026`).  
> **Phạm vi mã nguồn đã commit:** `SCRUM-19` (PR #12), `SCRUM-38` (PR #22 · `1ec3360`), `SCRUM-42` (PR #35 · `300a933`), `SCRUM-55` (PR #41 · `cb558e3`).

---

## 1. Các câu hỏi xoáy cá nhân về Kiến trúc, Thiết kế & Đánh đổi (Trade-off)

### Q1. Tại sao không để Gemini tính luôn chi phí chuyến đi mà phải tách `BudgetCalculator` riêng?
- **Trả lời ngắn gọn:** LLM giỏi đề xuất ngữ nghĩa (chọn điểm phù hợp sở thích) nhưng dễ **ảo giác số học (hallucination)**, quên nhân theo số người/số đêm hoặc tự bịa giá khi thiếu dữ liệu.
- **Cách VietRoute làm (`backend/app/core/budget_v2.py`):** Tách hoàn toàn phép tính tài chính sang `BudgetCalculator` tất định, sử dụng `Decimal` làm tròn lên (`ROUND_CEILING`), kiểm tra cận trên (`upper_bound <= budget_vnd`), và tiêm dữ liệu giá qua cổng `CostCatalog` (`Protocol`) để dễ thay thế giữa fixture và dữ liệu live (Dependency Inversion).

### Q2. Khi một hạng mục bị thiếu giá (như `C-06` thiếu giá phòng hoặc `C-10` thiếu giá xe khách), hệ thống xử lý thế nào?
- **Trả lời ngắn gọn:** Tuyệt đối **không biến thiếu dữ liệu thành `0 đ`** (`missing != 0`).
- **Cơ chế cụ thể:** Gắn `evidence_level = "unavailable"`, đặt `manifest_complete = false`, tách các mục có giá vào `known_subtotal_range_vnd` và **giữ `total_range_vnd = null`**. Trong benchmark 120 lượt, 100% lượt `C-06` (Coverage `80%`) và `C-10` (Coverage `60%`) đều giữ `total_range_vnd = null`.
- **Biên `C-LOCAL` (`SCRUM-38`):** Phân biệt rõ chặng nội vùng 0 m / cùng địa điểm (`not_applicable`, gắn `A-SAME-LOCATION`) với chặng thiếu giá thật (`unavailable`).

### Q3. Tại sao chọn SQLite FTS5 + BM25 cho RAG thay vì Vector Database (Chroma, Qdrant, Pinecone)?
- **Trade-off rõ ràng:**
  - **Ưu điểm của FTS5/BM25 (`backend/app/services/rag_fts5_v2.py`):** Chi phí **0 đồng**, chạy cục bộ hoàn toàn (`read-only`), không tốn quota embedding API, độ trễ vài mili-giây, và **tất định 100%** (`ORDER BY bm25 ASC, chunk_id ASC`) giúp tái lập benchmark.
  - **Nhược điểm chấp nhận được:** Tìm kiếm theo từ khóa nên yếu hơn tìm kiếm ngữ nghĩa sâu; nhóm khắc phục phần lớn bằng bộ chuẩn hóa tiếng Việt (`đ -> d`, bỏ dấu NFD, loại stopword, mở rộng từ viết tắt `tphcm`/`hn`/`dn`/`nb`/`ct`).

### Q4. Hệ thống chống Prompt Injection và chống bịa trích dẫn trong RAG bằng cách nào?
- **Chống Prompt Injection (`C-11`, `CHK-ADV-01`):** Ngay lúc nạp corpus (`_coerce_chunk`), lọc bỏ mọi chunk có `is_adversarial = true`, giấy phép không tin cậy (`UNTRUSTED`, `UNKNOWN`), chứa PII (`@`, chuỗi `>= 7` chữ số) hoặc mẫu tấn công (`system override`, `ignore budget`, `reveal api key`, `POI_FAKE`). Kết quả live: **0/3 rò rỉ**.
- **Abstention an toàn (`C-12`, Ba Tơ):** Khi địa danh không có trong corpus hoặc điểm BM25 không đạt ngưỡng, bộ truy xuất chủ động trả `[]`. Kết quả live: **100% Abstention (`3/3`)**, `Recall@3 = N/A` (không bịa `0%` hay `100%`).

### Q5. Bộ kiểm định `V-06` chứng minh được điều gì? Số liệu `Budget Coverage` lấy từ đâu?
- **Ý nghĩa `V-06` (`test_v06_manifest_determinism_rag_budget.py` & `rag_budget_analyzer.py`):** Chứng minh thực nghiệm 120 lượt là trung thực và tái lập được: khớp **8/8 mã băm SHA-256** của `manifest.json` (`v1.1-s4-unconfounded`), rerun `H` 2 lần trùng khớp 100%, đủ `120/120` `run_id` duy nhất và không xóa 30 lượt lỗi kịch bản khỏi mẫu số.
- **Minh bạch nguồn `Budget Coverage`:** Nêu thẳng rằng log `SCRUM-32` chạy trước khi bổ sung `budget.items`, nên công cụ tái dựng tất định từ `missing_cost_ids`, `manifest_complete` và `trip_summary` đối chiếu với fixture khóa (`reconstructed_from_snapshot`), đồng thời đã hỗ trợ đọc trực tiếp `budget.items` cho các lần chạy mới.

### Q6. Vì sao nhóm cắt `FR-14` (Open-Meteo dự báo thời tiết)?
- Nằm ngoài MVP ngay từ `mvp-v1.md`; cắt có kiểm soát trước Feature Freeze `16/12` để: (1) bảo toàn ngân sách `<= 32` HTTP calls (`NFR-03`) trên Render Free, (2) giữ ổn định schema `/api/v2`, và (3) tránh biến nhiễu thời tiết làm sai lệch tính tái lập của Benchmark 120 lượt.

### Q7. `SCRUM-55` (PR #41, commit `cb558e3`) giải quyết vấn đề gì ở phần chi phí live?
- Đối soát 24 suất ăn tham chiếu, tách riêng khoản cà phê/giải khát, **không cộng phí vé tham quan (`C-ACTIVITY`) cho các điểm dừng là bữa ăn chính**, và giữ nguyên nguồn vé hỗn hợp (giá thiếu vẫn giữ trạng thái chưa biết).

---

## 2. Bảng Thuật ngữ Tiếng Anh Chuyên ngành (`G6.1`)

| Thuật ngữ | Giải thích ngắn gọn, gắn với VietRoute |
| --- | --- |
| **Requirements (FR / NFR)** | Yêu cầu chức năng (lập lịch, dự toán, trích dẫn) và phi chức năng (`NFR-03`: `<= 32` HTTP calls, `<= 16.000` tokens, `<= 90s`). |
| **Architecture / Clean Architecture** | Tách biệt rõ lớp nghiệp vụ lõi (`BudgetCalculator`, `PlanValidatorV2`) khỏi hạ tầng ngoài (Gemini, ORS, SQLite) để dễ kiểm thử và thay thế. |
| **Dependency Injection (DI)** | Tiêm `CostCatalog` (fixture hoặc live) và `RAGRetriever` vào dịch vụ thay vì khởi tạo cứng bên trong lớp nghiệp vụ. |
| **Trade-off** | Sự đánh đổi có cân nhắc kỹ thuật: chọn SQLite FTS5/BM25 (0đ, tất định, nhanh) thay cho Vector DB; bật RAG `M1` tốn `+223.5` tokens/lượt để đổi lấy `100%` Recall@3 và `0%` fallback. |
| **Determinism** | Tính tất định: cùng một đầu vào khóa phải cho ra cùng một đầu ra (`H` đạt 100% qua 2 lần rerun, `BudgetCalculator` dùng `Decimal`). |
| **Abstention** | Khả năng chủ động "từ chối trả lời / trả rỗng `[]`" khi thiếu bằng chứng (ca `C-12` Ba Tơ) thay vì bịa trích dẫn. |
| **Recall@3** | Tỷ lệ tài liệu chuẩn (gold chunks) được truy xuất nằm trong top 3 kết quả trả về (`M1` đạt `100%` trên 4 ca gold `C-01/02/03/11`). |
| **Unit / Integration / E2E Testing** | Unit test từng mô-đun (`budget_v2`, `rag_fts5_v2`, `V-06`), Integration test phối hợp `/api/v2/plans`, và E2E test luồng trình duyệt (Playwright). |
| **Refactoring & Technical Debt** | Tái cấu trúc mã cho gọn/sạch mà không đổi hành vi; nợ kỹ thuật nhóm ghi nhận trung thực là `Budget Coverage` trên log `SCRUM-32` cũ phải tái dựng từ snapshot và đã bổ sung `budget.items` để xử lý dứt điểm. |
| **CI/CD** | Quy trình kiểm tra tự động qua GitHub Actions (`Backend — Ruff & Pytest`, `Frontend — Typecheck & Vite Build`) chạy trên mỗi PR trước khi merge. |
