# Sprint 1 SE214 — Bắt đầu tối 06/10, review ngày 18/10/2026

> Kế hoạch để Quốc Hướng phổ biến nhóm ngày 06/10/2026 (Asia/Saigon). Đây là lịch nội bộ, chưa phải hạn của giảng viên hay cam kết giờ rảnh của thành viên. Sprint bắt đầu giao việc tối 06/10, kết thúc tại Meet Chủ nhật 18/10; ngày 19/10 kiểm bản seminar sẵn sàng. Chặng đầu được điều chỉnh từ khung 05–18/10 trong TEAM_RHYTHM; không ghi nhận nhóm đã làm việc từ 05/10.

**Mục tiêu:** có bộ seminar Testing and Maintenance 30 phút đã diễn tập và hai owner đồ án tự tiếp nhận nền backend/graph, kèm bảng nguồn ngắn và bằng chứng kiểm tra.

**Phân công:** Hướng, Đức Huy, Nguyễn Huy, Khánh Hưng làm seminar; Quang Huy làm backend/DevOps; Thu An làm dữ liệu/LangGraph. Hướng là trưởng nhóm và người kiểm duyệt duy nhất. [WORKBOARD](WORKBOARD.md) giữ trạng thái task; tài liệu này chỉ cụ thể hóa việc bắt đầu và đầu ra Sprint 1, không tạo bảng trạng thái thứ hai.

## 1. Bắt đầu từ nền đã có

- Seminar có outline **30 phút**, ghi chú lý thuyết, nguồn và demo pytest. Dùng các bản này để viết nội dung/slide, không dựng lại demo từ đầu. Slide và diễn tập vẫn cần nhóm thực hiện.
- Đồ án có [scope v0](../scope/mvp-v0.md), [ADR](../architecture/adr-001-zero-cost-portable.md), [contract](../architecture/api-contract-v0.md) và [backend spike](../../backend/README.md). Graph bốn node và provider fixture là nền tích hợp, chưa có live API, RAG hoặc lập lịch/giá hoàn chỉnh.
- Kiểm quyền ngày 06/10: hai repo private chỉ có Hướng hoạt động; lời mời `dhuyy-06` còn chờ. Hướng cần username của bốn người còn lại và kiểm mọi người nhận được đúng bản tài liệu.
- Bản outline 30 phút, `theory.md` và kế hoạch sprint đang được sửa local; **không mặc định link GitHub đã có các bản mới này**. Trước khi phổ biến, Hướng gửi file cập nhật qua kênh nhóm hoặc đưa lên repo theo quy ước sau khi kiểm nội dung. Nếu chưa có quyền GitHub, dùng bản bàn giao không chứa secret để bắt đầu.

## 2. Việc làm ngay tối 06/10

Mỗi người dành một phiên **30–60 phút nếu sắp xếp được**. Đây là gợi ý để bắt đầu, không phải giờ báo cáo cố định hoặc yêu cầu hoàn thành toàn bộ sprint trong tối nay. Mọi người xác nhận nhận việc, khả năng dành thời gian và điều đang vướng bằng lời tự nhiên trên Zalo; Hướng cập nhật trạng thái khi có phản hồi thực tế.

