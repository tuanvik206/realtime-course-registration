# Trạng thái dự án

Ngày cập nhật: 2026-11-30 (Asia/Ho_Chi_Minh)

## Phạm vi

Repository gồm năm ứng dụng chạy độc lập và Shared.Contracts: giao diện Blazor, Registration API, gRPC Capacity service, Notification service và Audit worker. Tài liệu yêu cầu, kiến trúc, database, API, demo, báo cáo và hướng dẫn commit nằm trong `docs/`.

Theo yêu cầu người dùng, repository đã gỡ test projects, test plan, .NET local tool manifest, GitHub Actions workflow và master plan tách rời. Kết quả CI trước khi gỡ vẫn có trong lịch sử GitHub; commit mới không tự chạy CI.

## Hoàn thiện gần đây

- Nhánh `main` trước lần cập nhật này ở `ca8edd2` (`fix: stop realtime hub safely on navigation`, 2026-11-27).
- Đăng nhập khôi phục phiên qua cookie HttpOnly sau khi tải lại trang. Tùy chọn ghi nhớ chỉ lưu tên tài khoản; ứng dụng không lưu mật khẩu.
- Lỗi dispose SignalR khi rời trang lớp đã được sửa và kiểm tra chuyển từ `/courses` sang `/dashboard`.
- Tìm kiếm lớp trở về trang đầu; phân trang khóa nút theo tổng số trang và điều chỉnh về trang hợp lệ nếu dữ liệu giảm.
- Workflow GitHub Actions lịch sử pass trên `59a39ee`, gồm build, tests, PostgreSQL concurrency, Compose config và image build. Workflow đã được gỡ theo yêu cầu.

## Kiểm tra môi trường hiện tại

- Docker Engine không khởi động được ngày 2026-11-30 vì pipe `dockerDesktopLinuxEngine` không tồn tại; Compose stack chưa được xác nhận đang chạy.
- Không ghi nhận kết quả kiểm thử runtime mới trong lần cập nhật này.

## GitHub

Repository: https://github.com/tuanvik206/realtime-course-registration

Các thay đổi được đẩy lên nhánh `main` bằng commit thực tế. Sandbox không cho lưu remote vào `.git/config`; checkout chính có thể tiếp tục dùng URL trực tiếp khi push.
