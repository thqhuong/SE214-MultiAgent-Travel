## Thay đổi

- Phiếu Jira `[SCRUM-xx]` và người phụ trách
- Phạm vi thay đổi và kết quả cần đạt
- Lệnh kiểm thử đã chạy và kết quả

## Checklist trước khi merge

- [ ] Tác giả đã mời ít nhất một thành viên khác mình ở mục **Reviewers** và chuyển phiếu Jira sang `In Review`.
- [ ] Có ít nhất một **Approve** trên GitHub từ người khác tác giả, sau lần cập nhật nội dung gần nhất. Đã xử lý các yêu cầu sửa còn mở.
- [ ] Hai job CI đều xanh trên đúng commit mới nhất đã được duyệt.
  - **Backend — Ruff & Pytest**
  - **Frontend — Typecheck & Vite Build**
- [ ] Phần thay đổi đáp ứng tiêu chí 0 đồng và không chứa khóa, token hoặc dữ liệu bí mật.

## Merge và bàn giao

Người đã duyệt PR thực hiện **Squash and merge** khi đủ các mục trên, rồi kiểm tra lại cả hai job CI trên nhánh đích.

Ghi vào Jira link PR, commit sau merge, link CI, lệnh kiểm thử, kết quả và phần còn lại. Chỉ chuyển `Done` khi CI sau merge xanh và đã đáp ứng đủ tiêu chí nghiệm thu của phiếu.
