# Trạng thái dự án

Ngày cập nhật: 2026-12-06 (Asia/Ho_Chi_Minh)

## Phạm vi

Repository gồm năm ứng dụng chạy độc lập và Shared.Contracts: giao diện Blazor, Registration API, gRPC Capacity service, Notification service và Audit worker. Tài liệu yêu cầu, kiến trúc, database, API, demo, báo cáo và hướng dẫn commit nằm trong `docs/`.

Theo yêu cầu người dùng, repository đã gỡ test projects, test plan, .NET local tool manifest, GitHub Actions workflow và master plan tách rời. Kết quả CI trước khi gỡ vẫn có trong lịch sử GitHub; commit mới không tự chạy CI.

## Hoàn thiện gần đây

- Giao diện dùng design system CourseFlow/Kiaalap cho các màn sinh viên và quản trị; sidebar hỗ trợ thu gọn và bố cục responsive.
- Đăng nhập khôi phục phiên qua cookie HttpOnly sau khi tải lại trang. Tùy chọn ghi nhớ chỉ lưu tên tài khoản; ứng dụng không lưu mật khẩu.
- Lỗi dispose SignalR khi rời trang lớp đã được sửa và kiểm tra chuyển từ `/courses` sang `/dashboard`.
- Các danh sách lớp, môn học, sinh viên, đăng ký và audit dùng chung điều khiển phân trang có nhãn hỗ trợ accessibility.
- Tìm kiếm/lọc bắt đầu từ trang 1; khi số bản ghi thay đổi, giao diện tự tải trang cuối còn hợp lệ.
- Đã rà các màn chính trên desktop 1440px và mobile 390px bằng preview mock API. Form lịch học của quản trị chuyển sang hai cột trên mobile; các ô nhập có nhãn cho trình đọc màn hình.
- Trang gốc và đăng nhập khôi phục phiên cookie trước khi điều hướng; phiên đã có sẽ đi thẳng vào khu vực đúng vai trò.
- Trang 404 và lỗi render có hướng dẫn tiếng Việt; menu mobile có đủ mục cho sinh viên và quản trị.
- Luồng đăng ký sinh viên có trang xác nhận riêng tại `/courses/{id}/register`; danh sách và chi tiết lớp dẫn sang trang này, nơi kiểm tra đăng ký hiện có và sức chứa trước khi xác nhận.
- Workflow GitHub Actions lịch sử pass trên `59a39ee`, gồm build, tests, PostgreSQL concurrency, Compose config và image build. Workflow đã được gỡ theo yêu cầu.
- JSON phản hồi đăng nhập không còn trả JWT; JWT chỉ được đặt trong cookie `HttpOnly`, còn giao diện chỉ nhận thông tin phiên cần thiết.
- README, báo cáo đồ án và trạng thái triển khai đã được đồng bộ với cách cài đặt, giao diện và trạng thái runtime hiện tại.

## Kiểm tra môi trường hiện tại

- Release build toàn solution thành công, 0 cảnh báo và 0 lỗi.
- Ngày 2026-12-06, `docker compose up --build -d` hoàn tất và cả bảy container đều healthy. `http://localhost:3000/` và `/api/health/ready` trả HTTP 200.
- Đăng nhập demo student/admin và GET `/api/auth/me` qua cùng cookie session đều trả HTTP 200. Đọc thành công danh sách/chi tiết lớp, registrations, summary, lịch, subjects, admin students/classes/audit và statistics. Chỉ chạy GET sau đăng nhập; không tạo hoặc hủy dữ liệu.
- Chưa xác minh tải, nhiều trình duyệt realtime, recovery/failure injection hoặc triển khai HTTPS/domain.

## GitHub

Repository: https://github.com/tuanvik206/realtime-course-registration. Xem lịch sử commit thực tế bằng `git log --oneline`; chỉ tính là bằng chứng nộp khi commit đã xuất hiện trên remote `main`.
