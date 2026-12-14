using System.Security.Claims;
using System.Text;
using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Students;
using CourseRegistration.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/students")]
[Authorize]
public class StudentsController(AppDbContext db) : ControllerBase
{
    [HttpGet("me")]
    [Authorize(Roles = "Student")]
    public async Task<ActionResult<StudentProfileResponse>> GetMyProfile()
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var profile = await db.Students
            .Where(student => student.UserId == userId)
            .Select(student => new StudentProfileResponse
            {
                Name = student.User.Name,
                Email = student.User.Email,
                RollNo = student.RollNo,
                DepartmentName = student.Department.Name
            })
            .SingleOrDefaultAsync();

        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPut("me")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> UpdateMyProfile(UpdateStudentProfileRequest request)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var user = await db.Users.SingleOrDefaultAsync(item => item.Id == userId && item.Role == UserRole.Student);
        if (user is null)
        {
            return NotFound();
        }

        var name = request.Name.Trim();
        if (name.Length < 2)
        {
            return BadRequest(new { message = "Họ tên cần có ít nhất 2 ký tự." });
        }

        user.Name = name;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("me/password")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> ChangeMyPassword(ChangeStudentPasswordRequest request)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var user = await db.Users.SingleOrDefaultAsync(item => item.Id == userId && item.Role == UserRole.Student);
        if (user is null)
        {
            return NotFound();
        }

        if (Encoding.UTF8.GetByteCount(request.CurrentPassword) > 72 ||
            !BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
        {
            return BadRequest(new { message = "Mật khẩu hiện tại không chính xác." });
        }

        if (Encoding.UTF8.GetByteCount(request.NewPassword) > 72)
        {
            return BadRequest(new { message = "Mật khẩu mới không được vượt quá 72 byte." });
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // GET /api/students/{id}/schedule - a student can view their own; an admin can view anyone's
    [HttpGet("{id:int}/schedule")]
    public async Task<ActionResult<List<ScheduleItemResponse>>> GetSchedule(int id)
    {
        if (!User.IsInRole("Admin"))
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isOwner = userIdClaim is not null
                && int.TryParse(userIdClaim, out var userId)
                && await db.Students.AnyAsync(s => s.Id == id && s.UserId == userId);

            if (!isOwner)
            {
                return Forbid();
            }
        }

        var studentExists = await db.Students.AnyAsync(s => s.Id == id);
        if (!studentExists)
        {
            return NotFound();
        }

        var schedule = await db.Enrollments
            .Where(e => e.StudentId == id && e.Status != EnrollmentStatus.Dropped)
            .Include(e => e.Section).ThenInclude(s => s.Course)
            .Include(e => e.Section).ThenInclude(s => s.Instructor).ThenInclude(i => i.User)
            .OrderBy(e => e.Section.Semester).ThenBy(e => e.Section.StartTime)
            .Select(e => new ScheduleItemResponse
            {
                EnrollmentId = e.Id,
                SectionId = e.SectionId,
                CourseCode = e.Section.Course.Code,
                CourseTitle = e.Section.Course.Title,
                Credits = e.Section.Course.Credits,
                InstructorName = e.Section.Instructor.User.Name,
                Semester = e.Section.Semester,
                ScheduleDays = e.Section.ScheduleDays,
                StartTime = e.Section.StartTime,
                EndTime = e.Section.EndTime,
                ExamDate = e.Section.ExamDate,
                ExamStartTime = e.Section.ExamStartTime,
                ExamEndTime = e.Section.ExamEndTime,
                ExamRoom = e.Section.ExamRoom,
                Status = e.Status.ToString()
            })
            .ToListAsync();

        return Ok(schedule);
    }

    private bool TryGetCurrentUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
}