| Owner | Task liên quan | Đọc trước | Làm ngay và đầu ra đầu tiên |
| --- | --- | --- | --- |
| **Quốc Hướng — trưởng nhóm** | G-01/G-02/G-03, S-01 | WORKBOARD; outline 30 phút | Gửi thông báo và đúng bộ tài liệu; thu username/khả năng nhận việc, xử lý lời mời repo. Tự rà năm phần 9+8+7+5+1 phút và viết câu mở/kết. **Đầu ra:** outline đã tự review, ghi ai đã phản hồi và blocker còn lại. |
| **Nguyễn Lê Đức Huy** | S-03/S-05 | `seminar/theory.md` phần 1–2; `demo/tests/test_costs.py`; workflow | Lập bảng **5 ca kiểm thử**: input, kết quả mong đợi, lỗi/rủi ro được bảo vệ, ca đã có hay đề xuất. Dùng mã hiện có; không cần viết thêm mọi loại test tối nay. **Đầu ra:** bảng test và vài ý chính cho phần testing/CI. |
| **Nguyễn Huy** | S-02/S-04/S-08 | `seminar/demo/README.md`; `theory.md` phần 3 | Chạy suite thường và test lỗi riêng trên máy mình nếu môi trường sẵn. Xem hai bản chi phí trước/sau để giải thích sửa lỗi khác refactor. **Đầu ra:** log Python/lệnh/kết quả, hoặc đúng bước cài/chạy đang lỗi. |
| **Phạm Viết Quang Huy** | G-04/P1-07 — bản nháp | Backend README; `app/main.py`; contract | Kiểm Python/venv; chạy test và Ruff nếu sẵn. Ghi ranh giới API/provider và dịch vụ nào đã có tài khoản. **Đầu ra:** note môi trường + kết quả/lỗi; chưa cần tạo mọi tài khoản, key hoặc deploy. |
| **Nguyễn Ngọc Thu An** | P0-05/P1-02 — bản nháp | Contract; `app/core/providers.py`; `app/agents/planning_graph.py` | Lập bảng **bốn node**: đầu vào, đầu ra, phần giả lập và phần còn thiếu. Tạo khung nguồn POI/tuyến/RAG từ ADR, chưa tải corpus. **Đầu ra:** bảng node và danh sách nguồn ứng viên/câu hỏi về quyền dùng. |
| **Trần Lê Khánh Hưng** | S-06/S-07 | Outline; `theory.md` phần 4; `references/sources.md` | Dựng khung slide theo năm phần; phác ba ý quality và nguồn/ví dụ tương ứng. Chọn một định dạng slide dễ mở để ghép nội dung sau. **Đầu ra:** file/link khung slide có nhãn phần chờ nội dung. |

**Nếu chưa vào repo:** gửi username và báo Hướng; đọc file bàn giao để vẫn làm nháp. **Nếu thiếu Python hoặc cài quá lâu:** ghi phiên bản/lệnh/lỗi cụ thể và tiếp tục đọc mã; không ghi đã chạy test. **Nếu bận tối nay:** báo phần có thể nhận và phiên làm gần nhất để Hướng cân lịch.

## 3. Backlog và đầu ra trong sprint

| Owner | Đầu ra chính | Mốc nội bộ | Hướng kiểm khi nhận |
| --- | --- | --- | --- |
| **Quốc Hướng** | Outline/phân vai 30 phút; tháo quyền/capacity; kiểm các đầu ra và điều phối diễn tập | Bắt đầu 06/10; review theo mốc 10–12–16–18/10 | Tổng 30 phút, hỏi đáp riêng; đúng bản tài liệu; có bằng chứng tự review phần Hướng làm; mỗi người biết phần mình. Thông tin GV chưa có được giữ là đang chờ. |
| **Đức Huy** | Nội dung testing 8 phút và automation/CI 4 phút, ví dụ test và nguồn | **10/10** gửi bản nội dung | Phân loại đúng, chọn test theo rủi ro; ít nhất hai ví dụ chạy được từ demo và giải thích kết quả. Nội dung CI/CD khớp workflow thực tế; không tự nhận CI online đã đạt. |
| **Nguyễn Huy** | Demo tái chạy được; nội dung maintenance/refactor 7 phút; kịch bản thao tác demo 4 phút và dự phòng | **07/10** demo; **10/10** nội dung; **16/10** dự phòng | Log từ máy owner; suite thường xanh, test lỗi riêng đỏ có chủ đích; người khác làm theo hướng dẫn được. Bốn loại bảo trì có ví dụ; sửa lỗi/refactor phân biệt rõ; log/video dự phòng đã mở thử. |
| **Khánh Hưng** | Nội dung quality 5 phút, nguồn đúng và bộ slide thống nhất | **11/10** nguồn; **12/10** slide v1 | Slide đủ năm phần, có nội dung từ các owner, credit và người nói. Phân biệt code smell/debt, statement/branch coverage; ví dụ và số đo chưa chạy có nhãn. File mở được để diễn tập. |
| **Quang Huy** | Checklist G-04 bước đầu; ghi chú tiếp nhận backend, test/lint/local và Docker/config | **10/10** account checklist; **17/10** bản nháp spike | Có log kiểm trên máy owner, lệnh tái chạy và ranh giới API/provider/graph. Giải thích health 200 khác việc live trả 503. Docker kiểm nếu có daemon; ghi riêng phần chưa chạy/chặn. **Chưa đóng toàn bộ P1-07** trong sprint này. |
| **Thu An** | Bảng nguồn ngắn; ghi chú tiếp nhận graph và ca fake qua schema | **12/10** bảng nguồn; **17/10** bản nháp spike | Bảng nguồn có URL, mục đích, giấy phép/attribution cần kiểm, độ tươi và trạng thái xác minh; thiếu quyền thì chưa thu thập. Graph có log tái lập và giải thích luồng thường/POI rỗng/thiếu giá. **Chưa đóng toàn bộ P0-05/P1-02** trong sprint này. |

