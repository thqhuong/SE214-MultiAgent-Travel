# Backend spike P1 (chỉ để tích hợp và kiểm thử)

Backend gồm FastAPI, Pydantic và graph hữu hạn `Coordinator → POI → Planning → Budget`. API v0 bám [`api-contract-v0.md`](../docs/architecture/api-contract-v0.md). **Chưa tích hợp HeiGIT, Gemini, RAG, tuyến đường, giá thực hoặc vòng lập lại kế hoạch khi vượt ngân sách.** Planning hiện chưa dùng sở thích/khung giờ để xếp lịch; kết quả fixture chỉ minh họa luồng tích hợp, không chứng minh lịch trình thỏa các ràng buộc này. Graph P1 chạy đúng một lượt (4 node), nên giới hạn tối đa 2 lượt của contract chưa được sử dụng. Vì thế cấu hình mặc định `production/live` cho `/api/v1/plans` và `/api/v1/places/search` trả `503 PROVIDER_UNAVAILABLE`; `/healthz` vẫn trả `200` vì chỉ kiểm tiến trình.

## Ranh giới với thiết kế đích v1

[API contract v1](../docs/architecture/api-contract-v1.md) quy định thiết kế đích `/api/v2`, bổ sung phương tiện liên tỉnh/tại chỗ, timeline, manifest chi phí và tính khả thi. [Thiết kế hệ thống](../docs/architecture/system-design-v1.md) mô tả ports/DI, PlanValidator và vòng repair cần triển khai. **`/api/v2` đã có route và schema theo contract, chạy bằng dữ liệu mẫu và bộ dựng kế hoạch tạm (xem mục bên dưới); validator/agent/RAG v1 chưa được triển khai.**

Thứ tự migration: giữ test và hành vi `/api/v1`; thêm domain/validators v1 độc lập trước; thêm ports/provider capability, graph repair và route `/api/v2`; tích hợp client v2 theo cùng contract; chạy [giao thức đánh giá](../docs/evaluation/protocol-v1.md) rồi mới công bố chất lượng. Không đổi schema `/api/v1` âm thầm hoặc lấy fixture để tự nhận live. Task/Owner ở [WORKBOARD](../docs/planning/WORKBOARD.md); điều kiện dịch vụ và artifact trước live/benchmark ở [CONFIRMATIONS](../docs/planning/CONFIRMATIONS.md).

## Chạy local (PowerShell)

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e '.[dev]'
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Nếu máy không có Python 3.11, dùng Python ≥3.11 đang có; CI dự kiến chạy 3.11. Swagger tại `http://127.0.0.1:8000/docs`; health check tại `http://127.0.0.1:8000/healthz`. `.env.example` chỉ là mẫu, app không tự nạp file này.

Frontend khác origin chỉ gọi được API khi đặt `SE214_ALLOWED_ORIGINS` thành danh sách origin chính xác, cách nhau bằng dấu phẩy (ví dụ `http://localhost:5173`). Không dùng `*` cho bản public.

Muốn xem **fixture chỉ trên máy phát triển**, đặt hai biến trước khi khởi chạy:

```powershell
$env:SE214_ENV = 'development'
$env:SE214_DATA_MODE = 'fixture'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Fixture chỉ gồm vài địa điểm kiểm thử, POI nhãn tổng hợp và `data_mode=fixture` trong response. `transport.selected_mode="suggest"` nghĩa là người dùng yêu cầu hệ thống gợi ý nhưng spike **chưa đưa ra phương tiện cụ thể**; `route_support="unavailable"` và warning nêu rõ. Không deploy mode này công khai hoặc dùng làm bằng chứng dữ liệu du lịch thực. `production/fixture` bị từ chối ngay khi khởi tạo. Sau khi thử, xóa hai biến PowerShell hoặc đặt lại `production/live`.

## API `/api/v2` với dữ liệu mẫu (issue #11)

`/api/v2` chạy song song `/api/v1`; v1 giữ nguyên. Endpoint: `GET /api/v2/capabilities`, `GET /api/v2/places/search?q=...&limit=5`, `POST /api/v2/plans`. Với mặc định `production/live`, capabilities báo mọi mode `unavailable`, search/plans trả `503 PROVIDER_UNAVAILABLE` vì chưa có adapter live.

Chạy local để frontend gọi (PowerShell, từ thư mục `backend`):

```powershell
$env:SE214_ENV = 'development'
$env:SE214_DATA_MODE = 'fixture'
$env:SE214_ALLOWED_ORIGINS = 'http://localhost:5173'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Thử nhanh bằng request mẫu:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v2/places/search?q=ninh
Invoke-RestMethod http://127.0.0.1:8000/api/v2/plans -Method Post -ContentType 'application/json; charset=utf-8' -InFile examples\v2\plan_request.json
```

- Dữ liệu mẫu: [`app/data/dev_fixture/`](app/data/dev_fixture/). Ví dụ gửi/nhận và ghi chú cho từng người: [`examples/v2/`](examples/v2/README.md).
- `POST /api/v2/plans` hiện dùng **kết quả tạm** (`DraftPlanService`). Bản tạm luôn gắn warning `DRAFT_PLANNER` và không bao giờ trả `feasible`. Nó chỉ trả `infeasible` khi chính nó phát hiện được vi phạm (vượt khung ngày, vượt giới hạn di chuyển, vượt ngân sách theo cận trên).
- Địa danh mơ hồ hoặc không tìm thấy trả `422 LOCATION_AMBIGUOUS` kèm `details.suggestions`. Hệ thống không tự chọn kết quả đầu tiên.
- Mode thiếu thời gian (ví dụ coach Hà Nội–Ninh Bình) thì chặng đó `route_support=unavailable`, `duration_minutes_range=null`, và các giờ phụ thuộc là `null`. Thời gian ô tô chỉ xuất hiện như tham khảo trong `explanations`.

## Docker/Render

```powershell
docker build -t se214-api .
docker run --rm -p 8000:8000 se214-api
```

Image mặc định `production/live`, không chứa key hay dữ liệu cần ghi lâu dài; có thể chạy ở local hoặc Render với cùng image. Render dùng `PORT` do host cấp và health path `/healthz`. Việc build/chạy Docker không chứng minh API dữ liệu đã dùng được: muốn demo live cần adapter HeiGIT được kiểm chứng, key Free tier, quota và cơ chế lỗi/attribution trước. CI hiện chỉ có `workflow_dispatch` để tránh tự tiêu phút Actions của repo private trước khi nhóm kiểm cổng chi phí; chạy test local là bằng chứng P1 hiện tại.
