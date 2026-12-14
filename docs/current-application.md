# Ứng dụng chính hiện tại

Ứng dụng chính dùng React + Mantine ở `frontend/` và API ASP.NET Core MVC ở `backend/CourseRegistration.Api/`. Route, DTO, giao diện và nghiệp vụ giữ theo source đã tích hợp. Solution và Docker Compose chỉ tham chiếu hai phần này; các project legacy từ kiến trúc ban đầu được loại khỏi repository.

## Luồng hệ thống

```mermaid
flowchart LR
    Browser[React UI] -->|/api, JWT Bearer| Proxy[Nginx]
    Proxy --> API[CourseRegistration.Api]
    API --> DB[(PostgreSQL: course_registration)]
```

Trong Compose mặc định, Nginx và API cùng origin qua `http://localhost:3000`; API cũng được publish tại `http://localhost:5064`. Khi chạy API trên host, PostgreSQL được publish tại `localhost:5433`; `scripts/run-api.ps1` nạp cấu hình từ `.env`, áp migration và seed dữ liệu. API và UI dùng các route từ bản nguồn.

## Các màn hình

- `/login`, `/register`: đăng nhập và tự đăng ký tài khoản Student.
- `/`: dashboard sinh viên; lọc số tín chỉ/học phần theo học kỳ và xem lịch thi sắp tới. `/registration`: đăng ký tín chỉ theo học kỳ, tìm lớp, xem chỗ còn lại và cảnh báo lịch trùng.
- `/courses`, `/courses/:id`: danh mục và chi tiết môn/lớp.
- `/schedule`: lọc lịch theo học kỳ, xem dạng danh sách/thời khóa biểu tuần/lịch thi; cho phép hủy đăng ký. Menu điều hướng có bố cục dành cho màn hình điện thoại.
- `/profile`: cập nhật tên hiển thị, xem mã số/khoa/email và đổi mật khẩu.
- `/admin`: dashboard; `/admin/courses`, `/admin/sections`, `/admin/reports`: quản lý và báo cáo.

Quyền UI được kiểm tra theo role, còn API là nơi xác thực JWT và quyền sở hữu.

## API được chuyển nguyên bản

Prefix là `/api`; các request/response dùng camelCase theo ASP.NET Core JSON defaults.

| Method | Route | Truy cập |
|---|---|---|
| `POST` | `/api/auth/register` | Ẩn danh; chỉ tạo Student |
| `POST` | `/api/auth/login` | Ẩn danh; trả JWT và thông tin phiên |
| `GET` | `/api/departments` | Công khai |
| `GET` | `/api/courses?search=&departmentId=&credits=&semester=` | Công khai |
| `GET` | `/api/courses/{id}` | Công khai |
| `POST`, `PUT`, `DELETE` | `/api/courses[/{id}]` | Admin |
| `GET` | `/api/sections?courseId=&semester=` | Công khai |
| `POST`, `PUT`, `DELETE` | `/api/sections[/{id}]` | Admin |
| `GET` | `/api/sections/{id}/enrollments` | Admin |
| `GET` | `/api/instructors` | Admin |
| `POST` | `/api/enrollments` | Student |
| `DELETE` | `/api/enrollments/{id}` | Student sở hữu enrollment hoặc Admin |
| `GET` | `/api/students/{id}/schedule` | Sinh viên chính mình hoặc Admin; trả lịch học và dữ liệu lịch thi đã công bố |
| `GET`, `PUT` | `/api/students/me` | Student; xem/cập nhật tên hiển thị trên hồ sơ của chính mình |
| `POST` | `/api/students/me/password` | Student; đổi mật khẩu sau khi xác minh mật khẩu hiện tại |
| `GET` | `/api/admin/stats` | Admin |

Nghiệp vụ enrollment giữ theo source: ngăn đăng ký cùng lớp hoặc lớp khác của cùng học phần trong một học kỳ, kiểm tra xung đột lịch, đưa vào waitlist khi đủ chỗ và nâng người chờ tiếp theo khi một chỗ được hủy. PostgreSQL khóa hàng sinh viên và lớp học phần trong giao dịch để đồng bộ đăng ký đồng thời; sinh viên hủy rồi đăng ký lại cùng lớp được dùng lại bản ghi hiện có theo unique index hiện tại.

Lịch thi được quản trị nhập trên lớp học phần (ngày thi, giờ bắt đầu/kết thúc và phòng). Thông tin lịch thi để trống cho đến khi được công bố; migration `AddExamScheduleToCourseSections` bổ sung các cột nullable để không làm mất dữ liệu lớp cũ.

## PostgreSQL và seed

Database `course_registration` dùng migrations ở `backend/CourseRegistration.Api/Migrations/`. Compose yêu cầu database khỏe trước khi API khởi động; API áp dụng migration khi `Migrations__ApplyOnStartup=true`.

Seed idempotent bật theo `DEMO_SEED_ENABLED`. Nó tạo hai khoa, tài khoản `admin@example.com`, `student1@example.com`, một giảng viên, môn học mẫu và các lớp của kỳ `Fall 2026`. Mật khẩu seed lấy từ `.env`; seed không đặt mật khẩu mặc định trong mã nguồn.

## Phân biệt với đề bài gốc

Tài liệu đề tài ban đầu mô tả gRPC, RabbitMQ, SignalR và audit worker. Ứng dụng chính hiện theo bản đơn khối React/API mà người dùng chọn; các project microservice, Blazor và test legacy đã được loại khỏi repository.
