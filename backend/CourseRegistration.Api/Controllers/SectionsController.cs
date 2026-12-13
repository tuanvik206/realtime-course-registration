using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Sections;
using CourseRegistration.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/sections")]
public class SectionsController(AppDbContext db) : ControllerBase
{
    // GET /api/sections?courseId=&semester=
    [HttpGet]
    public async Task<ActionResult<List<SectionResponse>>> GetSections(
        [FromQuery] int? courseId,
        [FromQuery] string? semester)
    {
        var query = db.CourseSections
            .Include(s => s.Course)
            .Include(s => s.Instructor).ThenInclude(i => i.User)
            .AsQueryable();

        if (courseId.HasValue)
        {
            query = query.Where(s => s.CourseId == courseId.Value);
        }
        if (!string.IsNullOrWhiteSpace(semester))
        {
            query = query.Where(s => s.Semester == semester);
        }

        var sections = await query.OrderBy(s => s.Course.Code).ToListAsync();

        return Ok(sections.Select(ToResponse).ToList());
    }

    // POST /api/sections (admin only)
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SectionResponse>> CreateSection(SectionCreateRequest request)
    {
        var courseExists = await db.Courses.AnyAsync(c => c.Id == request.CourseId);
        if (!courseExists)
        {
            return BadRequest(new { message = "Học phần không tồn tại." });
        }

        var instructorExists = await db.Instructors.AnyAsync(i => i.Id == request.InstructorId);
        if (!instructorExists)
        {
            return BadRequest(new { message = "Giảng viên không tồn tại." });
        }

        if (request.EndTime <= request.StartTime)
        {
            return BadRequest(new { message = "Giờ kết thúc phải sau giờ bắt đầu." });
        }

        if (!HasValidScheduleDays(request.ScheduleDays))
        {
            return BadRequest(new { message = "Ngày học phải gồm các giá trị Mon, Tue, Wed, Thu, Fri, Sat hoặc Sun." });
        }

        var examError = ValidateExamSchedule(request.ExamDate, request.ExamStartTime, request.ExamEndTime, request.ExamRoom);
        if (examError is not null)
        {
            return BadRequest(new { message = examError });
        }

        var section = new CourseSection
        {
            CourseId = request.CourseId,
            InstructorId = request.InstructorId,
            Semester = request.Semester.Trim(),
            Capacity = request.Capacity,
            SeatsTaken = 0,
            ScheduleDays = NormalizeScheduleDays(request.ScheduleDays),
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            ExamDate = request.ExamDate,
            ExamStartTime = request.ExamStartTime,
            ExamEndTime = request.ExamEndTime,
            ExamRoom = NormalizeExamRoom(request.ExamRoom)
        };
        db.CourseSections.Add(section);
        await db.SaveChangesAsync();

        await db.Entry(section).Reference(s => s.Course).LoadAsync();
        await db.Entry(section).Reference(s => s.Instructor).LoadAsync();
        await db.Entry(section.Instructor).Reference(i => i.User).LoadAsync();

        return CreatedAtAction(nameof(GetSections), new { courseId = section.CourseId }, ToResponse(section));
    }

    // PUT /api/sections/{id} (admin only)
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateSection(int id, SectionUpdateRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM \"CourseSections\" WHERE \"Id\" = {id} FOR UPDATE");
        var section = await db.CourseSections.FindAsync(id);
        if (section is null)
        {
            return NotFound();
        }

        var instructorExists = await db.Instructors.AnyAsync(i => i.Id == request.InstructorId);
        if (!instructorExists)
        {
            return BadRequest(new { message = "Giảng viên không tồn tại." });
        }

        if (request.EndTime <= request.StartTime)
        {
            return BadRequest(new { message = "Giờ kết thúc phải sau giờ bắt đầu." });
        }

        if (!HasValidScheduleDays(request.ScheduleDays))
        {
            return BadRequest(new { message = "Ngày học phải gồm các giá trị Mon, Tue, Wed, Thu, Fri, Sat hoặc Sun." });
        }

        var examError = ValidateExamSchedule(request.ExamDate, request.ExamStartTime, request.ExamEndTime, request.ExamRoom);
        if (examError is not null)
        {
            return BadRequest(new { message = examError });
        }

