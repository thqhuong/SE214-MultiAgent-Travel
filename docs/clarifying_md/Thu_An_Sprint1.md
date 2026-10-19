# Thu An — Sản phẩm cần bàn giao trong Sprint 1

**Môn:** SE214 — Công nghệ phần mềm chuyên sâu.  
**Thời gian:** 13–20/10/2026.  
**Thành viên:** Nguyễn Ngọc Thu An — Frontend.  
**Task:** P0-03, bản nháp của sprint tuần này.

Trong sprint này, Thu An cần làm ra **một bộ tài liệu mô tả cách frontend hoạt động, kèm dữ liệu mẫu để Quang Huy dựng giao diện**. Đầu ra phải đủ cụ thể để người khác biết form có gì, nhập sai thì báo gì, nhận kết quả thì hiển thị thế nào và sửa chuyến đi ra sao.

Tuần này, bộ bàn giao dừng ở **flow, validation, trạng thái giao diện và JSON mẫu**. API `/api/v2` đang là thiết kế đích; chưa yêu cầu tích hợp backend thật, chạy E2E hoặc deploy. Các tuần tiếp theo sẽ được phân công sau.

## 1. Bốn sản phẩm cần có

| Sản phẩm | Nội dung | Dùng để làm gì |
| --- | --- | --- |
| Sơ đồ luồng sử dụng | Nhập → kiểm dữ liệu → chờ → xem kết quả → sửa → gửi lại | Xác định các màn hình và cách chuyển giữa chúng |
| Bảng quy tắc nhập liệu | Các trường, giới hạn, giá trị mặc định và thông báo lỗi | Giúp Quang Huy thiết kế form đúng yêu cầu |
| Bảng trạng thái giao diện | Mỗi tình huống hiển thị gì, người dùng được làm gì | Thiết kế màn chờ, kết quả, cảnh báo và lỗi |
| Các file JSON mẫu | Dữ liệu gửi đi và dữ liệu nhận về theo contract v1 | Cung cấp nội dung giả lập cho prototype và làm căn cứ tích hợp sau này |

## 2. Sơ đồ luồng sử dụng

An cần mô tả cả luồng thuận lợi và những nhánh có vấn đề. Có thể thể hiện như sau:

```mermaid
flowchart LR
    A[Nhập thông tin chuyến đi] --> B{Dữ liệu hợp lệ?}
    B -- Không --> C[Hiện lỗi tại trường cần sửa]
    C --> A
    B -- Có --> D[Chờ lập kế hoạch]
    D --> E{Nhận phản hồi}
    E -- Có kết quả --> F[Xem lịch, chi phí và nguồn]
    F --> G[Sửa điều kiện chuyến đi]
    G --> A
    E -- Lỗi API --> H[Báo lỗi và giữ kết quả cũ nếu có]
```

Sơ đồ cần đi kèm quy tắc bằng lời:

- Khi địa danh có nhiều khả năng, yêu cầu người dùng làm rõ.
- Khi người dùng sửa ngân sách rồi gửi lại, gửi **toàn bộ thông tin chuyến đi mới**.
- Trong lúc chờ lượt mới hoặc khi lượt mới lỗi, giữ kết quả trước đó và ghi rõ đó là kết quả của lần gửi trước.
- Khi chưa có kết quả nào, màn lỗi không được hiển thị một lịch giả như kết quả thật.

**Ví dụ:** người dùng đang xem chuyến đi hai ngày cho bốn người, sau đó tăng ngân sách từ 6 triệu lên 8 triệu. An cần mô tả khi bấm “Lập lại kế hoạch”, form giữ những trường nào, màn hình chuyển sang trạng thái gì và kết quả cũ được hiển thị thế nào.

Đầu ra có thể là sơ đồ Mermaid trong Markdown, ảnh sơ đồ hoặc link có quyền xem; cần kèm phần giải thích các nhánh.

## 3. Bảng quy tắc nhập liệu

Validation là kiểm tra dữ liệu người dùng nhập có phù hợp quy tắc hay không. An cần làm một bảng đủ chi tiết để người viết frontend thực hiện theo.

Một số dòng minh họa:

| Trường | Quy tắc | Thông báo khi sai |
| --- | --- | --- |
| Điểm đi, điểm đến | Bắt buộc; địa danh tại Việt Nam; tên mơ hồ cần làm rõ | “Vui lòng nhập hoặc làm rõ địa điểm.” |
| Số ngày | Số nguyên từ 1–5; tính cả thời gian đi/về | “Số ngày phải từ 1 đến 5.” |
| Số người | Số nguyên từ 1–10 | “Số người phải từ 1 đến 10.” |
| Ngân sách | Số nguyên VND lớn hơn 0; ngân sách của **cả nhóm** | “Vui lòng nhập tổng ngân sách hợp lệ.” |
| Loại chuyến | Một chiều hoặc khứ hồi; mặc định khứ hồi | Thể hiện lựa chọn rõ trên form |
| Phương tiện | Tách phương tiện liên tỉnh và phương tiện nội vùng | Báo thiếu lựa chọn tại đúng trường |

