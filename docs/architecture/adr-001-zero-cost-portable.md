# ADR-001: Kiến trúc demo 0 đồng và backend có thể đổi host

> **Liên quan v1:** [ADR-002](adr-002-planning-and-agent-design.md) làm rõ agent/validator, semantics chuyến đi và chọn SQLite FTS5 + BM25. Thiết kế v1 đã thống nhất ngày **07/10/2026**; ADR-001 tiếp tục là căn cứ chi phí/host. Backend hiện có là spike v0, chưa triển khai các mở rộng v1.

| Thuộc tính | Giá trị |
| --- | --- |
| Ngày | 04/10/2026 |
| Trạng thái | **Đã thống nhất thiết kế ngày 07/10/2026; chưa triển khai đầy đủ thiết kế v1** |
| Người quyết định phạm vi/chi phí | Trần Hữu Quốc Hướng, trưởng nhóm |
| Phạm vi | Đồ án Multi-Agent du lịch SE214, không áp dụng cho seminar hoặc phần thực hành |

Các thông tin cần xác nhận trước vận hành live được theo dõi tại [CONFIRMATIONS](../planning/CONFIRMATIONS.md); cổng kiểm kỹ thuật ở dưới là điều kiện bắt buộc trước demo.

## Bối cảnh

Demo phải dùng dữ liệu địa điểm/tuyến từ API ngoài, nhận điểm đến trên toàn Việt Nam và không để nhóm trả tiền hoặc mất ứng dụng khi không còn dùng được Cloud Run. Dịch vụ miễn phí có thể ngủ, hết quota hoặc đổi điều khoản; vì vậy chi phí và khả năng thoát khỏi host phải là ràng buộc thiết kế, không phải việc xử lý sau cùng. Đây là đồ án học kỳ, không phải dịch vụ sản xuất có SLA.

## Quyết định