        if (request.Capacity < section.SeatsTaken)
        {
            return BadRequest(new { message = $"Sĩ số không thể thấp hơn {section.SeatsTaken} chỗ đã được đăng ký." });
        }

        section.InstructorId = request.InstructorId;
        section.Semester = request.Semester.Trim();
        section.Capacity = request.Capacity;
        section.ScheduleDays = NormalizeScheduleDays(request.ScheduleDays);
        section.StartTime = request.StartTime;
        section.EndTime = request.EndTime;
        section.ExamDate = request.ExamDate;
        section.ExamStartTime = request.ExamStartTime;
        section.ExamEndTime = request.ExamEndTime;
        section.ExamRoom = NormalizeExamRoom(request.ExamRoom);

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    // DELETE /api/sections/{id} (admin only)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteSection(int id)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM \"CourseSections\" WHERE \"Id\" = {id} FOR UPDATE");
        var section = await db.CourseSections.FindAsync(id);
        if (section is null)
        {
            return NotFound();
        }

        var hasEnrollments = await db.Enrollments.AnyAsync(e => e.SectionId == id);
        if (hasEnrollments)
        {
            return Conflict(new { message = "Không thể xóa lớp học phần đã có lịch sử đăng ký." });
        }

        db.CourseSections.Remove(section);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    // GET /api/sections/{id}/enrollments (admin only) - for the Enrollment Report screen
    [HttpGet("{id:int}/enrollments")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<SectionEnrollmentResponse>>> GetSectionEnrollments(int id)
    {
        var sectionExists = await db.CourseSections.AnyAsync(s => s.Id == id);
        if (!sectionExists)
        {
            return NotFound();
        }

        var enrollments = await db.Enrollments
            .Where(e => e.SectionId == id)
            .Include(e => e.Student).ThenInclude(s => s.User)
            .OrderBy(e => e.RegisteredOn)
            .Select(e => new SectionEnrollmentResponse
            {
                EnrollmentId = e.Id,
                StudentId = e.StudentId,
                StudentName = e.Student.User.Name,
                RollNo = e.Student.RollNo,
                Status = e.Status.ToString(),
                RegisteredOn = e.RegisteredOn
            })
            .ToListAsync();

        return Ok(enrollments);
    }

    private static SectionResponse ToResponse(CourseSection s) => new()
    {
        Id = s.Id,
        CourseId = s.CourseId,
        CourseCode = s.Course.Code,
        CourseTitle = s.Course.Title,
        Credits = s.Course.Credits,
        InstructorId = s.InstructorId,
        InstructorName = s.Instructor.User.Name,
        Semester = s.Semester,
        Capacity = s.Capacity,
        SeatsTaken = s.SeatsTaken,
        SeatsAvailable = Math.Max(0, s.Capacity - s.SeatsTaken),
        ScheduleDays = s.ScheduleDays,
        StartTime = s.StartTime,
        EndTime = s.EndTime,
        ExamDate = s.ExamDate,
        ExamStartTime = s.ExamStartTime,
        ExamEndTime = s.ExamEndTime,
        ExamRoom = s.ExamRoom
    };

    private static string? ValidateExamSchedule(
        DateOnly? examDate, TimeOnly? examStartTime, TimeOnly? examEndTime, string? examRoom)
    {
        if (examDate is null && (examStartTime.HasValue || examEndTime.HasValue || !string.IsNullOrWhiteSpace(examRoom)))
        {
            return "Hãy chọn ngày thi trước khi nhập giờ thi hoặc phòng thi.";
        }

        if (examStartTime.HasValue != examEndTime.HasValue)
        {
            return "Hãy nhập cả giờ bắt đầu và giờ kết thúc của ca thi.";
        }

        if (examStartTime.HasValue && examEndTime <= examStartTime)
        {
            return "Giờ kết thúc ca thi phải sau giờ bắt đầu.";
        }

        return null;
    }

    private static string? NormalizeExamRoom(string? examRoom)
        => string.IsNullOrWhiteSpace(examRoom) ? null : examRoom.Trim();

    private static bool HasValidScheduleDays(string days)
    {
        var validDays = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"
        };
        var values = days.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        return values.Length > 0 && values.All(validDays.Contains) &&
            values.Distinct(StringComparer.OrdinalIgnoreCase).Count() == values.Length;
    }

    private static string NormalizeScheduleDays(string days)
        => string.Join(",", days.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries));
}
