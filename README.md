# CourseFlow — Hệ thống đăng ký học phần

CourseFlow là ứng dụng đăng ký học phần thời gian thực, xây dựng bằng .NET 10, Blazor WebAssembly, PostgreSQL, gRPC, RabbitMQ và SignalR. Giao diện dùng chung một bố cục cho sinh viên và quản trị; quyền truy cập được điều khiển theo vai trò.

## Chức năng

- Sinh viên xem lớp/môn học, đăng ký hoặc hủy lớp, xem học phần đã đăng ký, lịch học và lịch sử.
- Sức chứa lớp được cập nhật đồng thời qua Capacity service; sự kiện cập nhật được phát tới giao diện qua SignalR.
- Quản trị xem thống kê, quản lý môn học/lớp, xem danh sách sinh viên và đăng ký, theo dõi audit log.
- Phiên đăng nhập dùng cookie `HttpOnly`; tải lại trang không làm mất phiên. Tùy chọn ghi nhớ chỉ lưu tên tài khoản trên trình duyệt, không lưu mật khẩu.
- Outbox, idempotency, phân quyền/kiểm tra quyền sở hữu, giới hạn tốc độ đăng nhập và health endpoints hỗ trợ vận hành hệ thống.

## Yêu cầu

- Docker Desktop đang chạy ở chế độ Linux containers.
- Docker Compose v2.
- PowerShell trên Windows. Có thể cài .NET 10 SDK để build trực tiếp ngoài Docker.

## Cài đặt và chạy

Mở PowerShell tại thư mục dự án:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Mở ứng dụng tại <http://localhost:3000>. Lần đầu chạy, các service khởi tạo database và dữ liệu demo khi `DEMO_SEED_ENABLED=true`.

Tài khoản demo: `admin`, `student1`, `student2`, `student3`, `student4`. Mật khẩu được tạo/lưu trong file `.env` local dưới các biến `DEMO_ADMIN_PASSWORD` và `DEMO_STUDENT_PASSWORD`. Xem file này trên máy của bạn để đăng nhập; không commit hoặc gửi file `.env` cho người khác. Script setup không ghi đè `.env` đã tồn tại.

Các địa chỉ local:

| Thành phần | Địa chỉ |
| --- | --- |
| Giao diện và API qua Nginx | <http://localhost:3000> |
| RabbitMQ Management | <http://localhost:15672> |
| PostgreSQL, RabbitMQ AMQP, các service nội bộ | Chỉ truy cập trong Docker network |

## Lệnh thường dùng

```powershell
# Xem trạng thái và log
docker compose ps
docker compose logs -f registration-api student-web

# Build lại và khởi động
docker compose up --build -d

# Dừng, giữ database và tài khoản demo
docker compose down

# Khởi động lại
docker compose up -d
```

Không dùng `docker compose down -v` nếu cần giữ dữ liệu local. Health endpoint qua giao diện là <http://localhost:3000/api/health/ready>.

## Build ngoài Docker

```powershell
dotnet restore RealtimeCourseRegistration.slnx
dotnet build RealtimeCourseRegistration.slnx -c Release
```

## Gọi API

Browser gọi REST qua `http://localhost:3000/api/...`; Nginx bỏ prefix `/api` trước khi chuyển tiếp tới Registration.Api. SignalR dùng `/hubs/courses`. REST route bên trong API không có prefix này, ví dụ `/courses`, `/registrations` và `/admin/courses`.

## Thành phần

- `Student.Web`: Blazor WebAssembly, giao diện sinh viên/quản trị và Nginx reverse proxy.
- `Registration.Api`: REST API, xác thực cookie/JWT, phân quyền, Identity database và Outbox publisher.
- `CourseCapacity.Service`: gRPC service quản lý đăng ký và sức chứa lớp.
- `Notification.Service`: RabbitMQ consumer và SignalR Hub.
- `Audit.Worker`: consumer ghi audit độc lập.
- `Shared.Contracts`: protobuf, mã lỗi và integration-event contracts.

## Tài liệu

- [Hướng dẫn demo](docs/demo.md)
- [Đặc tả API](docs/api-specification.md)
- [Kiến trúc](docs/architecture.md)
- [Thiết kế cơ sở dữ liệu](docs/database-design.md)
- [Báo cáo và giới hạn](docs/report.md)
- [Trạng thái triển khai](docs/progress.md)
- [Lưu bằng chứng commit hàng tuần](docs/git-evidence.md)

## Trước khi dùng cho trường/lớp thật

Bản hiện tại phù hợp để chạy demo hoặc triển khai thử trong môi trường kiểm soát. Trước khi mở cho người dùng thật, cần thay secrets và mật khẩu demo, cấu hình HTTPS/domain, thiết lập backup/restore database, và bổ sung quy trình cấp tài khoản/đặt lại mật khẩu phù hợp với tổ chức. Không bật seed tài khoản demo trên môi trường công khai.
