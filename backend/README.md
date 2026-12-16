# Backend spike P1 (chỉ để tích hợp và kiểm thử)

**SCRUM-52 · API v2 hiện hành trên PR #41.** Xem [cách chạy live, dự phòng và kiểm thử](../docs/planning/figma-52/README.md). Backend dùng Gemini, ORS, RAG và có thể trả đường đi của từng chặng qua `route_polyline`. Những mô tả về spike dưới đây lưu lại giai đoạn trước.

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

## Adapter Free tier HeiGIT/ORS + Gemini (S3)

Adapter nằm trong [`app/adapters/`](app/adapters/): `ors.py` (gateway `https://api.heigit.org`: geocode `/pelias/v1/search`, POI `/openpoiservice/v0/pois`, định tuyến `/openrouteservice/v2/directions/{profile}`; domain cũ `api.openrouteservice.org` đã trả 410) và `gemini.py` (`generateContent`, port `TextModel` ở `app/core/text_model.py`). Key chỉ đọc từ biến môi trường `SE214_ORS_API_KEY`, `SE214_GEMINI_API_KEY` (xem `.env.example`), gửi qua header, không nằm trong URL/log/response. Không có key thì adapter tắt; `GET /api/v2/capabilities` có thêm `providers` báo `unavailable`, và chế độ fixture giữ nguyên, không gọi provider thật.

```powershell
$env:SE214_ENV = 'development'
$env:SE214_DATA_MODE = 'live'
$env:SE214_ORS_API_KEY = '<key HeiGIT của bạn>'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

- **Giới hạn mỗi request** (`app/core/budget.py`): tối đa 6 lượt search (geocode + POI, tính cả retry), 32 HTTP ra ngoài, 5 lượt gọi model, 16.000 token, deadline 90 giây. Request vượt giới hạn bị chặn trước khi gửi và trả `503 RESOURCE_BUDGET_EXHAUSTED`, không cắt bớt kết quả âm thầm. Tối đa 2 plan chạy đồng thời; plan thứ ba trả `429 REQUEST_LIMIT_REACHED` kèm `Retry-After`.
- **Chuẩn hóa lỗi upstream** (`app/adapters/http.py`): 429 của provider → `503 PROVIDER_QUOTA_EXHAUSTED` kèm `Retry-After` nếu biết; quota ngày đã hết (403 "quota", hoặc quota `PerDay` của Gemini) → cùng mã nhưng `retryable=false`; key sai/provider sập/payload hỏng → `503 PROVIDER_UNAVAILABLE`; timeout hoặc upstream 504 → `504 PROVIDER_TIMEOUT`; hết deadline → `504 REQUEST_DEADLINE_EXCEEDED`. Lỗi 5xx/mất kết nối được retry đúng 1 lần (lần retry cũng bị tính vào giới hạn); 429 và timeout không retry. Body upstream không bao giờ được trả về client.
- Chế độ live chạy qua `CoordinatorPlanServiceV2` và tự động nối `GeminiTextModel` vào `LLMPlanningAgentV2` khi có `SE214_GEMINI_API_KEY`; khi thiếu model key hoặc model lỗi, hệ thống hạ cấp an toàn về bộ lập lịch heuristic kèm cảnh báo `MODEL_UNAVAILABLE`. Chặng nội vùng hiện báo `route_support=unavailable` vì ORS chỉ định tuyến theo cặp tọa độ cụ thể; motorbike là `road_reference_only`, còn coach/train/flight là `unavailable`.
- Backend live dùng Gemini 3.5 Flash-Lite mặc định. Có thể chọn model khác qua `SE214_GEMINI_MODEL` khi project của khóa đã được xác minh ở Free Tier. Khi tái lập benchmark live, chỉ định model trong log của bộ kết quả bằng cờ `--model`. Dùng thư mục đầu ra mới khi bắt đầu lượt chạy mới. Khi tiếp tục checkpoint, dùng cùng model và manifest đã ghi trong checkpoint.
- Test dùng `httpx.MockTransport` và không gọi mạng thật. Hình dạng request/response theo tài liệu công khai; cần chạy smoke với key thật (G-04) trước khi demo live.

## Docker/Render

```powershell
docker build -t se214-api .
docker run --rm -p 8000:8000 se214-api
```

Image mặc định `production/live`, không chứa key hay dữ liệu cần ghi lâu dài; có thể chạy ở local hoặc Render với cùng image. Render dùng `PORT` do host cấp và health path `/healthz`. Việc build/chạy Docker không chứng minh API dữ liệu đã dùng được: muốn demo live cần adapter HeiGIT được kiểm chứng, key Free tier, quota và cơ chế lỗi/attribution trước. CI hiện chỉ có `workflow_dispatch` để tránh tự tiêu phút Actions của repo private trước khi nhóm kiểm cổng chi phí; chạy test local là bằng chứng P1 hiện tại.

### Deploy thử lên Render Free (`SCRUM-34`)

[`render.yaml`](../render.yaml) ở gốc repo là Blueprint cho service `se214-travel-api`: gói `free`, region Singapore, build từ `backend/Dockerfile`, health check `/healthz`, tắt auto-deploy để push không tự tốn phút build.

1. Kiểm V-01 trước: tài khoản Render **không gắn phương thức thanh toán**, Gemini lấy key ở AI Studio với project **không bật billing**, ORS dùng gói Standard. Chụp màn hình Billing của từng bên, che email và key.
2. Render Dashboard → New → Blueprint, chọn repo, branch `develop`. Render đọc `render.yaml` rồi hỏi 3 biến `sync: false`: `SE214_ALLOWED_ORIGINS` (origin frontend chính xác, ví dụ `https://<tên>.pages.dev`), `SE214_ORS_API_KEY`, `SE214_GEMINI_API_KEY`. Key chỉ nhập ở đây, không ghi vào repo hay chat.
3. Bấm Manual Deploy. Xong thì mở `https://<service>.onrender.com/api/v2/capabilities`: phải có `"data_mode":"live"`, và `openrouteservice`, `gemini` đều ở trạng thái `configured`.
4. Để service nghỉ ít nhất 15 phút cho Render ngủ, rồi chạy smoke từ máy mình:

