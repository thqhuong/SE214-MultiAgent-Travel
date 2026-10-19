# Sprint tuần này SE214 — 13–20/10/2026

> Đồng bộ tài liệu **14/10/2026** theo bản Word/PDF tuần này; phân công của Quốc Hướng giữ từ **13/10/2026**. Tài liệu chỉ giao việc sprint hiện tại; các tuần sau sẽ tính tiếp. Giữ diễn tập 18/10, kiểm sẵn sàng 19/10 và seminar **dự kiến 20/10**; lịch/thời lượng chính thức còn chờ giảng viên. Phân tải tham khảo 10–12 giờ/người/tuần, cân lại theo thời gian thực tế.

**Mục tiêu:** chuẩn bị seminar Testing and Maintenance 30 phút nội bộ; Quang Huy và Thu An có prototype/mock frontend theo MVP v1. **Đức Huy, Nguyễn Huy, Khánh Hưng chuẩn bị lý thuyết cho slide; Hướng làm nội dung còn lại, thiết kế và ghép slide, toàn bộ demo/dự phòng.** Hướng là trưởng nhóm.

[Bản Word tuần này](SPRINT_TUAN_13_20_10_2026.docx) dành để chia sẻ cho nhóm. [WORKBOARD](WORKBOARD.md) giữ ID, owner, trạng thái và bằng chứng; [CONFIRMATIONS](CONFIRMATIONS.md) giữ các xác nhận G-01–G-04. Việc sửa tài liệu không chứng minh thành viên đã nhận việc hoặc hoàn thành. [Bản Word toàn kỳ cũ](PHAN_CONG_SE214_20261013.docx) được giữ để tham khảo; phân công tuần này được ưu tiên cho 13–20/10.

## 1. Phần việc seminar

Ba người soạn lý thuyết đọc `seminar/outline.md` để biết phần mình, đọc đúng mục trong `seminar/theory.md`, rồi mở nguồn tương ứng ở `seminar/references/sources.md`. Không đưa phát biểu lên slide chỉ vì có sẵn trong bản nháp: kiểm lại định nghĩa, tác giả và nội dung nguồn thực sự đọc được. Hướng chia sẻ tài liệu khi thiếu quyền repo.

| Người / task | Nội dung cần chuẩn bị | Đầu ra gửi Hướng |
| --- | --- | --- |
| **Đức Huy — S-03** | Testing: verification/validation; testing, debugging và QA; unit/integration/E2E, regression; functional/non-functional; phân vùng tương đương, giá trị biên và chọn test theo rủi ro. Đọc outline phần 1, theory phần 1 và nguồn ISTQB/test pyramid. | Khoảng **4–5 slide nội dung**, ý chính ngắn, bảng **ít nhất 5 ca test** tự viết gồm input, expected và rủi ro được bảo vệ; ghi chú nói khoảng **8 phút**, nguồn cho từng nhóm ý. Ghi rõ ví dụ minh họa và ca đã có trong demo nếu đối chiếu mã. |
| **Nguyễn Huy — S-04** | Maintenance/refactor: các loại bảo trì trọng tâm, phân tích tác động và quy trình thay đổi; regression sau sửa; refactor giữ hành vi, phân biệt refactor với sửa lỗi. Đọc outline phần 3, theory phần 3 và nguồn SWEBOK/Refactoring. | Khoảng **4–5 slide nội dung**, bảng phân loại có ví dụ, sơ đồ quy trình hoặc ví dụ trước/sau tự viết, ghi chú nói khoảng **7 phút**, nguồn đã đọc. Nội dung trước/sau dùng để diễn giải lý thuyết; Hướng chuẩn bị thao tác demo. |
| **Khánh Hưng — S-05/S-06** | Automation/CI ở mức khái niệm: AAA, test doubles, test pyramid, flaky test, CI/delivery/deployment. Chất lượng/độ đo: Clean Code, code smell, technical debt, statement/branch coverage và giới hạn số đo. Đọc outline phần 2/4, theory phần 2/4 và nguồn tương ứng. | Tổng khoảng **4–5 slide nội dung**, ví dụ hoặc sơ đồ ngắn tự viết, ghi chú nói khoảng **9 phút**, trích dẫn phần mình. Số đo chưa chạy được ghi là minh họa; không yêu cầu chạy Actions hoặc ghép toàn bộ deck. |
| **Quốc Hướng — S-01/S-02/S-07/S-08/S-09/S-10** | Nội dung còn lại, mở/kết, liên kết các phần; nhận ba gói lý thuyết, **thiết kế và ghép slide**. Chuẩn bị demo đỏ → sửa → xanh → refactor, lệnh/log và dự phòng offline; điều phối diễn tập và hoàn thiện bản trình bày. Đọc outline/theory, `seminar/demo/README.md` và nội dung nhận từ ba người. | Outline 13/10, slide nháp đầy đủ 15/10, demo/dự phòng 16/10; diễn tập 18/10, hoàn thiện 19/10. Phần nói: **1 phút mở + 4 phút demo + 1 phút kết**. Hướng tự kiểm phần mình và lưu bằng chứng. |

