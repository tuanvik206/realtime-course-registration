# Báo cáo đồ án — Hệ thống đăng ký học phần thời gian thực

## Tóm tắt

Dự án hiện thực cổng đăng ký học phần với Blazor WebAssembly, REST API, gRPC capacity service, PostgreSQL, RabbitMQ Outbox, SignalR và Audit Worker. Registration.Api xác thực theo vai trò và lấy student ID từ claim đã ký. Phiên được lưu bằng cookie `HttpOnly`; token không được đưa vào JSON phản hồi đăng nhập. CourseCapacity.Service là nơi duy nhất khóa lớp, cập nhật số đăng ký và ghi sự kiện Outbox trong cùng transaction.

## Kiến trúc và bất biến

Sơ đồ, luồng đăng ký và ranh giới dữ liệu nằm tại [architecture.md](architecture.md); schema nằm tại [database-design.md](database-design.md). Bất biến chính là `0 <= registered_count <= capacity`, tối đa một đăng ký Active cho mỗi sinh viên/lớp, idempotency theo actor + operation ID, version tăng theo mutation, Outbox at-least-once và audit dedup theo event ID.

## Phần đã triển khai

- REST đọc lớp, đăng ký/hủy, summary/lịch/lịch sử, cookie/JWT và role/ownership.
- gRPC đọc lớp/sinh viên, giữ/trả chỗ và các mutation quản trị lớp.
- PostgreSQL models/migrations/seed, RabbitMQ fan-out, Outbox relay, SignalR Hub, Audit Worker.
- Giao diện sinh viên và admin responsive; các màn admin gọi API thật. Giao diện mới theo phong cách Kiaalap education template.
- Dockerfiles, Compose và health endpoints.

## Kết quả xác minh — 06-12-2026

- Release build toàn solution hoàn tất với 0 cảnh báo và 0 lỗi.
- Docker Compose có 7 container ở trạng thái healthy; giao diện và `/api/health/ready` trả HTTP 200.
- Đăng nhập student/admin trả HTTP 200; phiên cookie đọc được `/api/auth/me`.
- Các yêu cầu GET kiểm tra lớp, chi tiết lớp, đăng ký, summary, lịch, môn học, danh sách lớp/sinh viên, audit log và thống kê quản trị đều trả dữ liệu. Kiểm tra này không tạo hoặc hủy đăng ký.
- Trước khi gỡ test files theo yêu cầu, bản cũ có 16 unit tests pass và GitHub Actions run 45560049139 pass. Repository hiện không còn test project hay GitHub Actions workflow; kết quả lịch sử không xác minh các thay đổi mới.

## Giới hạn đã biết

- Chưa đo tải/latency, kiểm thử nhiều trình duyệt realtime hoặc failure injection; không tuyên bố đạt mục tiêu p95.
- Seed account là tài khoản demo. Chưa có đăng ký công khai hoặc quy trình quên/đặt lại mật khẩu; cần tích hợp quy trình cấp tài khoản của tổ chức trước khi dùng cho sinh viên thật.
- Trước khi triển khai công khai, cần HTTPS/domain, thay secrets và mật khẩu demo, tắt demo seed, và kiểm tra kế hoạch backup/restore.
- Hạn mức tín chỉ và phát hiện trùng lịch không thuộc nghiệp vụ đã bật.

## Bằng chứng cần bổ sung khi nghiệm thu

Có thể bổ sung ảnh chụp ứng dụng, health state, hai trình duyệt realtime, RabbitMQ queues, audit record, concurrency output, recovery log và `git log` khi nghiệm thu. Không thay thế các bằng chứng này bằng ảnh hoặc số liệu dựng sẵn.
