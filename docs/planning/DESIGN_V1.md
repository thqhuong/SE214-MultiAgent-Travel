# Thiết kế v1 — Tổng quan quyết định và tài liệu

> Thiết kế thống nhất ngày 07/10/2026 (Asia/Saigon), làm cơ sở triển khai chung cho nhóm. Bộ v1 mô tả sản phẩm đích; backend hiện tại vẫn là spike v0. [WORKBOARD](WORKBOARD.md) quản lý task; [CONFIRMATIONS](CONFIRMATIONS.md) tập trung các thông tin và điều kiện còn mở.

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

## Áp dụng và kiểm tra

Đọc scope → domain/API → ADR/system/provider → evaluation/traceability. Khi triển khai, kiểm thời gian đi/về nằm trong số ngày, mode thiếu nguồn không bị tự đổi, chi phí nhóm/phòng/đêm không bỏ sót, repair giữ hard constraints và baseline dùng cùng dữ liệu. Tên/type và semantics phải đồng bộ với contract; v0 được giữ làm nền migration.

Các ví dụ JSON, timeline, visit ranges, nguồn/tham chiếu và phép tính ngân sách là minh họa thiết kế có thể kiểm độc lập. Mermaid và ma trận 5 US + 11 FR + 7 NFR hỗ trợ đối chiếu module/ca nghiệm thu. Kiểm tài liệu không thay cho test app hoặc kết quả benchmark. Mỗi owner bàn giao cách kiểm và bằng chứng thực tế theo WORKBOARD; tài liệu mới không tự đóng task.
