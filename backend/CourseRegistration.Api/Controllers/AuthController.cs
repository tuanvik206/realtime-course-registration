using System.Text;
using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Auth;
using CourseRegistration.Api.Models;
using CourseRegistration.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AppDbContext db, ITokenService tokenService) : ControllerBase
{
    // Public self-signup creates a Student account only.
    // Admin/Instructor accounts are provisioned separately (not exposed here for security).
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        if (Encoding.UTF8.GetByteCount(request.Password) > 72)
        {
            return BadRequest(new { message = "Mật khẩu không được vượt quá 72 byte." });
        }

        var email = request.Email.Trim().ToLowerInvariant();
        var rollNo = request.RollNo.Trim().ToUpperInvariant();

        await using var transaction = await db.Database.BeginTransactionAsync();

        if (await db.Users.AnyAsync(u => u.Email == email))
        {
            return Conflict(new { message = "Email này đã được đăng ký." });
        }

        if (await db.Students.AnyAsync(s => s.RollNo == rollNo))
        {
            return Conflict(new { message = "Mã số sinh viên này đã được sử dụng." });
        }

        var departmentExists = await db.Departments.AnyAsync(d => d.Id == request.DepartmentId);
        if (!departmentExists)
        {
            return BadRequest(new { message = "Khoa không tồn tại." });
        }

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = UserRole.Student
        };
        var student = new Student
        {
            UserId = user.Id,
            RollNo = rollNo,
            DepartmentId = request.DepartmentId
        };

        try
        {
            db.Users.Add(user);
            await db.SaveChangesAsync();

            student.UserId = user.Id;
            db.Students.Add(student);
            await db.SaveChangesAsync();

            await transaction.CommitAsync();
        }
        catch (DbUpdateException exception) when
            (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return Conflict(new { message = "Email hoặc mã số sinh viên này đã được sử dụng." });
        }

        var (token, expiresAt) = tokenService.GenerateToken(user);

        return CreatedAtAction(nameof(Register), new AuthResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            UserId = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role.ToString(),
            StudentId = student.Id
        });
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        if (Encoding.UTF8.GetByteCount(request.Password) > 72)
        {
            return Unauthorized(new { message = "Email hoặc mật khẩu không đúng." });
        }

        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == email);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "Email hoặc mật khẩu không đúng." });
        }

        var (token, expiresAt) = tokenService.GenerateToken(user);

        var studentId = await db.Students
            .Where(s => s.UserId == user.Id)
            .Select(s => (int?)s.Id)
            .SingleOrDefaultAsync();

        return Ok(new AuthResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            UserId = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role.ToString(),
            StudentId = studentId
        });
    }
}