```powershell
.\.venv\Scripts\python.exe scripts\live_smoke.py --base-url https://<service>.onrender.com --out live_smoke_render.json
```

Kiểm tra quota miễn phí còn lại trước khi chạy. Script đo thời gian chờ `/healthz`, xác minh hai provider đã cấu hình và gửi tối đa 5 yêu cầu lập lịch. Lần đầu được ghi riêng. Bốn lần warm lần lượt kiểm Hà Nội → Ninh Bình, Hải Châu → Sơn Trà, TP.HCM → Cần Thơ và Quảng Ngãi → Ba Tơ (ít dữ liệu).

Mỗi lượt cần HTTP 200, `data_mode=live`, tối đa 32 lần gọi HTTP ra ngoài, 1–5 lần gọi model và tối đa 16.000 token. Mỗi lượt warm có giới hạn 90 giây. Khi gặp HTTP 429 hoặc `PROVIDER_QUOTA_EXHAUSTED`, script dừng và lưu các lượt đã đo. Mã thoát 1 báo có kiểm tra lỗi, kể cả ở lần đầu. Xem cả `status` và `feasibility` khi đánh giá kết quả Ba Tơ.

Script kiểm tra nguồn ORS live, thời điểm truy xuất và thông tin ghi công trong `ors_sources`. Nếu API trả HTTP 200 kèm `MODEL_UNAVAILABLE`, hệ thống đã dùng phương án dự phòng. Script ghi lỗi và dừng để kiểm tra quota trước khi thử lại.

Ghi số liệu cold/warm, giới hạn quota và lỗi từ `live_smoke_render.json` và `live_smoke_render.md` vào SCRUM-34 cho V-02/V-03. Giữ riêng kết quả live smoke với benchmark 120 lượt. Nguyễn Huy gửi URL gốc Render cho Quang Huy, nhận lại URL gốc Pages để cấu hình CORS và kiểm thử từ trình duyệt. Chỉ nhập key trực tiếp trên Render.

## Benchmark CLI 120 lượt (`SCRUM-41`, manifest `v1.1-s4-unconfounded`)

CLI tại `app/eval/benchmark_cli.py` chạy đủ 120 lượt (`H` × 1 + `L/M0/M1` × 3 xen kẽ trên 12 ca `C-01..C-12`) với `max_repair_rounds = 2` đồng nhất cho cả 4 cấu hình, truyền `temperature=0.2`, `top_p=1.0`, `maxOutputTokens=2048`, checkpoint từng lượt ra JSONL (`--resume`), xuất phiếu chấm Rubric 0..4 đã ẩn nhãn cho Quang Huy & Thu An, và sinh báo cáo phân tích Timeline Oracle / Repair Loop (`timeline_repair_report.md`).

```powershell
cd backend

# 1. Kiểm tra khóa manifest SHA-256 trước khi chạy
.\.venv\Scripts\python.exe -m app.eval.benchmark_cli verify-manifest

# 2. Dry-run toàn bộ 120 lượt (không gọi mạng thật)
.\.venv\Scripts\python.exe -m app.eval.benchmark_cli run --mode dry-run --dry-run-profile adversarial-repair --output-dir eval_runs/dry_run_check

# 3. Chạy Gemini Free Tier thật với điều tiết RPM & checkpoint JSONL
$env:SE214_GEMINI_API_KEY = '<key Gemini Free Tier>'
.\.venv\Scripts\python.exe -m app.eval.benchmark_cli run --mode live --model gemini-3.5-flash-lite --rpm 8 --output-dir eval_runs/live_s4

# 4. Tiếp tục từ checkpoint nếu đụng quota ngày hoặc gián đoạn mạng
.\.venv\Scripts\python.exe -m app.eval.benchmark_cli run --mode live --model gemini-3.5-flash-lite --rpm 8 --output-dir eval_runs/live_s4 --resume

# 5. Giải mù và tổng hợp điểm Rubric sau khi Quang Huy & Thu An chấm xong CSV
.\.venv\Scripts\python.exe -m app.eval.benchmark_cli analyze --input eval_runs/live_s4/runs.jsonl --rubric-csv eval_runs/live_s4/rubric_packets/rater_quang_huy.csv --rubric-csv eval_runs/live_s4/rubric_packets/rater_thu_an.csv --unblind-key eval_runs/live_s4/rubric_packets/unblind_key.json
```
