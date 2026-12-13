# Trạng thái dự án

Ngày cập nhật: 2026-12-13 (Asia/Ho_Chi_Minh)

## Ứng dụng chính

Ứng dụng chính dùng React + Mantine tại `frontend/` và API ASP.NET Core MVC tại `backend/CourseRegistration.Api/`. API dùng PostgreSQL 16; Docker Compose chạy ba service: database, API và Nginx frontend. Các project legacy trong `src/` và `tests/` được loại khỏi Git; các tệp ignored còn sót tại máy local bị ACL Windows chặn xóa vật lý.

Routes, DTO, màn hình và nghiệp vụ theo source đã tích hợp: đăng ký tài khoản Student, login JWT, quản lý môn/lớp, đăng ký tín chỉ theo học kỳ, kiểm tra lịch trùng và đăng ký trùng học phần, waitlist, lịch tuần, lịch thi, admin statistics/reports.

## Xác minh

- `npm run lint` và `npm run build` thành công; lint không còn cảnh báo. Gói JS lớn nhất là 408.01 kB; trang quản trị dashboard tải riêng.
- API build Release thành công với 0 warning và 0 error. Output được chuyển sang `artifacts/backend-build/`.
- `docker compose config --quiet` và cú pháp PowerShell của `scripts/run-api.ps1` hợp lệ.
- Đã build và chạy lại API/frontend bằng Docker Compose; migration `AddExamScheduleToCourseSections` tự áp dụng khi API khởi động. PostgreSQL volume được giữ nguyên.
- `http://localhost:3000/health` trả HTTP 200; `http://localhost:5064/health/ready` trả `ready`. Cả ba container database/API/frontend đều healthy.
- Không chạy bộ test tự động.
- `.gitignore` và `.dockerignore` loại các phần legacy `src/` và `tests/` khỏi các lần cập nhật repository và Docker build context.

## Tài liệu đề tài

Đề bài gốc mô tả kiến trúc gRPC/RabbitMQ/SignalR. Bản chính hiện dùng API đơn khối theo lựa chọn tích hợp mới nhất của người dùng.
