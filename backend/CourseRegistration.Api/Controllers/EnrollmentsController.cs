using System.Security.Claims;
using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Enrollments;
using CourseRegistration.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/enrollments")]
[Authorize]
public class EnrollmentsController(AppDbContext db, IEnrollmentService enrollmentService) : ControllerBase
{
    // POST /api/enrollments - the current student registers for a section
    [HttpPost]
    public async Task<ActionResult<EnrollmentResponse>> Enroll(EnrollRequest request)
    {
        var studentId = await GetCurrentStudentIdAsync();
        if (studentId is null)
        {
            return Forbid();
        }

        var result = await enrollmentService.EnrollAsync(studentId.Value, request.SectionId);

        return result.Type switch
        {
            EnrollmentResultType.SectionNotFound => NotFound(new { message = "Không tìm thấy lớp học phần." }),
            EnrollmentResultType.StudentNotFound => NotFound(new { message = "Không tìm thấy sinh viên." }),
            EnrollmentResultType.AlreadyRegistered => Conflict(new { message = result.Message }),
            EnrollmentResultType.ScheduleConflict => Conflict(new { message = result.Message }),
            EnrollmentResultType.Enrolled => Ok(await ToResponseAsync(result.Enrollment!)),
            EnrollmentResultType.Waitlisted => Ok(await ToResponseAsync(result.Enrollment!)),
            _ => StatusCode(500)
        };
    }

    // DELETE /api/enrollments/{id} - the current student drops a course (admins can drop on behalf of a student)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Drop(int id)
    {
        var isAdmin = User.IsInRole("Admin");
        var studentId = await GetCurrentStudentIdAsync();
        if (!isAdmin && studentId is null)
        {
            return Forbid();
        }

        var result = await enrollmentService.DropAsync(studentId ?? 0, id, isAdmin);

        return result.Type switch
        {
            EnrollmentResultType.EnrollmentNotFound => NotFound(),
            EnrollmentResultType.NotOwner => Forbid(),
            EnrollmentResultType.Dropped => Ok(await ToResponseAsync(result.Enrollment!)),
            _ => StatusCode(500)
        };
    }

    private async Task<int?> GetCurrentStudentIdAsync()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userIdClaim is null || !int.TryParse(userIdClaim, out var userId))
        {
            return null;
        }

        var student = await db.Students.FirstOrDefaultAsync(s => s.UserId == userId);
        return student?.Id;
    }

    private async Task<EnrollmentResponse> ToResponseAsync(Models.Enrollment enrollment)
    {
        var section = await db.CourseSections.Include(s => s.Course)
            .FirstAsync(s => s.Id == enrollment.SectionId);

        return new EnrollmentResponse
        {
            Id = enrollment.Id,
            SectionId = enrollment.SectionId,
            CourseCode = section.Course.Code,
            CourseTitle = section.Course.Title,
            Status = enrollment.Status.ToString(),
            RegisteredOn = enrollment.RegisteredOn
        };
    }
}