Các tên file bên dưới là **vị trí đầu ra đề xuất cho owner**, chưa phải artifact đã tồn tại: nội dung seminar tại `seminar/content/testing-and-ci.md`, `maintenance-and-demo.md`, `quality.md`; slide tại `seminar/slides/`; hướng dẫn demo bổ sung vào README đang có. Ghi chú đồ án tại `project/docs/architecture/backend-handoff-v0.md`, `agent-handoff-v0.md`, bảng nguồn tại `project/docs/data/source-inventory-v0.md`. Owner có thể gửi bản nháp bằng file/link dễ xem rồi đưa vào repo; không chờ commit mới được review.

## 4. Nhịp thực hiện và phụ thuộc

| Ngày | Điểm kiểm | Điều cần làm sau đó |
| --- | --- | --- |
| **06/10 tối** | Nhận việc, quyền truy cập, đầu ra đầu tiên | Hướng ghi phản hồi; nếu tải thực tế không phù hợp thì điều chỉnh ngay. |
| **07/10** | Nguyễn Huy xác nhận demo local hoặc báo lỗi môi trường | Đức Huy dùng cùng ví dụ để viết testing/CI; lỗi môi trường được tháo sớm. |
| **10/10** | Các bản nội dung seminar và G-04 bước đầu | Hướng review nội dung; Khánh Hưng nhận nháp để ghép, không chờ mọi phần hoàn mỹ. |
| **11–12/10** | Nguồn/slide v1 và bảng nguồn đồ án ngắn | Hướng xem slide; các owner sửa thuật ngữ và phần thừa/thiếu. |
| **16/10** | Cùng demo có kịch bản và bản dự phòng dùng được | Chuẩn bị máy trình bày; hạn chế mở rộng nội dung hoặc đổi công cụ. |
| **17/10** | Hai owner đồ án gửi bản nháp spike | Quang Huy/Thu An đối chiếu interface, input/output và giới hạn; gửi thẳng Hướng. |
| **18/10 — Meet** | Diễn tập 30 phút và review sprint | Bốn người seminar trình bày, đo thời gian cả thao tác/chuyển người. Hai người đồ án báo ngắn kết quả/blocker. Hướng ghi việc cần sửa và người xử lý. Giờ Meet trao đổi trên Zalo. |
| **19/10 — sau sprint** | S-10 kiểm bản seminar sẵn sàng | Hoàn thiện theo lỗi từ diễn tập; nộp chỉ theo yêu cầu/hạn thật đã xác nhận. |

```mermaid
flowchart LR
    K["06/10: nhận việc và bản tài liệu đúng"] --> D["07/10: demo local"]
    D --> C["10/10: nội dung testing, CI, maintenance"]
    K --> Q["Quality và kiểm nguồn"]
    C --> S["12/10: slide v1"]
    Q --> S
    S --> F["16/10: demo và dự phòng"]
    F --> R["18/10: diễn tập và review"]
    K --> B["Quang Huy: backend/config/account"]
    K --> A["Thu An: nguồn và graph"]
    B --> P["17/10: hai bản nháp spike"]
    A --> P
    P --> R
    R --> H["19/10: kiểm bản seminar sẵn sàng"]
```

Zalo cập nhật tự nhiên khoảng ba ngày/lần, blocker ảnh hưởng người khác báo ngay. Không thêm Daily Scrum, báo cáo theo mẫu hay người duyệt trung gian. Hướng kiểm **đầu ra chính**, không duyệt từng bước nhỏ; giữ [nhịp nhóm](TEAM_RHYTHM.md) đang có.

## 5. Lệnh để owner bắt đầu

Các lệnh này là hướng dẫn cho máy của owner, **không phải bằng chứng đã chạy trên máy đó**. Nếu chưa có venv, dùng phần cài đặt trong README; không sửa mã chỉ để làm mất lỗi test cố ý.

