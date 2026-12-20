# Kết quả benchmark Sprint 4

Đợt đánh giá ngày **10/12/2026** chạy đủ 120 lượt trên 12 ca với dữ liệu đầu vào cố định theo manifest `v1.1-s4-unconfounded`, từ commit `e6e6876`. Cấu hình `H` dùng quy tắc với một lượt mỗi ca. `L`, `M0` và `M1` dùng Gemini 3.5 Flash-Lite với ba lượt mỗi ca. Kết quả này dùng làm bằng chứng kỹ thuật cho [báo cáo A4](https://thqhuong06.atlassian.net/browse/SCRUM-36).

| Cấu hình | Tổng lượt | Lịch khả thi trên 4 ca đủ dữ liệu | Độ trễ trung vị HTTP 200 | Tổng lượt gọi Gemini |
| --- | ---: | ---: | ---: | ---: |
| `H` · quy tắc | 12 | 4/4 | 3 ms | 0 |
| `L` · Gemini một vai trò | 36 | 12/12 | 8,817 giây | 33 |
| `M0` · Multi-Agent | 36 | 12/12 | 9,004 giây | 35 |
| `M1` · Multi-Agent và RAG | 36 | 12/12 | 8,975 giây | 33 |

- **Tính đúng đắn.** 120/120 lượt khớp kết quả kỳ vọng. 90 lượt HTTP 200 đều qua kiểm định timeline và không có vi phạm ràng buộc cứng trong kết quả trả về. Các ca ngoại lệ giữ đủ 10 phản hồi 422, 10 phản hồi 503 và 10 phản hồi 504 theo kịch bản. Bộ kiểm định chặn 41/111 đề xuất thô. Một lượt `M0` dùng lịch dự phòng.
- **Tài nguyên.** Tổng 101 lượt gọi model và 138.804 token. Mức cao nhất ghi nhận trong một lượt là 4 lần gọi model, 3.914 token và 2 vòng sửa. Cột độ trễ tính trên các lượt HTTP 200 và gồm thời gian điều tiết lượt gọi Gemini. Bộ dữ liệu địa lý của đợt đánh giá là dữ liệu đã khóa.
- **Kết luận kỹ thuật.** Trên bốn ca đủ dữ liệu (`C-01`, `C-02`, `C-03`, `C-12`), cả bốn cấu hình đều tạo lịch khả thi và `H` xử lý nhanh nhất. Phần chấm mức hữu ích theo thang 0–4 được bổ sung vào [SCRUM-36](https://thqhuong06.atlassian.net/browse/SCRUM-36?focusedCommentId=10062) khi có kết quả.

Khi tái lập, dùng `--mode live --model gemini-3.5-flash-lite --rpm 8` với CLI và manifest tại commit đã nêu. Tạo thư mục đầu ra mới cho đợt chạy mới. Checkpoint `runs.jsonl` của đợt đã bàn giao có SHA-256 `a2ef38c90b0b5cdc653d1c3e6b2d7898b4f35c69ef8070766016c0f8e305779b`. [Giao thức đánh giá](protocol-v1.md) · [Bằng chứng bàn giao trên Jira](https://thqhuong06.atlassian.net/browse/SCRUM-32?focusedCommentId=10061)