Số slide là căn cứ phân tải, Hướng có thể ghép/rút lại cho đúng thời lượng. Mỗi gói lý thuyết cần đủ **ý chính → ví dụ ngắn → ghi chú nói → nguồn**; ba owner không phải viết báo cáo riêng. Mỗi người tập phần mình và sửa theo góp ý 16–17/10, sau đó sửa tiếp điểm phát hiện trong diễn tập.

## 2. Phần việc đồ án của hai người frontend

**Thứ tự đọc:** [MVP v1](../scope/mvp-v1.md) → phần tên mình trên WORKBOARD → [domain v1](../srs/trip-domain-v1.md) về đầu vào/trạng thái/chi phí → [API contract v1](../architecture/api-contract-v1.md) về request/response/lỗi. Contract v1 mô tả API đích **`/api/v2`**; mã backend hiện có vẫn là spike `/api/v1`. Scope/contract v0 chỉ phục vụ hiểu spike/migration. Tuần này dùng prototype/fixture v1 có nhãn, chưa giao tích hợp API live hoặc deploy.

| Người / task | Việc tuần này | Đầu ra gửi Hướng |
| --- | --- | --- |
| **Quang Huy — P1-06 bản nháp** | Figma mobile/desktop cho form, lịch gồm điểm dừng/chặng đi, chi phí nhóm và nguồn/giả định. Lập danh mục component và prototype hoặc bản mock dễ mở; khớp flow/bảng trường của Thu An. Hiển thị riêng `status` và `feasibility`, dữ liệu thiếu và khoản tiền chưa biết. | **17/10:** link có quyền xem, prototype/ảnh màn chính, component/state và phần còn thiếu. **18/10:** tự kiểm và đối chiếu UI với flow của An; **19/10:** sửa và bàn giao nháp cuối sprint. |
| **Thu An — P0-03 bản nháp** | Flow nhập → xem → sửa; bảng trường, validation và UI states. Chuẩn bị **ít nhất 2 request** (một chiều, khứ hồi) và **4 tình huống phản hồi/mock** (đầy đủ/khả thi; thiếu/chưa xác minh; không khả thi; lỗi validation) theo v1; bảng UI xử lý 422/429/503/504. Làm rõ địa danh mơ hồ, 1–5 ngày/1–10 người, ngân sách cả nhóm và phương tiện liên tỉnh/nội vùng riêng. Khớp Figma Quang Huy, mô tả giữ kết quả cũ khi lượt mới lỗi. | **17/10:** flow, bảng validation/state, fixture request/response/lỗi và cách xem. **18/10:** tự kiểm flow và đối chiếu UI của Quang Huy; **19/10:** sửa và bàn giao nháp cuối sprint. |

Khi làm hoặc kiểm bản nháp P0-03, đọc [brief bàn giao của Thu An](../clarifying_md/Thu_An_Sprint1.md) để đối chiếu bốn sản phẩm, cấu trúc JSON và checklist. Tiêu chí tối thiểu ở trên lấy từ [bản Word tuần này](SPRINT_TUAN_13_20_10_2026.docx) và [bản PDF cùng nội dung](SPRINT_TUAN_13_20_10_2026.pdf); đây là yêu cầu bàn giao, chưa phải đầu ra đã có.

