# Thiết kế v1 — Bản sửa để Quốc Hướng review

> Ngày 07/10/2026 (Asia/Saigon). Người dùng đã giao AI tự chọn phương án sửa sau phản biện tech stack và tài liệu. Đây là **đề xuất trên branch riêng**, chưa được merge, chưa xác nhận owner nhận việc và không chứng minh sản phẩm đã triển khai v1. Quốc Hướng là người kiểm duyệt duy nhất. Hạn và rubric hiện hành của giảng viên vẫn chờ xác nhận.

## Mục tiêu và lựa chọn

Giữ phạm vi nhận địa danh Việt Nam bất kỳ, chuyến 1–5 ngày, điểm xuất phát cùng hoặc khác tỉnh, ngân sách tổng cho nhóm và phương tiện người dùng chọn/gợi ý. Làm rõ tính khả thi, dữ liệu thiếu, quyền quyết định của agent và cách đánh giá giá trị kiến trúc. Không thêm booking, thanh toán, tài khoản người dùng hoặc kho POI toàn quốc.

- Giữ Python/FastAPI/Pydantic/LangGraph, React/TypeScript/Vite, Docker, Cloudflare Pages Free và Render Free. Gemini Free là thành phần tùy chọn có kiểm soát; logic số học và ràng buộc cứng chạy bằng code.
- Chọn **SQLite FTS5 + BM25**, index đọc-only đóng gói cùng image, chuẩn hóa tên/dấu và alias tiếng Việt. Không thêm vector DB/Redis/DB lưu phiên.
- Chọn chuyến **khứ hồi mặc định**, có lựa chọn một chiều. `days` gồm ngày đi/về; chỉ xếp di chuyển trong khung giờ ngày, chưa lập lịch di chuyển qua đêm. Không âm thầm đổi số ngày, ngân sách hay phương tiện.
- Tách phương tiện liên tỉnh và phương tiện tại điểm đến. Mode không có nguồn thời gian phù hợp chỉ tạo đề xuất có giả định/chưa xác minh; không xác nhận lịch khả thi từ tuyến tham khảo đường bộ.
- Mỗi ngày có điểm neo đầu/cuối, `stop_id` duy nhất, giờ đến/rời và legs nối đúng ID. Mỗi POI có range thời lượng dương đã khóa trước planning; repair không rút dưới minimum. Chỗ nghỉ dùng khu vực lưu trú làm điểm neo ước tính, không tự tạo khách sạn/booking.
- Tách **tính khả thi** (`feasible`, `unverified`, `infeasible`) khỏi **độ đầy đủ dữ liệu** (`complete`, `partial`, `no_data`). `feasible` là khả thi theo dữ liệu và giả định được công khai, không phải bảo đảm ngoài đời. Thiếu thời gian một chặng bắt buộc không thể kết luận `feasible`.
- Chi phí có tập hạng mục bắt buộc sinh từ chuyến đi, quantity/unit/unit-price, giả định và nguồn. Khoản có số lượng 0 là `not_applicable`, không phải `unavailable`. Có khoảng ước tính và kiểm ngân sách theo cận trên; thiếu khoản bắt buộc thì tổng là null.
- Có `PlanValidator` độc lập kiểm ràng buộc/nguồn/tham chiếu/số học. Budget trả repair có cấu trúc; Planning đổi phương án trong ràng buộc; Coordinator giới hạn **1 lượt đầu + tối đa 2 lượt sửa**, giữ phương án tốt nhất và dừng khi không tiến bộ.
- POI search theo khu vực/cụm đã resolve, tối đa 6 truy vấn/request, không lấy một centroid làm đại diện phủ tỉnh. API hosted phải theo giới hạn/provider capability hiện hành, không suy tính năng self-host thành tính năng Standard.
- Trần thiết kế mỗi request: **32 tổng outbound HTTP calls** (`external_http_calls`, gồm địa lý/model/token-count từ xa và mọi retry), **5 lượt suy luận model** (`model_calls`, tập con của tổng HTTP), **16.000 tổng input + output tokens suy luận**, **90 giây deadline warm request**, **2 plan request đang chạy/instance**. Không cộng model calls lần nữa vào tổng HTTP. Đây là trần bảo vệ/target thiết kế; quota tài khoản thấp hơn luôn được ưu tiên. Cold start báo riêng; không cam kết SLA sản xuất. Optional explanation bị bỏ trước khi hết ngân sách tài nguyên.
- Đánh giá trên 12 scenario cố định; baseline heuristic và một planner LLM dùng **cùng dữ liệu**; cấu hình nhiều agent bật/tắt RAG. Chạy lặp 3 lần cấu hình có LLM, công bố cả ca lỗi và không gán mặc định nhiều agent tốt hơn. Snapshot chỉ là dữ liệu benchmark có nhãn; live smoke tách riêng.

