# Ghi chú tiếp nhận đồ thị lập lịch 4 bước LangGraph (v0)

- **Người lập:** Nguyễn Ngọc Thu An (Phụ trách Dữ liệu / RAG / LangGraph)
- **Ngày lập:** 15/10/2026
- **Mã nhiệm vụ:** `P1-02` (Ghi chú tiếp nhận v0 — xem [WORKBOARD.md](../planning/WORKBOARD.md))
- **Tài liệu tham chiếu:** [api-contract-v0.md](api-contract-v0.md), [system-design-v1.md](system-design-v1.md), code hiện có tại `app/agents/planning_graph.py`

> [!NOTE]
> **Tài liệu phân tích đồ thị lập lịch LangGraph v0** do Thu An thực hiện theo phân công khởi động ngày 06/10/2026. Theo phân công hiện hành ngày 11/10/2026, Thu An chuyên trách mảng Frontend (`P0-03`), nhiệm vụ `P1-02` (LangGraph Coordinator & Graph Repair Loop) do Trưởng nhóm Quốc Hướng chủ trì. Phân tích 4 nút tuần tự trong tài liệu này là cơ sở kỹ thuật chính xác cho việc nâng cấp Coordinator v1 trong Sprint 2.


---

## 1. Hiện trạng code spike v0 (`app/agents/planning_graph.py`)

Hệ thống lập lịch nháp hiện tại được xây dựng bằng thư viện **LangGraph**, cấu trúc đồ thị hữu hạn gồm **4 nút chạy tuần tự đúng một lượt** (không lặp):

$$\text{START} \longrightarrow \text{coordinator} \longrightarrow \text{poi\_agent} \longrightarrow \text{planning\_agent} \longrightarrow \text{budget\_agent} \longrightarrow \text{END}$$

Trạng thái dữ liệu truyền qua các nút được lưu trữ trong đối tượng `PlanState` (sống trong RAM của từng lượt yêu cầu, không lưu database).

---

## 2. Bảng phân tích chi tiết 4 nút xử lý

| Tên nút (Agent) | Vai trò & Nhiệm vụ | Dữ liệu đầu vào (`State`) | Dữ liệu đầu ra sinh ra | Điểm đang làm giả lập tạm thời (`Fixture`) | Điểm còn thiếu cần làm thật ở v1 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`coordinator`**<br>*(Điều phối viên)* | - Tiếp nhận yêu cầu của người dùng.<br>- Phân giải nơi đi/đến thành tọa độ.<br>- Ghi nhận phương tiện di chuyển. | `request: PlanRequest`<br>(gồm origin, destination, days, travelers, budget, transport). | - `origin: ResolvedPlace`<br>- `destination: ResolvedPlace`<br>- `sources: list[SourceRef]`<br>- `transport: TransportSummary` | - Tra cứu tọa độ trong danh sách 5 tỉnh/thành mẫu cố định trong code (`_FIXTURE_PLACES`), chưa kết nối bản đồ thật.<br>- Phương tiện gán cảnh báo `route_support="unavailable"`. | - Cần kết nối dịch vụ geocoding thật (HeiGIT).<br>- Cần xử lý trường hợp tên địa danh mơ hồ (ví dụ nhập "Tân Phú" phải yêu cầu chọn quận/tỉnh). |
| **`poi_agent`**<br>*(Trợ lý điểm đến)* | - Tìm kiếm các địa điểm tham quan tại nơi đến.<br>- Trả về danh sách tối đa 10 điểm. | `destination: ResolvedPlace`<br>(tọa độ và tỉnh thành nơi đến). | - `pois: list[PoiCandidate]`<br>- `sources` (bổ sung nguồn POI). | - Điểm tham quan là nhãn mẫu tự tạo trong code.<br>- Riêng "Hội An" được cố tình trả về danh sách rỗng `[]` để thử nghiệm trường hợp không có dữ liệu. | - Chưa lọc theo sở thích của người dùng (`interests` như ẩm thực, thiên nhiên).<br>- Chưa có cơ chế lọc trùng (deduplication) cho các điểm gần nhau $< 30\text{ m}$. |
| **`planning_agent`**<br>*(Trợ lý lập lịch)* | - Phân bổ các điểm tham quan vào từng ngày (1–5 ngày).<br>- Tạo danh sách các điểm dừng (`stops`). | - `request: PlanRequest`<br>- `pois: list[PoiCandidate]` | `days: list[ItineraryDay]`<br>(mỗi ngày gồm danh sách stops, legs trống, ghi chú). | - Điểm nào cũng gán cứng thời gian tham quan là **90 phút**.<br>- Danh sách chặng di chuyển (`legs`) đang để rỗng `[]`. | - Chưa có khung giờ cụ thể trong ngày (sáng/chiều).<br>- Chưa tính thời gian và quãng đường đi lại giữa các điểm.<br>- Chưa có điểm neo xuất phát, khách sạn nghỉ đêm và quay về. |
| **`budget_agent`**<br>*(Trợ lý chi phí)* | - Tạo bảng kê chi phí chuyến đi.<br>- Đính kèm các thông báo và cảnh báo chất lượng dữ liệu. | - `request: PlanRequest`<br>- `pois: list[PoiCandidate]`<br>- `days: list[ItineraryDay]` | - `budget: BudgetSummary`<br>- `warnings: list[WarningRef]`<br>- `status: "partial" \| "no_data"` | - Cả 4 khoản chi phí (*di chuyển, lưu trú, ăn uống, tham quan*) đều để trống `amount_vnd=None` và gán nhãn `unavailable`. | - Chưa có bảng giá định mức (Cost Catalog).<br>- Khi chi phí vượt quá số tiền của khách, **chưa có cơ chế tự động quay lại nút `planning_agent` để sửa lịch trình**. |