Đây chỉ là một số dòng, chưa phải bảng validation đầy đủ. Bảng của An cần đối chiếu **toàn bộ `PlanRequest`** trong [API contract v1](../architecture/api-contract-v1.md), ghi:

- Tên trường hiển thị và tên field trong API.
- Kiểu dữ liệu, giới hạn và tập giá trị cho phép.
- Bắt buộc hay tùy chọn; giá trị mặc định.
- Điều kiện liên quan đến trường khác.
- Thông báo lỗi cho người dùng.

Các thông báo trong bảng trên là lời gợi ý để An thống nhất với Quang Huy. Không tự đặt quy tắc khác contract; nếu còn điểm chưa rõ, ghi thành câu hỏi cần trao đổi.

## 4. Bảng trạng thái giao diện

Với mỗi tình huống, An cần trả lời: **“Màn hình hiện gì?”** và **“Người dùng làm gì tiếp theo?”**

| Tình huống | Cách giao diện cần thể hiện |
| --- | --- |
| Đang chờ | Thông báo đang xử lý; quy định rõ nút gửi và kết quả cũ |
| Có đủ dữ liệu, lịch khả thi | Hiển thị lịch, chi phí, nguồn và các giả định |
| Thiếu dữ liệu, chưa xác minh | Hiển thị phần có được; chỉ rõ thông tin còn thiếu và giới hạn |
| Lịch không khả thi | Nêu điều kiện bị vi phạm để người dùng cân nhắc sửa |
| Không có dữ liệu để tạo lịch | Giải thích tình trạng, tránh hiển thị như đã có lịch |
| Lỗi đầu vào 422 | Chỉ ra trường cần sửa hoặc địa danh cần làm rõ |
| Lỗi 429 | Thông báo giới hạn yêu cầu; hướng dẫn chờ khi có thời gian chờ được cung cấp |
| Lỗi 503 | Giải thích dịch vụ không sẵn sàng, hết quota hoặc giới hạn tài nguyên theo mã lỗi |
| Lỗi 504 | Thông báo hết thời gian chờ; mô tả lựa chọn gửi lại yêu cầu |

### Hai trục trạng thái cần tách riêng

- **`status`:** `complete`, `partial`, `no_data` — dữ liệu đầy đủ, thiếu hay không có.
- **`feasibility`:** `feasible`, `unverified`, `infeasible` — lịch khả thi, chưa xác minh hay không khả thi.

Một lịch không khả thi vẫn có thể được API trả về bằng **HTTP 200**. Không có dữ liệu nghiệp vụ cũng có thể là HTTP 200 với `no_data/unverified`. Vì vậy, bảng cần mô tả riêng kết quả nghiệp vụ và lỗi API.

### Chi phí và hành vi khi lỗi

- Khoản chưa biết phải được thể hiện là chưa biết, không biến thành giá 0.
- Khi thiếu khoản chi phí bắt buộc, `total_range_vnd` là `null`; `known_subtotal_range_vnd` chỉ là phần đã biết. Không kết luận trong ngân sách chỉ từ phần tiền đã có.
- Lỗi 422 yêu cầu người dùng sửa hoặc làm rõ đầu vào; không retry tự động.
- Khi biết quota đã hết, không tự retry liên tục. Không dùng fixture thay kết quả live rồi hiển thị như dữ liệu thật.
- Lượt người dùng gửi lại mang toàn bộ request mới; nếu lượt đó lỗi, giữ kết quả trước và ghi rõ nó thuộc lần gửi trước.

Tuần này chỉ mô tả cách UI xử lý các tình huống; chưa yêu cầu lập trình cơ chế retry hoặc hủy yêu cầu.

## 5. Dữ liệu JSON mẫu

“Mock” hoặc “fixture” nghĩa là **dữ liệu giả lập nhưng có cấu trúc đúng theo API đã thiết kế**. An có thể bắt đầu từ ví dụ trong contract rồi điều chỉnh.

Cần chuẩn bị tối thiểu:

- **Hai request:** một chuyến khứ hồi (`round_trip`) và một chuyến một chiều (`one_way`).
- **Bốn tình huống phản hồi:** đầy đủ/khả thi; thiếu/chưa xác minh; không khả thi; lỗi đầu vào.

Ba tình huống kế hoạch đầu dùng `PlanResponse` với HTTP 200; lỗi đầu vào dùng error envelope của HTTP 422. Những lỗi 429/503/504 cần được mô tả trong bảng trạng thái ở trên; có thể bổ sung JSON nếu hữu ích, không bắt buộc mở rộng số fixture tuần này.

