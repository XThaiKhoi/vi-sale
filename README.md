# Ví & Sale
Web app tĩnh, chạy offline sau lần mở đầu. Không có máy chủ, không gửi dữ liệu chi tiêu đi đâu.
- `deals.json`: danh sách sale, sửa file này mỗi lần cập nhật (`updated`, `watch`, `events`, `deals`).
  `need`: mỗi nhóm con cần khớp ít nhất một lựa chọn trong Cá nhân hoá. `end: null` nghĩa là nguồn không ghi hạn.
- Sửa `index.html`, `style.css`, `app.js` thì tăng `VERSION` trong `sw.js`.
- Không đưa thu nhập, ngân sách hay file sao lưu của ai vào thư mục này.