1. **Frontend:** React + TypeScript + Vite, build tĩnh lên [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/). UI/UX được phác thảo trong Figma; Figma không nằm trong runtime.
2. **Backend:** Python + FastAPI + Pydantic + LangGraph, đóng gói bằng Dockerfile/OCI image tiêu chuẩn lưu trong repo. Host mặc định là [Render Free](https://render.com/docs/free) **chỉ khi tài khoản không thêm phương thức thanh toán**. Image chạy local bằng cùng biến môi trường; Cloud Run chỉ là host thay thế tùy chọn sau một cổng kiểm tra không phát sinh chi phí, không phải dependency bắt buộc.
3. **Dữ liệu live:** adapter cho geocoding, POI và directions từ [HeiGIT/openrouteservice](https://api.heigit.org/) với Standard API key miễn phí. Backend chuyển kết quả về schema nội bộ, gắn nguồn và thời điểm, giới hạn lượng truy vấn. OpenStreetMap là nguồn nền; giao diện phải [ghi công OSM và giấy phép](https://www.openstreetmap.org/copyright). Chất lượng dữ liệu từng vùng và mode tuyến phải được kiểm bằng smoke test có bằng chứng trước khi công bố hỗ trợ live.
4. **LLM:** Gemini Developer API ở [Free tier](https://ai.google.dev/gemini-api/docs/pricing), không bật billing trả phí. Chỉ dùng để tổng hợp/giải thích dựa trên dữ liệu có nguồn; không cho model tự tạo POI, giá thực, giờ mở cửa hay lịch xe. Cấu hình trần token/lượt gọi và xử lý quota/429.
5. **RAG:** corpus nhỏ, ít biến động, do nhóm viết hoặc có quyền tái sử dụng, đóng gói cùng image dưới dạng index đọc-only. V0 để mở lựa chọn BM25/SQLite FTS; [ADR-002](adr-002-planning-and-agent-design.md) cụ thể hóa thiết kế v1 thành SQLite FTS5 + BM25. Thiếu tài liệu RAG của một địa phương không loại địa phương đó khỏi sản phẩm. Mỗi trích dẫn có tên nguồn, link, giấy phép/ghi công; [Wikivoyage](https://en.wikivoyage.org/wiki/Wikivoyage:Copyleft) chỉ được nhập khi đáp ứng quyền tái sử dụng và ghi công.
6. **Lưu trạng thái:** không có tài khoản người dùng hay lưu lịch trình server-side ở MVP. Một lượt chạy LangGraph giữ state trong request; khi sửa điều kiện, frontend gửi yêu cầu đã cập nhật và backend lập lại. Không có PostgreSQL, Redis hay dịch vụ Google đặc thù trong đường chạy bắt buộc.

```mermaid
flowchart LR
    U["Người dùng"] --> F["React/TypeScript/Vite<br/>Cloudflare Pages Free"]
    F -->|HTTPS, JSON| B["FastAPI/Pydantic<br/>LangGraph<br/>OCI image"]
    B --> P["HeiGIT<br/>địa danh, POI, tuyến"]
    B --> L["Gemini Free<br/>tổng hợp có kiểm soát"]
    B --> R["RAG index đọc-only<br/>corpus có giấy phép"]
    H1["Render Free: host mặc định"] -.-> B
    H2["Local / Cloud Run: thay thế"] -.-> B
```

### Ranh giới module cần giữ để chia việc

| Ranh giới | Trách nhiệm | Không được làm |
| --- | --- | --- |
| `PlacesProvider` | tìm/chuẩn hóa địa danh và POI, xuất provenance | trả POI do LLM tự suy diễn như dữ liệu thật. |
| `RouteProvider` | trả quãng đường/thời gian cho mode được provider hỗ trợ | biến tuyến ô tô thành lịch xe khách, tàu, máy bay. |
| `KnowledgeRetriever` | tìm đoạn tài liệu có license/nguồn để bổ trợ mô tả | coi corpus ít địa phương là whitelist sản phẩm. |
| `TextModel` | tóm tắt/giải thích với schema đầu ra, ngân sách token | nhận PII hoặc được quyền quyết định nguồn/giá có thật. |
| `Coordinator` | kiểm input, điều phối các agent, giới hạn vòng, xử lý lỗi | phụ thuộc SDK triển khai của Render/Cloud Run. |
| `API` | hợp đồng JSON, lỗi ổn định, lọc secret/PII, điều tiết request | lưu state bắt buộc trên filesystem tạm của host. |

Các tên interface trên là **ranh giới thiết kế**, chưa phải class/file đã tồn tại. Chi tiết trường và mã lỗi: [API contract v0](api-contract-v0.md).

## Cổng an toàn trước khi bật demo live

| Kiểm tra | Bằng chứng cần lưu | Nếu không đạt |
| --- | --- | --- |
| Cloudflare Pages đang ở Free, giới hạn build/bandwidth phù hợp | ảnh dashboard đã che ID/secret và ngày kiểm tra | chạy frontend local hoặc dừng công khai. |
| Render service Free, không gắn phương thức thanh toán | ảnh dashboard đã che thông tin nhạy cảm | không deploy lên tài khoản đó. |
| HeiGIT Standard key, quota/điều khoản và attribution hiện hành | ảnh dashboard + log thử Bắc–Trung–Nam không chứa key | không tuyên bố live toàn quốc; dùng local/fake có nhãn để test và tìm nguồn 0 đồng khác qua ADR mới. |
| Gemini key là Free tier, không liên kết billing trả phí | ảnh dashboard + test quota/error đã ẩn prompt nhạy cảm | vô hiệu hóa lời giải thích LLM, không tự chuyển paid tier. |
| Không có secret trong repo/frontend/log; đầu vào PII không đến Gemini Free | secret scan + unit/integration tests | chặn demo live cho đến khi sửa. |
| Image và cấu hình không gọi dịch vụ đặc thù Google | chạy cùng image local/Render và health check | sửa phụ thuộc trước khi cân nhắc Cloud Run. |

Nhóm theo dõi quota và giới hạn request ở ứng dụng, nhưng **rate limit trong RAM không thay thế cổng billing/no-payment-method**. Nếu hết quota, trả lỗi rõ và dừng gọi tiếp, không tự nâng cấp gói hoặc đổi provider có nguy cơ tính phí. Điều khoản có thể đổi; kiểm lại trước từng mốc demo.

## Hệ quả và đánh đổi

- [Render Free có thể ngủ sau 15 phút và mất thay đổi trên filesystem khi restart/redeploy](https://render.com/docs/free). Người dùng có thể gặp cold start; frontend cần trạng thái chờ, nhóm có phương án chạy local. Không lưu index RAG được tạo lúc runtime hay lịch trình cần giữ trên ổ cục bộ của Render.
- Không có DB giúp di chuyển host nhanh và tránh chi phí, nhưng người dùng không có lịch sử server-side. Frontend chỉ giữ trạng thái tạm trong phiên trình duyệt; làm mới trang có thể mất kết quả.
- HeiGIT/OSM miễn phí tạo được demo có nguồn, nhưng độ phủ POI không đồng đều; thiếu dữ liệu phải hiện thành `partial`/lỗi rõ. Không dùng 2–3 ca nghiệm thu để tuyên bố mọi nơi có đủ dữ liệu.
- Gemini Free có giới hạn quota và [điều khoản sử dụng dữ liệu cần xét kỹ](https://ai.google.dev/gemini-api/terms). UI tránh hỏi địa chỉ nhà/số điện thoại; backend lọc hoặc từ chối dữ liệu nhạy cảm trước khi gọi model, không log prompt thô.
- Chi phí ăn ở/di chuyển thường không có giá live hợp lệ. Tổng chỉ được gọi “ước tính” khi căn cứ rõ; hạng mục không định giá phải để trống/chưa có dữ liệu, không tự bịa.

## Phương án đã loại hoặc hoãn

| Phương án | Lý do |
| --- | --- |
| Google Maps Platform làm nguồn bắt buộc | Không phù hợp cổng 0 đồng không gắn billing; không cần cho luồng MVP đã chọn. |
| Cloud Run làm host bắt buộc | [Google Cloud Free Tier vẫn gắn Cloud Billing](https://docs.cloud.google.com/docs/get-started/learn-about-billing); Free Trial không phải bảo đảm 0 đồng sau này. Chỉ được thử tùy chọn khi đáp ứng cổng an toàn riêng. |
| PostgreSQL/Redis/Cloud SQL/Vertex AI/Cloud Storage | Không cần cho lượt lập kế hoạch stateless v0, làm tăng vận hành và ràng buộc host. |
| Kho POI/vector DB toàn quốc | Tốn công thu thập, có rủi ro giấy phép và chi phí; chỉ lấy live dữ liệu quan trọng, RAG cục bộ nhỏ. |
| Thay HeiGIT bằng API “có free tier” khác mà chưa rà điều khoản | Free tier không đồng nghĩa chặn phí cứng; mọi thay đổi provider cần ADR, thử quota/điều khoản rồi trưởng nhóm duyệt. |

## Điều kiện xem lại ADR

Nếu spike P1 cho thấy HeiGIT không đáp ứng geocoding/POI/route tại nhiều ca đại diện, Render không còn Free đúng nghĩa, Gemini không còn Free an toàn, hoặc có yêu cầu lưu lịch sử từ giảng viên, nhóm phải ghi ADR mới. Không đổi stack âm thầm để giữ deadline.