---

## 3. Kết quả kiểm tra tính bất biến (Verification)

Trong tệp kiểm thử `tests/unit/test_contracts.py` (hàm `test_graph_is_acyclic_and_ends_after_four_nodes`):
- Đồ thị được chứng minh là chạy đúng 4 bước theo thứ tự định sẵn: `coordinator -> poi_agent -> planning_agent -> budget_agent`.
- Số bước đếm (`step_count`) sau khi kết thúc luôn bằng 4.
- Không phát sinh vòng lặp vô tận (được bảo vệ bởi giới hạn đệ quy `recursion_limit=10`).

---

## 4. Điểm bàn giao và phối hợp với Quang Huy (Backend / DevOps)

- **Thu An đảm nhận:** Quản lý toàn bộ logic bên trong class `PlanService` và đồ thị LangGraph (`app/agents/planning_graph.py`). Đảm bảo dữ liệu đầu ra tuân thủ đúng định dạng `PlanResponse` quy định trong `app/models/contracts.py`.
- **Quang Huy đảm nhận:** Viết API route nhận request từ người dùng, truyền vào cho `PlanService.plan()`, cấu hình môi trường Docker và các adapter kết nối dịch vụ ngoài (`PlacesProvider`).
- **Thống nhất:** Khi chạy ở môi trường phát triển local, sử dụng cờ `$env:SE214_DATA_MODE = 'fixture'` để kiểm thử luồng nội bộ mà không cần phụ thuộc vào API key ngoài.

---

## 5. Định hướng nâng cấp sau Seminar (Thiết kế v1)

Sau khi hoàn thành đợt Seminar, Thu An sẽ phối hợp nâng cấp luồng xử lý từ spike v0 lên v1:
1. **Thêm vòng lặp sửa lỗi (Repair Loop):** Nếu `budget_agent` hoặc bộ kiểm duyệt `PlanValidator` phát hiện vi phạm (vượt ngân sách hoặc lố giờ), hệ thống sẽ gửi yêu cầu sửa (`RepairRequest`) quay lại `planning_agent` để đổi địa điểm (tối đa 2 lần sửa).
2. **Tích hợp RAG bằng SQLite FTS5:** Tìm kiếm các đoạn văn cẩm nang du lịch từ Wikivoyage gắn vào kết quả trả về (`rag_citations`) có trích dẫn nguồn đầy đủ.
