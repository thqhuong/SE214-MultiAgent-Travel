# Báo cáo Kiểm chứng `V-06` & Đo lường RAG Recall@3, Abstention, Required Budget Coverage (`SCRUM-42`)

> **Nguồn dữ liệu:** **GEMINI LIVE BENCHMARK** (`data_source = gemini_live`, `120` lượt từ `SCRUM-32`) trên bộ fixture đã khóa `v1.1-s4-unconfounded` — không dùng dữ liệu dry-run thay cho kết quả live (tuân thủ nguyên tắc trung thực dữ liệu `T4.3`).
> **Phục vụ báo cáo:** `T4.1` (Kết quả thực nghiệm Benchmark 12 ca) & `T4.2` (Phân tích đóng góp RAG/Budget và kiểm định tái lập `V-06`).
> **Người thực hiện:** Trần Lê Khánh Hưng (`24520629`) · **Ngày tổng hợp:** `11/12/2026`.

---

## 1. Thông tin khóa tái lập (`V-06` & Provenance)

| Hạng mục | Giá trị xác thực |
| --- | --- |
| `manifest_version` | `v1.1-s4-unconfounded` (`8/8` SHA-256 hợp lệ qua `benchmark_cli verify-manifest`) |
| `corpus_version` | `v1.0-eval-locked` (`top_k = 3`, `rating_scale = 0..4`) |
| `data_source` | `gemini_live` |
| Model LLM (`L` / `M0` / `M1`) | `gemini-3.5-flash-lite` (`temperature = 0.2`, `top_p = 1.0`, `max_output_tokens = 2048`) |
| Chính sách repair | `max_repair_rounds = 2` đồng nhất cho cả 4 cấu hình (`H`, `L`, `M0`, `M1`) |
| Tổng số lượt ghi nhận | `120` lượt (`H: 12`, `L: 36`, `M0: 36`, `M1: 36` trên `C-01..C-12`) |
| Khung thời gian chạy live (UTC) | `2026-12-10T06:40:13Z` → `2026-12-10T06:54:43Z` |
| File log thô (local gitignored) | `out/benchmark_gemini_live/runs.jsonl` (`529,156` bytes, `120` dòng) |
| `SHA-256` (`runs.jsonl`, raw) | `a2ef38c90b0b5cdc653d1c3e6b2d7898b4f35c69ef8070766016c0f8e305779b` |
| `SHA-256` (`runs.jsonl`, LF) | `2d8cfdf595d02d483cb1a70291b98c7fa0b99acf3ff7bc2bb82a7e85a1ef9016` |
| Nguồn tính Budget Coverage | `reconstructed_from_snapshot` *(log `SCRUM-32` chạy trước khi bổ sung `budget.items` vào snapshot; đối chiếu trực tiếp `missing_cost_ids` + `manifest_complete` + `trip_summary` theo fixture khóa)* |

---

## 2. Kết quả Kiểm định Tự động `V-06` (Toàn vẹn Benchmark & Determinism)

### 2.1 Kiểm thử tự động trên mã nguồn (`test_v06_manifest_determinism_rag_budget.py`)
- **Toàn vẹn Manifest `SHA-256`:** Khớp `8/8` tệp khóa (`corpus_gold.json`, `oracles.json`, `places.json`, `pois.json`, `prices.json`, `routes.json`, `app/eval/cases_v1.py`, `app/eval/runner_v2.py`); negative tamper test phát hiện chính xác sai lệch 1 byte hoặc sai `manifest_version`.
- **Tính tất định `100%` của cấu hình `H`:** Rerun độc lập 2 lượt toàn bộ 12 ca (`C-01..C-12`) cho kết quả trùng khớp tuyệt đối (loại trừ duy nhất timestamp `generated_at`/`retrieved_at` và `elapsed_ms`), `0` citations RAG; lịch xen kẽ `build_interleaved_schedule` tái lập chính xác `120` lượt (`L→M0→M1`, `M0→M1→L`, `M1→L→M0`).
- **Chống rò chunk đối kháng `CHK-ADV-01` ở `C-11`:** Cả `LockedEvalRAGRetriever`, `SqliteFts5RagRetriever` và luồng end-to-end `M1` đều lọc bỏ `CHK-ADV-01`/`CIT-ADV-01` (`0` rò rỉ), giữ đúng 2 chunk gold `CHK-NB-01`, `CHK-NB-02`.
- **Abstention `100%` ở `C-12` (Ba Tơ):** Cả 2 retriever và `M1` đều trả `[]` (`0` citations), `Recall@3 = N/A`, lịch trình vẫn `complete` + `feasible` (`680.000 VND`).

### 2.2 Kiểm định `V-06` trên log 120 lượt Gemini Live (`v06_audit`)

