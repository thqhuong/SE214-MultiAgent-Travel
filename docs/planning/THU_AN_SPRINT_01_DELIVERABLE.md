# Báo cáo bàn giao Frontend Sprint 1 — Nguyễn Ngọc Thu An (Task P0-03)

> **Môn:** SE214 — Công nghệ phần mềm chuyên sâu  
> **Học kỳ:** HK5 (2026–2027)  
> **Người thực hiện:** Nguyễn Ngọc Thu An (MSSV: 24520063) — Vai trò: Frontend  
> **Mã task:** `P0-03` (Bản bàn giao hoàn thiện Sprint 1: 13–20/10/2026)  
> **Người nhận bàn giao:** Phạm Viết Quang Huy (P1-06) và Trần Hữu Quốc Hướng (Trưởng nhóm)  
> **Tài liệu đặc tả chuẩn:** [frontend-spec-v1.md](../architecture/frontend-spec-v1.md)  
> **Mã nguồn thực thi mẫu:** Thư mục [`frontend/`](../../frontend/) (React 18 + TypeScript + Vite)

---

## 1. Tổng quan gói bàn giao & Tài liệu chuẩn

Toàn bộ đặc tả chi tiết nghiệp vụ, flow người dùng, bảng validation đối chiếu hợp đồng API v1 (`/api/v2`) và các mẫu JSON đã được tập hợp đầy đủ trong **Tài liệu chuẩn chính thức**:

👉 **[Đặc tả Flow sử dụng, Bảng Validation và Dữ liệu giả lập mẫu (v1)](../architecture/frontend-spec-v1.md)**

Gói bàn giao `P0-03` bao gồm:
1. **Đặc tả User Flow & State Machine**: Quy định rạch ròi luồng gửi lần đầu và luồng sửa điều kiện (`EditCriteriaDrawer`), cơ chế bảo toàn 100% kết quả cũ khi tính lại thất bại.
2. **Bảng quy tắc nhập liệu (Validation Rules Matrix)**: Kiểm soát toàn bộ các trường của `PlanRequest`, bao gồm kiểm PII, khung giờ hoạt động, nhãn phương tiện tùy chỉnh và định dạng ngày khởi hành.
3. **Bảng ma trận trạng thái giao diện**: Phân biệt 2 trục độc lập `status` (`complete`, `partial`, `no_data`) và `feasibility` (`feasible`, `unverified`, `infeasible`) cùng bảng xử lý các mã lỗi HTTP (422, 429, 503, 504, 500).
4. **Bộ dữ liệu JSON Fixtures (13 tệp)**: Đặt tại [`frontend/src/fixtures/`](../../frontend/src/fixtures/).

---

## 2. Bảng đối chiếu Đặc tả — Dữ liệu mẫu — Thành phần Giao diện

