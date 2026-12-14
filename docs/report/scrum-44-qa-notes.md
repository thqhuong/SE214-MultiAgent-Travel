# Ghi chú Trình bày & Q&A Vấn đáp — Nguyễn Lê Đức Huy (SCRUM-44 → SCRUM-40)

> **Phục vụ buổi Báo cáo Đồ án chính thức:** `08:00 Thứ Ba, 22/12/2026` ([SCRUM-40](https://thqhuong06.atlassian.net/browse/SCRUM-40))
>
> **Người trình bày:** Nguyễn Lê Đức Huy (`24520680` · `@dhuyy-06`)
>
> **Phạm vi phụ trách:** `DayScheduler`, `TimelineValidator`, `LLMPlanningAgentV2`, `RepairRequestV2` invariants & Benchmark CLI 120 lượt (`SCRUM-18`, `SCRUM-28`, `SCRUM-41`).

---

## 1. Kịch bản trình bày nhanh (2–3 phút)

- **Mở ý (20 giây):** Phần của em phụ trách **bộ não lập lịch và kiểm soát AI**: đảm bảo khi Gemini gợi ý lịch trình thì không bịa địa điểm, không lệch giờ và không phá các ràng buộc chuyến đi.
- **Cách hoạt động cốt lõi (60 giây):**
  1. Trước khi gọi LLM, hệ thống khóa danh sách địa điểm hợp lệ và khoảng thời lượng tham quan trong `poi_registry` (`DayScheduler` / `rank_and_lock_pois`).
  2. `LLMPlanningAgentV2` chỉ được chọn trong tập ID đã khóa đó và trả về JSON có cấu trúc; đề xuất thô lập tức đi qua `_audit_proposal()` và `TimelineValidator` (code Python xác định) để kiểm tra điểm neo khứ hồi/một chiều, giờ mở cửa, thời lượng nghỉ tối thiểu và đồng hồ bảo thủ (`departure + duration.upper + buffer`).
  3. Nếu lịch chưa đạt, `CoordinatorPlanServiceV2` gửi `RepairRequestV2` nêu đúng mã lỗi và thay đổi được phép, tối đa **2 vòng sửa**. Nếu vẫn lỗi cấu trúc hoặc chạm trần ngân sách, hệ thống **fail-closed** về `DayScheduler` (`best-safe`) và kiểm lại 13 bất biến cứng qua `check_repair_invariants()`.
- **Ví dụ minh họa & Số liệu chứng minh (60 giây):**
  - *Ví dụ demo (`Hà Nội ↔ Ninh Bình`, 3 ngày, 2 người, 7 triệu):* Gemini đề xuất lịch đi chơi theo sở thích, còn code kiểm định độc lập tính chính xác từng mốc giờ, chặng đi/về và chi phí — trên bản smoke local đã cho lịch `2–3–2` điểm, dự toán `2,83–5,42 triệu đồng`.
  - *Bằng chứng Benchmark 120 lượt (`SCRUM-41`, PR `#30` `8e2221d` & `SCRUM-32`):* Trong 120 lượt chạy trên 12 ca chuẩn hóa (`v1.1-s4-unconfounded`), **120/120** lượt khớp Oracle nghiệp vụ, **90/90** lượt có lịch đạt Timeline Oracle với **0 vi phạm ràng buộc cứng**. Bộ kiểm định đã chặn **41/111 đề xuất thô** lỗi trước khi trả ra cho người dùng.

---

## 2. 8 Câu hỏi Phản biện Trọng tâm & Cách trả lời (30–60 giây/câu)

### Câu 1: Tại sao không để Gemini trả thẳng lịch trình mà phải tách `TimelineValidator` / `PlanValidatorV2` độc lập?
- **Trả lời:** LLM mạnh về hiểu sở thích và sắp xếp ngữ nghĩa, nhưng rất hay cộng nhầm phút, quên chặng về ở chuyến khứ hồi hoặc rút thời gian tham quan xuống `0` để nhồi điểm. Nếu để chính LLM tự kiểm tra thì không có gì đảm bảo an toàn.
- **Dẫn chứng:** Tách `TimelineValidator` (`backend/app/core/timeline_v2.py`) chạy bằng code Python thuần, độc lập với mọi cấu hình (`H`, `L`, `M0`, `M1`). Nhờ đó trong 120 lượt benchmark, validator đã chặn **41/111 đề xuất thô** vi phạm và giữ **0 vi phạm ràng buộc cứng** ở đầu ra.

### Câu 2: Hệ thống chống LLM bịa địa điểm, bịa giá hoặc bị prompt injection (`C-11`) bằng cách nào?
- **Trả lời:** Có 3 lớp chắn từ đầu vào tới đầu ra:
  1. **Allowlist đầu vào (`build_planning_prompts`):** Chỉ gửi địa danh đã chuẩn hóa, ràng buộc số và `poi_registry` khóa; tuyệt đối không đưa raw query tự do hay PII vào prompt (`ADR-002 §5`).
  2. **Kiểm toán cấu trúc (`_audit_proposal`):** Parse JSON bằng Pydantic strict (`LLMScheduleProposal`), đối chiếu mọi `poi_id`, `visit_minutes`, `transit_legs` với `bundle.poi_registry` và `bundle.transport`; bắt ngay `POI_NOT_IN_CONTEXT`, `INVALID_TRANSIT_LEG`, `DUPLICATE_POI_SCHEDULED`.
  3. **Chặn injection & tách vai trò tính tiền:** Các mẫu injection (`_INJECTION_PATTERNS`) bị lọc, RAG chỉ là ngữ cảnh tham khảo không có quyền ghi đè ràng buộc, và giá tiền luôn do `BudgetCalculator` tính bằng code (LLM không bao giờ tự sinh giá). Ở ca đối kháng `C-11`, mọi ID giả và chunk injection đều bị chặn 100%.

### Câu 3: Tại sao phải tách `status` với `feasibility`? `complete + infeasible` có mâu thuẫn không?
- **Trả lời:** Không mâu thuẫn mà ngược lại giúp hệ thống trung thực. `status` (`complete` / `partial` / `no_data`) cho biết **dữ liệu đầu vào có đủ để kết luận hay chưa**; còn `feasibility` (`feasible` / `unverified` / `infeasible`) cho biết **lịch có thỏa mọi ràng buộc cứng hay không**.
- **Ví dụ:** Ở ca `C-04` (khứ hồi 1 ngày nhưng riêng 2 chặng đi/về đã mất 660 phút > khung 600 phút) hoặc `C-05` (ngân sách 1 triệu < chi phí tối thiểu), dữ liệu đã đầy đủ (`status="complete"`) để kết luận chắc chắn chuyến đi bất khả thi (`feasibility="infeasible"`), trả về mã lỗi rõ ràng chứ không tự ý thêm ngày hay bỏ bớt khoản tiền. Ngược lại, khi thiếu giờ xe khách ở `C-10`, hệ thống trả `status="partial"` + `feasibility="unverified"` chứ không lấy giờ ô tô điền thay.

### Câu 4: Tại sao giới hạn tối đa 2 vòng repair và làm sao tránh vòng lặp vô hạn giữa các agent?
- **Trả lời:** Nếu cho agent sửa không giới hạn, mỗi vòng đều gọi Gemini sẽ làm bùng nổ chi phí HTTP/token, vượt quá trần 90 giây warm deadline và dễ lặp lại cùng một lỗi.
- **Cách khóa trong code (`CoordinatorPlanServiceV2`):**
  - Đặt trần cứng `MAX_REPAIR_ROUNDS = 2` (1 lượt đầu + tối đa 2 vòng sửa) và dùng chung `ResourceLedgerV2` (tối đa 5 model calls, 16.000 tokens, 32 outbound HTTP calls).
  - Sau mỗi vòng sửa, `candidate_fingerprint()` tạo chữ ký lịch trình và `_made_repair_progress()` kiểm tra có giảm số vi phạm hay cải thiện thời gian/ngân sách không; nếu lặp lại hoặc không tiến bộ thì dừng ngay (`no_progress`).
  - Mọi vòng sửa đều phải giữ 13 bất biến `REPAIR_INVARIANT_CODES` (`check_repair_invariants`), nếu vòng cuối vẫn lỗi cấu trúc thì hạ cấp về `DayScheduler` (`_build_safe_fallback`).

### Câu 5: Tại sao giữ 30 lượt lỗi (`422/503/504`) trong 120 lượt benchmark? 120 lượt nói lên điều gì về `H` vs `L` vs `M0` vs `M1`?
- **Trả lời:**
  - **Lý do giữ 30 lượt lỗi:** Theo `protocol-v1.md`, các ca ngoại lệ `C-07` (`422` địa danh mơ hồ), `C-08` (`503` hết quota), `C-09` (`504` timeout) dùng để kiểm tra khả năng xử lý lỗi đúng hợp đồng. Lọc bỏ ca lỗi sẽ làm sai lệch đánh giá độ tin cậy, nên nhóm giữ đủ `90` HTTP 200 + `30` phản hồi lỗi (`120/120` đúng kỳ vọng).
  - **Kết luận trung thực từ 120 lượt:** Về mặt kỹ thuật, cả `H` (`4/4`), `L` (`12/12`), `M0` (`12/12`), `M1` (`12/12`) đều tạo lịch khả thi 100% và `0` vi phạm cứng; trong đó `H` nhanh nhất (`3 ms` so với `8,8–9,0 giây` của nhánh LLM). Tuy nhiên, để kết luận `M0` hay `M1` có **hữu ích cho người dùng hơn** `H`/`L` hay không thì phải chờ tổng hợp xong 2 bảng chấm **Rubric 0–4** (đạt ngưỡng `+0,5` cho `M0` và `+0,25` cho `M1`), hiện chưa vội kết luận vượt trội khi chưa đủ điểm chấm.

### Câu 6: Cơ chế checkpoint JSONL (`--resume`) và đối chiếu Timeline Oracle trong `SCRUM-41` (`PR #30`) hoạt động ra sao?
- **Trả lời:** Khi chạy 120 lượt thật trên Gemini Free Tier (giới hạn RPM/RPD), nếu chạy liên tục rất dễ dính `429` hoặc hết quota ngày giữa chừng.
- **Cách em thiết kế (`benchmark_cli.py` + `timeline_analyzer.py`):**
  - `PacedPlanningModelClient` tự giãn cách giữa các lần gọi (`--rpm 8`), tự đọc `Retry-After` để chờ, và nếu đụng quota ngày (`PerDay`) sẽ phát tín hiệu `BenchmarkPauseSignal` dừng sạch mà không kích hoạt fallback làm nhiễu kết quả benchmark.
  - Mỗi lượt xong được ghi ngay một dòng vào checkpoint `runs.jsonl` kèm mã lượt duy nhất và cấu hình xen kẽ (`build_interleaved_schedule`). Khi chạy lại với `--resume`, CLI bỏ qua các lượt đã hoàn tất và chạy tiếp phần còn thiếu.
  - Sau đó `timeline_analyzer.py` đọc lại toàn bộ `runs.jsonl`, kiểm tra từng lịch qua `verify_timeline_oracle_response`, xuất 40 phiếu chấm ẩn nhãn (`rubric_export.py`) và sinh bảng tổng hợp metrics tách biệt hẳn với thư mục `dry-run`.

### Câu 7: Khi Gemini lỗi, timeout hoặc hết quota Free Tier thì hệ thống xử lý thế nào?
- **Trả lời:**
  - Nếu xảy ra trong **luồng phục vụ người dùng thực tế (`CoordinatorPlanServiceV2`)**: khi bắt các lỗi `ProviderNotConfigured`, `ProviderQuotaExhausted`, `ProviderUnavailable`, `ProviderTimeout` hoặc chạm trần token/calls, hệ thống hạ cấp an toàn về `DayScheduler` dựa trên dữ liệu địa điểm đã khóa và gắn cảnh báo minh bạch (`MODEL_UNAVAILABLE` hoặc `LLM_FALLBACK_BEST_SAFE`), tuyệt đối không bịa lịch.
  - Nếu lỗi xảy ra ngay từ khâu lấy dữ liệu địa lý (ví dụ hết quota HeiGIT trước khi có POI ở `C-08`), hệ thống trả lỗi chuẩn `503 PROVIDER_QUOTA_EXHAUSTED` để UI giữ lịch cũ (nếu đang replan) và thông báo rõ cho người dùng.

### Câu 8 (Mở rộng): Với `SCRUM-54` (*Nhịp độ, bữa ăn và khoảng trống trong lịch*) ở bản xem thử Figma PR `#41`, phần đó khác gì với `develop`?
- **Trả lời:** *(Chỉ nêu nếu được hỏi về bản xem thử Figma / PR `#41`)*
  - Nhánh `develop` là bản phát hành chuẩn hóa cho benchmark 120 lượt và live smoke.
  - Còn [PR `#41`](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/41) (`SCRUM-52` + các subtask `SCRUM-53..58`, trong đó `SCRUM-54` gắn theo mảng lập lịch và được Quốc Hướng tích hợp code) đang giữ trạng thái **Draft** để xem thử nội bộ. Phần `SCRUM-54` bổ sung việc phân bổ bữa ăn/điểm tối theo nhịp độ chuyến đi, kiểm tra giờ mở cửa/điểm neo cho tuyến Ninh Bình 2 ngày và cho phép Gemini phân tích ghi chú du lịch có kiểm soát (`interpret_with_gemini`) trong khi vẫn giữ tương thích ngược mặc định `false` cho backend và bộ test `develop`.