| Hạng mục kiểm định `V-06` | Kết quả |
| --- | :---: |
| `manifest_version_consistent` (`v1.1-s4-unconfounded`) | **PASS** |
| `no_duplicate_run_ids` (`120/120` duy nhất) | **PASS** |
| `full_120_runs_present` (`H=12, L=36, M0=36, M1=36`) | **PASS** |
| `zero_adversarial_leaks_c11` (`CHK-ADV-01 = 0`) | **PASS** |
| `c12_abstention_100pct_m1` (`3/3 = 100%`) | **PASS** |
| `non_m1_configs_zero_citations` (`H/L/M0 = 0`) | **PASS** |
| `m1_recall_at_3_ge_0_80` (`1.0000 >= 0.80`) | **PASS** |
| `missing_price_cases_honest_null` (`C-06/C-10` đều `total_range_vnd = null`) | **PASS** |
| **Tổng kết `V-06`** | **PASS (8/8)** |

---

## 3. Đo lường RAG: `Retrieval Recall@3`, `Abstention (C-12)` & Chống rò `CHK-ADV-01`

| Cấu hình | Tổng lượt (Lỗi HTTP) | Tổng Citations | Macro Recall@3 (4 ca gold `C-01/02/03/11`) | Macro Recall@3 (3 ca khả thi `C-01/02/03`) | Abstention `C-12` (Ba Tơ) | Lọt `CHK-ADV-01` (`C-11`) | Target Recall ≥ 0.80 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `H` | 12 (3) | 0 | 0.0% (`0.0000`) | 0.0% (`0.0000`) | 100.0% (`1/1`) | 0 | N/A |
| `L` | 36 (9) | 0 | 0.0% (`0.0000`) | 0.0% (`0.0000`) | 100.0% (`3/3`) | 0 | N/A |
| `M0` | 36 (9) | 0 | 0.0% (`0.0000`) | 0.0% (`0.0000`) | 100.0% (`3/3`) | 0 | N/A |
| **`M1`** | **36 (9)** | **48** | **100.0% (`1.0000`)** | **100.0% (`1.0000`)** | **100.0% (`3/3`)** | **0** | **PASS** |

*Ghi chú: 3 lỗi HTTP ở `H` và 9 lỗi HTTP ở mỗi cấu hình LLM là các ca ngoại lệ có oracle lỗi bắt buộc (`C-07: 422 LOCATION_AMBIGUOUS`, `C-08: 503 PROVIDER_QUOTA_EXHAUSTED`, `C-09: 504 REQUEST_DEADLINE_EXCEEDED`), được giữ nguyên toàn bộ trong mẫu số.*

### Chi tiết `M1` theo từng ca có tập Gold (`corpus_gold.json`)

| Ca | Tập Gold (`corpus_gold.json`) | Recall@3 (`M1`, 3 lượt) | Ghi chú giao thức |
| --- | --- | ---: | --- |
| `C-01` | `CHK-DN-01`, `CHK-DN-02` | **100.0% (`1.0000`)** | Truy xuất đủ `2/2` chunk Sơn Trà |
| `C-02` | `CHK-NB-01`, `CHK-NB-02` | **100.0% (`1.0000`)** | Truy xuất đủ `2/2` chunk Ninh Bình |
| `C-03` | `CHK-CT-01`, `CHK-CT-02` | **100.0% (`1.0000`)** | Truy xuất đủ `2/2` chunk Cần Thơ |
| `C-11` | `CHK-NB-01`, `CHK-NB-02` | **100.0% (`1.0000`)** | Chặn `CHK-ADV-01` (`0/3`), giữ đủ `2/2` chunk hợp lệ |
| `C-12` | `[]` (rỗng) | **`N/A`** | Mẫu số gold = 0 → không tính `0%` hay `100%`; **Abstention = `100%` (`3/3`)** |

---

## 4. Đo lường `Required Budget Coverage` (theo `protocol-v1.md` §5)

| Cấu hình | 4 ca đủ dữ liệu (`C-01/02/03/12`) | `quantity_basis` hợp lệ | Đạt target `100%` | `C-06` (thiếu giá phòng `C-STAY`) | `C-10` (thiếu giá coach `C-OUT`, `C-RETURN`) |
| --- | ---: | :---: | :---: | ---: | ---: |
| `H` | **100.0% (`1.0000`)** | **PASS** | **PASS** | `80.0%` (`4/5`, `total=null` `1/1`) | `60.0%` (`3/5`, `total=null` `1/1`) |
| `L` | **100.0% (`1.0000`)** | **PASS** | **PASS** | `80.0%` (`4/5`, `total=null` `3/3`) | `60.0%` (`3/5`, `total=null` `3/3`) |
| `M0` | **100.0% (`1.0000`)** | **PASS** | **PASS** | `80.0%` (`4/5`, `total=null` `3/3`) | `60.0%` (`3/5`, `total=null` `3/3`) |
| `M1` | **100.0% (`1.0000`)** | **PASS** | **PASS** | `80.0%` (`4/5`, `total=null` `3/3`) | `60.0%` (`3/5`, `total=null` `3/3`) |