### Nguyễn Huy — từ thư mục `seminar/demo`

```powershell
.\.venv\Scripts\python.exe --version
.\.venv\Scripts\python.exe -B -m pytest -q -p no:cacheprovider
.\.venv\Scripts\python.exe -B -m pytest -q examples/bug_reproduction.py -p no:cacheprovider
```

Suite thường phải đạt; test riêng dự kiến một failure về tiền phòng. Gửi cả lệnh, kết quả và phiên bản Python; failure khác cần điều tra, không tự gọi là lỗi minh họa.

### Quang Huy — từ thư mục `project/backend`

```powershell
.\.venv\Scripts\python.exe --version
.\.venv\Scripts\python.exe -B -m pytest -q -p no:cacheprovider
.\.venv\Scripts\ruff.exe check app tests --no-cache
```

### Thu An — từ thư mục `project/backend`, nếu môi trường đã sẵn

```powershell
.\.venv\Scripts\python.exe -B -m pytest tests/unit -q -p no:cacheprovider
```

Thu An bắt đầu bằng đọc/trace graph nếu chưa cài được; dùng interface đang có để phối hợp với Quang Huy. API key không cần cho test fixture; không nhờ Quang Huy gửi key qua tin nhắn.

## 6. Điều kiện review và giới hạn sprint

Sprint đạt mục tiêu khi Hướng có đủ bằng chứng để xác nhận:

- Bộ slide mở được, nguồn/thuật ngữ đã kiểm, bốn người diễn tập đủ 30 phút theo outline hoặc đã ghi điều chỉnh rõ; có ghi nhận thời gian, lỗi và việc sửa.
- Demo được tái chạy trên máy người trình bày, phân biệt test đỏ cố ý với suite xanh và có bản dự phòng đã kiểm.
- Quang Huy và Thu An có bằng chứng runtime cho phần nền mình tiếp nhận, giải thích được ranh giới và phần còn giả lập; bảng nguồn ngắn được review. Thiếu môi trường thì chỉ nghiệm thu phần đọc/tài liệu, **phần runtime còn chặn**, không gọi cả đầu ra đã xong.
- G-01/G-03/G-04 được ghi theo bằng chứng thật. Không có thông báo GV hoặc account chưa xác minh thì giữ trạng thái phù hợp; kế hoạch không tự đóng các task này.

Provider live P1-03, UI/Figma, Planning/Budget hoàn chỉnh và corpus RAG thuộc chặng sau seminar theo WORKBOARD. Sprint 1 không thêm booking, lab chưa được giao hoặc báo cáo seminar riêng khi chưa có yêu cầu. Đồ án chỉ nghiệm thu **bản nháp spike** ngày 17–18/10; các mốc khép P0/P1 sau seminar được giữ nguyên.

**Handoff khi thiếu quyền/tài khoản:** Hướng gửi bản nguồn không có secret để mọi người đọc; local/fake vẫn dùng cho phát triển. Actions/deploy/API live thực hiện theo G-03/G-04 sau khi kiểm, không là điều kiện để có đầu ra đầu tiên tối nay.

## 7. Tài liệu cần bàn giao và thông báo nhóm

- [Tin nhắn để Hướng gửi nhóm](SPRINT_01_KICKOFF.md) là bản có thể chép vào Zalo; chưa được AI gửi tới thành viên.
- Đồ án: [README backend](../../backend/README.md), [contract](../architecture/api-contract-v0.md), [ADR](../architecture/adr-001-zero-cost-portable.md), [WORKBOARD](WORKBOARD.md).
- Seminar: Hướng bàn giao bản hiện tại của `outline.md`, `theory.md`, `references/sources.md` cùng demo. [Repo seminar](https://github.com/thqhuong/SE214-Seminar-Testing-Maintenance/tree/develop) và [repo đồ án](https://github.com/thqhuong/SE214-MultiAgent-Travel/tree/develop) yêu cầu quyền tương ứng; kiểm bản local đã lên remote trước khi chỉ gửi link.

Khi owner gửi đầu ra, kèm cách xem/chạy và kết quả thực tế. Hướng kiểm tra rồi cập nhật đúng ID trong WORKBOARD; phần Hướng tự làm được tự kiểm và lưu bằng chứng. Kế hoạch này không xác nhận thành viên đã nhận việc hoặc hoàn thành.
