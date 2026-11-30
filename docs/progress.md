# Trạng thái dự án

Ngày cập nhật: 2026-11-30 (Asia/Ho_Chi_Minh)

## Phạm vi

Repository gồm năm ứng dụng chạy độc lập và Shared.Contracts: giao diện Blazor, Registration API, gRPC Capacity service, Notification service và Audit worker. Tài liệu yêu cầu, kiến trúc, database, API, demo, báo cáo và hướng dẫn commit nằm trong `docs/`.

Theo yêu cầu người dùng, repository đã gỡ test projects, test plan, .NET local tool manifest, GitHub Actions workflow và master plan tách rời. Kết quả CI trước khi gỡ vẫn có trong lịch sử GitHub; commit mới không tự chạy CI.

## Hoàn thiện gần đây

- Nhánh `main` trước lần cập nhật này ở `5b66066` (`fix: reset course search pagination`, 2026-11-30).
- Đăng nhập khôi phục phiên qua cookie HttpOnly sau khi tải lại trang. Tùy chọn ghi nhớ chỉ lưu tên tài khoản; ứng dụng không lưu mật khẩu.
- Lỗi dispose SignalR khi rời trang lớp đã được sửa và kiểm tra chuyển từ `/courses` sang `/dashboard`.
- Các danh sách lớp, môn học, sinh viên, đăng ký và audit dùng chung điều khiển phân trang có nhãn hỗ trợ accessibility.
- Tìm kiếm/lọc bắt đầu từ trang 1; khi số bản ghi thay đổi, giao diện tự tải trang cuối còn hợp lệ.
- Đã rà các màn chính trên desktop 1440px và mobile 390px bằng preview mock API. Form lịch học của quản trị chuyển sang hai cột trên mobile; các ô nhập có nhãn cho trình đọc màn hình.
- Workflow GitHub Actions lịch sử pass trên `59a39ee`, gồm build, tests, PostgreSQL concurrency, Compose config và image build. Workflow đã được gỡ theo yêu cầu.

## Kiểm tra môi trường hiện tại

- Release build toàn solution sau đợt cập nhật này thành công, 0 cảnh báo và 0 lỗi.
- Docker Engine không khởi động được ngày 2026-11-30 vì pipe `dockerDesktopLinuxEngine` không tồn tại; Compose stack chưa được xác nhận đang chạy và không có kết quả runtime mới.

## GitHub

Repository: https://github.com/tuanvik206/realtime-course-registration

Các thay đổi được đẩy lên nhánh `main` bằng commit thực tế. Sandbox không cho lưu remote vào `.git/config`; checkout chính có thể tiếp tục dùng URL trực tiếp khi push.
