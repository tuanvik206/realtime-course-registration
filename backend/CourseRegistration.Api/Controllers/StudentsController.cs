using System.Security.Claims;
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
}
