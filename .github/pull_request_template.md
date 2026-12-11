## Thay đổi

- Phiếu Jira `[SCRUM-xx]` và người phụ trách
- Phạm vi thay đổi và kết quả cần đạt
- Lệnh kiểm thử đã chạy và kết quả

## Checklist trước khi merge

- [ ] Tác giả đã mời ít nhất một thành viên khác mình ở mục **Reviewers** và chuyển phiếu Jira sang `In Review`.
- [ ] Có ít nhất một **Approve** trên GitHub từ người khác tác giả, sau lần cập nhật nội dung gần nhất. Đã xử lý các yêu cầu sửa còn mở.
- [ ] Hai job CI của PR đều xanh trên lần chạy mới nhất.
  - **Backend — Ruff & Pytest**
  - **Frontend — Typecheck & Vite Build**
- [ ] Phần thay đổi đáp ứng tiêu chí 0 đồng và không chứa khóa, token hoặc dữ liệu bí mật.

Người review hoặc người điều phối khác tác giả thực hiện merge khi đủ các mục trên. Sau khi merge, ghi link PR, commit và kết quả kiểm thử vào Jira theo quy trình bàn giao.