**Lưu ý riêng:** Quang Huy tập trung cách hiển thị, Thu An tập trung đầu vào, validation và vòng đời yêu cầu. Hai người trao đổi bản nháp sớm để không chờ bản hoàn thiện của nhau. Ghi **“Dữ liệu giả lập — chưa gọi API live”**; giá ước tính không gọi là giá đã xác minh. `status=complete/partial/no_data` phản ánh mức đầy đủ dữ liệu; `feasibility=feasible/unverified/infeasible` phản ánh tính khả thi. Khoản chưa biết khác giá 0; khi thiếu khoản bắt buộc, tổng là `null`, subtotal chỉ là phần đã biết.

Tuần này tự kiểm và bàn giao bản nháp, không tự đóng toàn bộ P0-03/P1-06. Phần đầy đủ và việc các tuần sau sẽ chốt tiếp sau sprint này.

## 3. Mốc của sprint

| Ngày | Người và điểm bàn giao |
| --- | --- |
| **13/10 — bắt đầu** | Hướng chốt outline/phân vai, tiếp nhận demo nền. Ba owner lý thuyết gửi dàn ý/phạm vi; hai frontend đọc v1, thống nhất flow và component cần làm. |
| **14/10** | Đức Huy, Nguyễn Huy, Khánh Hưng gửi lý thuyết nháp có ví dụ/nguồn để Hướng góp ý. |
| **15/10** | Ba owner gửi bản nội dung sẵn sàng đưa vào slide; Hướng thiết kế và ghép slide nháp đủ năm phần. |
| **16–17/10** | Ba owner sửa theo góp ý và tập phần nói; Hướng hoàn thiện demo/dự phòng 16/10. Quang Huy/Thu An gửi nháp frontend 17/10. |
| **18/10** | Hướng điều phối diễn tập seminar, ghi thời gian/lỗi/việc sửa; Quang Huy/Thu An tự kiểm flow và khớp UI. Hai frontend không có lượt nói seminar. |
| **19/10** | Các owner sửa phần mình; Hướng hoàn thiện slide/demo/dự phòng. Hai frontend bàn giao nháp đã sửa. |
| **20/10 — dự kiến** | Trình bày/nộp seminar theo lịch và quy định thật được giảng viên xác nhận. |

```mermaid
flowchart LR
    A["13/10: outline và dàn ý"] --> B["14/10: lý thuyết nháp"]
    B --> C["15/10: Hướng thiết kế và ghép slide"]
    C --> D["16–17/10: góp ý và demo dự phòng"]
    F["13/10: frontend đọc v1"] --> P["17/10: prototype/mock"]
    D --> R["18/10: diễn tập và tự kiểm frontend"]
    P --> R
    R --> H["19/10: sửa và kiểm sẵn sàng"] --> S["20/10: seminar dự kiến"]
```

## 4. Bàn giao và điều kiện kết thúc

- Owner gửi file/link có quyền xem, cách đọc hoặc chạy, phần còn thiếu và blocker thẳng cho Hướng. Nội dung học thuật có nguồn đã đọc và ví dụ tự viết; giữ riêng ghi chú nói để slide gọn.
- Ba gói lý thuyết đủ nội dung/nguồn, chỉnh được để đưa vào slide; mỗi người giải thích được phần mình. Hướng có deck đủ phần nói, demo tái chạy trên máy trình bày, dự phòng mở được và log diễn tập/thời lượng.
- Hai nháp frontend khớp scope/domain/contract v1 và khớp nhau; đủ form/flow, lịch/chi phí/nguồn, validation/states, nhãn mock và cách xem. Quang Huy/Thu An tự kiểm, trao đổi và sửa các điểm chưa khớp trước khi bàn giao.
- Hướng kiểm quyền/thời gian thực tế/lịch giảng viên tại G-01–G-03. Actions nếu dùng thuộc phần demo của Hướng và chỉ chạy sau kiểm quyền/quota/spending của repo private. Chưa có bằng chứng thì không ghi CI/live/deploy hoặc task đã hoàn thành.

Các tuần khác sẽ tính tiếp sau sprint này. Mốc seminar **dự kiến 20/10**, đóng băng tính năng **10/12** và báo cáo/vấn đáp đồ án **khoảng 15/12 dự kiến** được giữ để định hướng chung. [Tin ngắn gửi kèm](SPRINT_01_KICKOFF.md) chỉ là bản chuẩn bị, AI chưa gửi tới thành viên.
