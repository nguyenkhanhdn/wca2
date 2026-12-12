# Đồng bộ danh bạ và phản ánh WCA2

Dự án geo3dsimulator dùng chung với WCA2. Bảng phản ánh nằm trong wca_private, tách khỏi dữ liệu hình học. Chạy migration trong thư mục migrations một lần trên dự án đích. Tạo tài khoản cán bộ qua Supabase Auth, xác nhận email và thêm đúng UID vào danh sách quản trị bằng SQL Editor.

```sql
insert into public.wca_admins(uid)
select id from auth.users where email = 'EMAIL_CAN_BO' and email_confirmed_at is not null
returning uid;
```

Kiểm tra đúng một UID được trả về. Quyền này áp dụng cho toàn hệ thống. Bỏ UID khỏi wca_admins khi thu hồi quyền. Để đổi dự án trên Vercel, đặt VITE_WCA_SUPABASE_URL và VITE_WCA_SUPABASE_PUBLISHABLE_KEY (sb_publishable_…) rồi build lại. Không đưa secret key vào Vite. Khi không có cả hai biến, ứng dụng dùng cấu hình công khai của geo3dsimulator.

## Chuyển đổi và kiểm tra

1. Trên máy từng sửa số, đăng nhập bằng email quản trị. Chọn Tổ trưởng & CNSCĐ, mở “Kiểm tra số từng lưu trên máy này”, xác minh số điện thoại và Zalo rồi lưu. Dữ liệu cũ không tự ghi đè danh bạ chung. Các tổ tự thêm trước đây cần tạo lại nếu chưa có trên máy chủ.
2. Mở màn hình gọi Tổ trưởng trên máy khác ở cùng phường và kiểm tra liên kết gọi sau khi thay số. Kiểm tra lại sau khi tải trang.
3. Mở bảng Phản ánh & Hỗ trợ TDP ở trang quản trị. Từ máy thứ hai gửi phản ánh thử. So khớp mã, kiểm tra tệp, đổi trạng thái và kiểm tra bảng công khai. Bảng công khai chỉ hiển thị mã và trạng thái của 500 phản ánh gần nhất trong phường.
4. Chi tiết ở phía người gửi chỉ nằm trong phiên gửi hiện tại. Trên kiosk, thoát màn hình sau khi gửi. Phản ánh cũ lưu ở trình duyệt không tự tải lên. Lưu bản sao riêng trước khi chuyển đổi. Giới hạn mỗi phản ánh khoảng 8 MB kể cả dữ liệu base64. Đặt chính sách lưu giữ, giám sát dung lượng và giới hạn tần suất gửi trước khi mở rộng tiếp nhận công khai.

## Kiểm thử độc lập

- Chạy tests/ward/database.mjs bằng Node trong môi trường có @electric-sql/pglite, từ thư mục gốc. Bài thử dùng PostgreSQL tạm và không kết nối dữ liệu thật.
- Build với VITE_WCA_SUPABASE_URL=https://mock.supabase.co và VITE_WCA_SUPABASE_PUBLISHABLE_KEY=sb_publishable_test. Chạy python3 tests/ward/browser.py với Playwright và Chromium. Có thể đặt CHROMIUM trỏ tới trình duyệt. Bài thử mô phỏng Auth, PostgREST, WebSocket và AI. Không phát hành bản build mô phỏng.