### Cách tự kiểm dữ liệu mẫu

- Đúng tên field, kiểu dữ liệu và cấu trúc theo contract v1.
- Request và response khớp về số ngày, số người, loại chuyến và dữ liệu liên quan.
- Các ID tham chiếu đến điểm dừng, chặng đi, nguồn và giả định tồn tại, khớp nhau.
- Phản hồi kế hoạch giả lập ghi `data_mode="fixture"`; prototype có nhãn **“Dữ liệu giả lập — chưa gọi API live”**.
- Giá trị `feasibility` ở ngoài response khớp với phần `validation`.
- Khoản chưa biết dùng `null` đúng field theo contract; không tự biến thành 0.

**Ví dụ cấu trúc:** `transport.intercity` là một object có `preference` và `label`, không phải chỉ một chuỗi `"car"`. Cần đọc schema trước khi tạo dữ liệu để tránh JSON nhìn hợp lý nhưng sai cấu trúc.

Đây là dữ liệu dùng cho prototype và chuẩn bị tích hợp; không phải bằng chứng backend hoặc API `/api/v2` đã chạy.

## 6. Gói bàn giao và phối hợp với Quang Huy

Có thể gom sản phẩm như sau. **Tên file bên dưới chỉ là gợi ý**, không bắt buộc tách thành đúng số file này:

```text
thu-an-sprint-1/
├── huong-dan.md          # Cách đọc bộ bàn giao, phần còn thiếu
├── flow.png             # Hoặc Mermaid trong Markdown/link sơ đồ
├── quy-tac-va-trang-thai.md
└── fixtures/
    ├── request-round-trip.json
    ├── request-one-way.json
    ├── response-complete.json
    ├── response-partial.json
    ├── response-infeasible.json
    └── error-invalid-input.json
```

Trong hướng dẫn bàn giao, ghi cách mở từng phần, tình huống tương ứng mỗi JSON, phần còn thiếu và câu hỏi đang vướng. File/link chia sẻ cần có quyền xem.

**Quang Huy dùng các đầu ra này để dựng Figma:** vị trí trường nhập, màn hình, component và cách trình bày. **An cung cấp quy tắc, thông báo và dữ liệu cho các màn đó.** Hai người trao đổi bản nháp sớm và đối chiếu để tránh Figma thiếu trường bắt buộc hoặc dữ liệu mẫu không có chỗ hiển thị.

## 7. Đọc tài liệu và mốc bàn giao

Đọc theo thứ tự:

1. [MVP v1](../scope/mvp-v1.md): user story và yêu cầu FR-01/02/08/10/11 để hiểu người dùng cần gì.
2. [Phần việc Sprint 1](../planning/SPRINT_01.md) và dòng P0-03 trên [WORKBOARD](../planning/WORKBOARD.md): xác định đầu ra tuần này.
3. [Domain v1](../srs/trip-domain-v1.md): quy tắc đầu vào, chuyến đi, trạng thái và chi phí.
4. [API contract v1](../architecture/api-contract-v1.md), **mục 2, 3, 4 và 7**: `PlanRequest`, `PlanResponse`, `BudgetSummary`, lỗi và ví dụ dữ liệu.

Scope/contract v0 chỉ phục vụ tìm hiểu mã spike; nguồn cho frontend mới là v1.

| Mốc | Việc cần có |
| --- | --- |
| 13–14/10 | Đọc v1, phác flow và bảng trường; trao đổi với Quang Huy |
| 15–16/10 | Chuẩn bị validation, bảng trạng thái và các JSON mẫu |
| **17/10** | Gửi gói nháp gồm bốn sản phẩm và hướng dẫn cách xem |
| **18/10** | Tự kiểm và đối chiếu với Figma/flow của Quang Huy |
| **19/10** | Sửa các điểm chưa khớp và bàn giao bản cuối sprint |

### Checklist trước khi bàn giao

- [ ] Có sơ đồ flow và giải thích nhánh sai đầu vào, chờ, lỗi, sửa và gửi lại.
- [ ] Có bảng validation đối chiếu toàn bộ `PlanRequest`.
- [ ] Có bảng trạng thái nêu nội dung hiển thị và thao tác tiếp theo.
- [ ] Có ít nhất hai request và bốn tình huống phản hồi theo contract v1.
- [ ] `status` và `feasibility` được mô tả riêng; chi phí thiếu không thành 0.
- [ ] Mock có nhãn, không bị trình bày như kết quả API live.
- [ ] Bộ tài liệu và dữ liệu khớp với bản nháp của Quang Huy.
- [ ] Có cách mở, quyền xem, phần còn thiếu và câu hỏi cần trao đổi.

Checklist dùng để tự kiểm bản nháp P0-03 tuần này; sự tồn tại của tài liệu không tự đóng toàn bộ task. Trạng thái và bằng chứng vẫn theo WORKBOARD.
