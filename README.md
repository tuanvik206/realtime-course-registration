# Course Registration System

Ứng dụng đăng ký học phần với giao diện React 19, Vite, Mantine, API ASP.NET Core .NET 10 và PostgreSQL 16. Frontend và API chính nằm ở `frontend/` và `backend/CourseRegistration.Api/`.

## Chức năng

- Sinh viên tạo tài khoản, đăng nhập, tìm lớp theo học kỳ, đăng ký hoặc hủy đăng ký và xem thời khóa biểu/lịch thi.
- Sinh viên quản lý tên hiển thị, xem thông tin khoa/mã số và đổi mật khẩu trong hồ sơ cá nhân.
- Hệ thống từ chối đăng ký trùng học phần hoặc xung đột lịch, đưa sinh viên vào waitlist khi lớp đầy và nâng người chờ tiếp theo khi chỗ được hủy.
- Trang tổng quan lọc số tín chỉ theo học kỳ, nhắc lịch thi sắp tới; điều hướng hỗ trợ cả điện thoại và máy tính.
- Quản trị xem thống kê, quản lý môn/lớp và xem danh sách đăng ký.
- API dùng JWT Bearer; giao diện giữ phiên đăng nhập theo cơ chế của source.

## Chạy bằng Docker

Yêu cầu Docker Desktop ở chế độ Linux containers và Docker Compose v2.

Nếu chưa có `.env`, tạo cấu hình local:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
```

Setup không ghi đè `.env` đã tồn tại. Sau đó:

```powershell
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Mở giao diện tại <http://localhost:3000>. API được ánh xạ local tại <http://localhost:5064>. API tự áp dụng EF migrations và nạp dữ liệu demo khi `DEMO_SEED_ENABLED=true`.

Tài khoản demo là `admin@example.com` và `student1@example.com`. Mật khẩu nằm trong `.env` dưới `DEMO_ADMIN_PASSWORD` và `DEMO_STUDENT_PASSWORD`.

## Chạy frontend khi phát triển

Để chạy cả API và Vite trên máy, trước tiên tạo `.env` nếu chưa có rồi khởi động PostgreSQL:

```powershell
docker compose up -d course-registration-db
```

Trong terminal thứ nhất, chạy API. Script nạp cấu hình và secret từ `.env`, áp migration và nạp dữ liệu demo:

```powershell
.\scripts\run-api.ps1
```

Trong terminal thứ hai, chạy giao diện:

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Mặc định, API chạy tại `http://localhost:5064`, PostgreSQL tại `localhost:5433` và Vite tại `http://localhost:5173`. Không chạy API trong Docker cùng lúc với API trên host vì cả hai cùng dùng cổng 5064.

Vite dùng API tại `http://localhost:5064/api`. Để build API ngoài Docker, dùng .NET 10 SDK:

```powershell
dotnet build .\backend\CourseRegistration.Api\CourseRegistration.Api.csproj -c Release
```

## Tài liệu và dữ liệu

- Hợp đồng API, màn hình và luồng hệ thống: [docs/current-application.md](docs/current-application.md)
- Trạng thái build/tích hợp: [docs/progress.md](docs/progress.md)
- `docker compose down` giữ volume `course-registration-data`. Không dùng `docker compose down -v` nếu cần giữ dữ liệu.