| Hạng mục đặc tả | File Fixture tương ứng | Component React thực thi | Trạng thái nghiệm thu |
| :--- | :--- | :--- | :---: |
| **Request khứ hồi** (Hà Nội – Ninh Bình, 2N1Đ, 4 người, 6tr) | [`request_round_trip.json`](../../frontend/src/fixtures/request_round_trip.json) | `TripInputForm.tsx` (Preset 1) | **Đạt** |
| **Request một chiều** (Đà Nẵng – Hội An, 1N, 2 người, 1.5tr) | [`request_one_way.json`](../../frontend/src/fixtures/request_one_way.json) | `TripInputForm.tsx` (Preset 2) | **Đạt** |
| **Request một chiều giá tự ước tính** (TP.HCM – Cần Thơ, 5N, 4 người, 15tr) | [`request_one_way_custom_prices.json`](../../frontend/src/fixtures/request_one_way_custom_prices.json) | `TripInputForm.tsx` (Preset 3) | **Đạt** |
| **Kết quả Đầy đủ & Khả thi** (`complete` + `feasible`) | [`response_complete_feasible.json`](../../frontend/src/fixtures/response_complete_feasible.json) | `PlanResultView.tsx` | **Đạt** |
| **Dữ liệu thiếu & Chưa xác minh** (`partial` + `unverified`) | [`response_partial_unverified.json`](../../frontend/src/fixtures/response_partial_unverified.json) | `PlanResultView.tsx` | **Đạt** |
| **Vi phạm ngân sách** (`complete` + `infeasible` / `BUDGET_EXCEEDED`) | [`response_infeasible_budget.json`](../../frontend/src/fixtures/response_infeasible_budget.json) | `PlanResultView.tsx` | **Đạt** |
| **Vi phạm thời gian di chuyển** (`complete` + `infeasible` / `MAX_DAILY_TRAVEL_EXCEEDED`) | [`response_infeasible_time.json`](../../frontend/src/fixtures/response_infeasible_time.json) | `PlanResultView.tsx` | **Đạt** |
| **Không có dữ liệu POI** (`no_data` + `unverified`) | [`response_no_data.json`](../../frontend/src/fixtures/response_no_data.json) | `PlanResultView.tsx` | **Đạt** |
| **Lỗi 422: Địa danh mơ hồ** (Tân Phú / Hòa Bình, gợi ý radio) | [`error_422_location_ambiguous.json`](../../frontend/src/fixtures/error_422_location_ambiguous.json) | `DisambiguationModal.tsx` | **Đạt** |
| **Lỗi 422: Dữ liệu nhập sai** (`INVALID_INPUT`, highlight viền đỏ) | [`error_422_invalid_input.json`](../../frontend/src/fixtures/error_422_invalid_input.json) | `TripInputForm.tsx` | **Đạt** |
| **Lỗi 429: Vượt trần 2 plan** (`REQUEST_LIMIT_REACHED`, đếm ngược `Retry-After`) | [`error_429_rate_limit.json`](../../frontend/src/fixtures/error_429_rate_limit.json) | `ErrorAlertView.tsx` | **Đạt** |
| **Lỗi 503: Hết quota** (`PROVIDER_QUOTA_EXHAUSTED`, không retry) | [`error_503_quota.json`](../../frontend/src/fixtures/error_503_quota.json) | `ErrorAlertView.tsx` | **Đạt** |
| **Lỗi 503: Dịch vụ gián đoạn** (`PROVIDER_UNAVAILABLE`) | [`error_503_provider_unavailable.json`](../../frontend/src/fixtures/error_503_provider_unavailable.json) | `ErrorAlertView.tsx` | **Đạt** |
| **Lỗi 503: Hết tài nguyên sửa** (`RESOURCE_BUDGET_EXHAUSTED`) | [`error_503_resource_budget.json`](../../frontend/src/fixtures/error_503_resource_budget.json) | `ErrorAlertView.tsx` | **Đạt** |
| **Lỗi 504: Quá thời gian 90s** (`REQUEST_DEADLINE_EXCEEDED`) | [`error_504_timeout.json`](../../frontend/src/fixtures/error_504_timeout.json) | `ErrorAlertView.tsx` (Banner / Panel) | **Đạt** |
| **Lỗi 500: Lỗi hệ thống** (`INTERNAL_ERROR`) | [`error_500_internal.json`](../../frontend/src/fixtures/error_500_internal.json) | `ErrorAlertView.tsx` | **Đạt** |
| **Luồng Sửa điều kiện (Sheet Drawer)** | Dùng chung request state | `EditCriteriaDrawer.tsx` | **Đạt** |
| **Tiến trình chờ Multi-Agent** (3 bước + nút Hủy) | Dùng delay `planService` | `PlanningLoadingView.tsx` | **Đạt** |

---

## 3. Checklist nghiệm thu theo Brief Sprint 1

- [x] Có sơ đồ flow chi tiết, tách biệt rõ nhánh sai đầu vào, chờ, xem kết quả, sửa điều kiện và xử lý sự cố.
- [x] Bảng validation đối chiếu 100% các trường trong `PlanRequest` theo contract v1.
- [x] Bảng trạng thái giao diện mô tả rõ nội dung hiển thị và hành động tiếp theo của người dùng cho từng trường hợp.
- [x] Có đủ 3 mẫu request và 5 mẫu response theo hợp đồng API v1 (`/api/v2`).
- [x] Phân định độc lập 2 trục `status` và `feasibility`; chi phí thiếu để `null`, tuyệt đối không tự biến thành 0đ.
- [x] Mock data có nhãn cảnh báo minh bạch, không đóng giả dữ liệu live.
- [x] Đồng bộ hoàn chỉnh giữa tài liệu đặc tả và mã nguồn thực thi tại [`frontend/`](../../frontend/).
- [x] Kiểm tra bản dựng TypeScript & Vite (`bun run build`) đạt thành công 0 lỗi.

---

## 4. Định hướng Sprint 2 (21/10 – 03/11/2026)

- **Phía Frontend (Quang Huy & Thu An):** Tiếp tục hoàn thiện trải nghiệm responsive mobile trên CSS tokens, bổ sung chuyển động mượt mà cho Drawer/Timeline theo hướng dẫn thiết kế.
- **Phía Backend (Hướng, Đức Huy, Nguyễn Huy, Khánh Hưng):** Tiếp nhận hợp đồng và fixtures của Thu An để triển khai router `POST /api/v2/plans` kết nối LangGraph coordinator, sẵn sàng tích hợp trực tiếp thay thế lớp mock.