## API và tài liệu

Hợp đồng thiết kế mới dùng `/api/v2`. `/api/v1` và [contract v0](../architecture/api-contract-v0.md) giữ vai trò nền spike hiện có. Không tuyên bố backend phục vụ `/api/v2` trước khi có triển khai và test tương ứng. Thay đổi request/response không được ngầm gán vào API đang chạy.

| Tài liệu | Trách nhiệm |
| --- | --- |
| [Scope v1](../scope/mvp-v1.md) | Giá trị, ranh giới, FR/NFR và tiêu chí chấp nhận. |
| [Domain chuyến đi](../srs/trip-domain-v1.md) | Timeline, hard/soft constraints, ngân sách, thiếu dữ liệu và ví dụ tính. |
| [API contract v1](../architecture/api-contract-v1.md) | Schema đích `/api/v2`, ID, lỗi và migration v0. |
| [ADR-002](../architecture/adr-002-planning-and-agent-design.md) | Lý do chọn agent/validator/retrieval và phương án so sánh. |
| [Thiết kế hệ thống](../architecture/system-design-v1.md) | Ports, DI, chiều phụ thuộc, state machine, repair và guardrails. |
| [Chính sách provider/RAG](../data/provider-policy-v1.md) | Phạm vi tìm, mode, nguồn, freshness, RAG và quota. |
| [Giao thức đánh giá](../evaluation/protocol-v1.md) | Baseline, ablation, rubric, repeatability và gates. |
| [12 ca đánh giá](../evaluation/cases-v1.md) | Input/điều kiện dữ liệu/kết quả mong đợi có thể kiểm. |
| [Truy vết](../srs/traceability-v1.md) | US → FR/NFR → module/contract → ca nghiệm thu. |

## Kế hoạch sửa và kiểm tra tài liệu

- [x] Viết scope/domain/API v1 với các quyết định trên; giữ contract v0 là nền spike.
- [x] Viết ADR, mô hình agent và chính sách dữ liệu, đồng bộ tên/type với contract.
- [x] Viết giao thức đánh giá, 12 ca và ma trận truy vết; target chờ Hướng review, manifest/gold chưa được khóa thực tế và không điền kết quả chưa đo.
- [x] Đồng bộ README/backend README/WORKBOARD, giữ Owner/trạng thái/split seminar hiện có.
- [x] Kiểm local links, JSON minh họa, bảng yêu cầu, consistency, Mermaid và diff; review độc lập toàn bộ đề xuất.
- [x] Commit/push branch `docs/se214-design-v1` và mở [draft PR #2](https://github.com/thqhuong/SE214-MultiAgent-Travel/pull/2) về `develop` để Quốc Hướng review; chưa merge.

Kiểm tra tài liệu: 19 file, 144 liên kết local, 4 ví dụ JSON, 5 sơ đồ Mermaid và 23 US/FR/NFR; ví dụ API v2 đã kiểm clock, visit range, ID/nguồn và tổng 580.000–740.000 VND. Review độc lập tại `b83cd65` đã khép lỗi minimum thời lượng POI và cách diễn đạt sở thích mềm; không còn finding chưa xử lý. Các kiểm tra này xác minh đề xuất, không phải test app hoặc benchmark. Runtime code không đổi; 5 file đang sửa ở checkout gốc giữ nguyên hash.

## Thứ tự review

Đọc scope → domain/API → ADR/system/provider → evaluation/traceability. Review đặc biệt: thời gian đi/về có tính trong số ngày; mode thiếu dữ liệu không bị tự đổi; chi phí nhóm/phòng/đêm không bỏ sót; vòng sửa không nới hard constraints; baseline dùng dữ liệu giống nhau. Phần thực thi được migration dần sau khi đề xuất được duyệt; workboard không tự đổi task thành `Xong`.