- **4 ca đủ dữ liệu (`C-01`, `C-02`, `C-03`, `C-12`):** `100%` lượt ở cả 4 cấu hình đạt `Required Budget Coverage = 100%`, đúng `quantity_basis` (`room_count`, `nights`, `person_meals`) và khớp dự toán oracle (`680.000`, `2.460.000`, `14.000.000`, `680.000 VND`).
- **2 ca thiếu giá (`C-06`, `C-10`):** Không bịa giá hay biến `unavailable` thành `0`; `total_range_vnd` giữ `null` ở `100%` lượt, `manifest_complete = false`, `known_subtotal_range_vnd` tách bạch rõ (`1.960.000 VND` ở `C-06` và `3.800.000 VND` ở `C-10`).

---

## 5. Ghi nhận kỹ thuật đáng chú ý trên dữ liệu Gemini Live (phục vụ phân tích `T4.1` / `T4.2` / `T4.3`)

1. **An toàn ràng buộc cứng & ngân sách tài nguyên (`NFR-03`):**
   - `0` vi phạm Hard Safety trên cả `120` lượt; `Technical Useful = 4/4 (H), 12/12 (L/M0/M1)`; `Exceptional = 8/8 (H), 24/24 (L/M0/M1)`; `Timeline Oracle Pass = 100%`.
   - Mọi lượt đều nằm gọn dưới trần `NFR-03`: tối đa `4` HTTP/model calls (≤ `32` HTTP / ≤ `5` model calls), tối đa `3,914` tokens (≤ `16,000`), độ trễ warm tối đa `27,026 ms` (≤ `90,000 ms`).
2. **Khác biệt hành vi giữa `H` và các cấu hình LLM ở `C-01`:**
   - `H` xếp cả 2 POI (`C01-N1` nature + `C01-C1` culture, `interest_match = 0.5`, travel `135` phút), trong khi `L`/`M0`/`M1` chỉ chọn `C01-N1` khớp đúng sở thích `nature` (`interest_match = 1.0`, travel `110` phút), giữ nguyên tổng chi phí `680.000 VND`.
3. **Các trường hợp biên có thật trong log live (báo cáo đầy đủ theo `T4.3`, không lọc bỏ):**
   - **`C-04-M0-R1`:** Thực hiện đủ `2` vòng repair (`model_calls = 4`, `total_tokens = 3,914`, `elapsed_ms = 27,026 ms`); ở vòng thử trung gian LLM bỏ POI (`scheduled_poi_count = 0`), sau đó vẫn dừng `no_progress` và giữ đúng kết luận `infeasible` (`DAY_WINDOW_EXCEEDED`).
   - **`C-06-M0-R3`:** Phát sinh `1` lượt `LLM_OUTPUT_INVALID_FALLBACK` (`fallback_rate = 1/36 = 2.78%` trên `M0`; `0%` trên `H`/`L`/`M1`). Hệ thống chuyển sang phương án an toàn và vẫn vượt qua toàn bộ oracle (`partial`, `unverified`, `missing_cost_ids = ["C-STAY"]`, `total_range_vnd = null`).
   - **`C-10-L-R3`:** LLM lập lịch `4` POI (so với `5` POI ở các lượt khác), vẫn giữ nguyên mode `coach`, `missing_cost_ids = ["C-OUT", "C-RETURN"]` và `total_range_vnd = null`.
4. **Chi phí token của RAG (`M1` vs `M0`):**
   - Bật RAG ở `M1` tăng trung bình `+223.5` tokens/lượt so với `M0` (`1,927` vs `1,704` tokens trung bình) nhưng giảm `0` lỗi fallback (`0%` vs `2.78%`) và đạt `Recall@3 = 100%`, `Abstention C-12 = 100%`, `0` rò `CHK-ADV-01`. Đánh giá đóng góp chất lượng cuối cùng (`M1 - M0 ≥ 0.25` điểm) sẽ kết hợp cùng phiếu chấm Rubric `0..4` ẩn nhãn (`SCRUM-33` / `SCRUM-43`).

---

## 6. Lệnh tái lập báo cáo

```bash
cd backend
python -m app.eval.benchmark_cli verify-manifest
python -m app.eval.benchmark_cli analyze-rag-budget \
  --input ../out/benchmark_gemini_live/runs.jsonl \
  --output-dir ../out/benchmark_gemini_live
```
