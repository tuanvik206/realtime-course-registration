using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Courses;
using CourseRegistration.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/courses")]
public class CoursesController(AppDbContext db) : ControllerBase
{
    // GET /api/courses?search=&departmentId=&credits=&semester=
    [HttpGet]
    public async Task<ActionResult<List<CourseResponse>>> GetCourses(
        [FromQuery] string? search,
        [FromQuery] int? departmentId,
        [FromQuery] int? credits,
        [FromQuery] string? semester)
    {
        var query = db.Courses.Include(c => c.Department).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(c => c.Code.Contains(search) || c.Title.Contains(search));
        }
        if (departmentId.HasValue)
        {
            query = query.Where(c => c.DepartmentId == departmentId.Value);
        }
        if (credits.HasValue)
        {
            query = query.Where(c => c.Credits == credits.Value);
        }
        if (!string.IsNullOrWhiteSpace(semester))
        {
            var semesterAliases = GetSemesterAliases(semester.Trim());
            query = query.Where(c => c.Sections.Any(s => semesterAliases.Contains(s.Semester)));
        }

        var courses = await query
            .OrderBy(c => c.Code)
            .Select(c => new CourseResponse
            {
                Id = c.Id,
                Code = c.Code,
                Title = c.Title,
                Credits = c.Credits,
                Description = c.Description,
                DepartmentId = c.DepartmentId,
                DepartmentName = c.Department.Name
            })
            .ToListAsync();

        return Ok(courses);
    }

    // GET /api/courses/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CourseDetailResponse>> GetCourse(int id)
    {
        var course = await db.Courses
            .Include(c => c.Department)
            .Include(c => c.Sections).ThenInclude(s => s.Instructor).ThenInclude(i => i.User)
            .Include(c => c.Prerequisites).ThenInclude(p => p.RequiredCourse)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (course is null)
        {
            return NotFound();
        }

        var response = new CourseDetailResponse
        {
            Id = course.Id,
            Code = course.Code,
            Title = course.Title,
            Credits = course.Credits,
            Description = course.Description,
            DepartmentId = course.DepartmentId,
            DepartmentName = course.Department.Name,
            PrerequisiteCodes = course.Prerequisites.Select(p => p.RequiredCourse.Code).ToList(),
            Sections = course.Sections.Select(s => new CourseSectionSummary
            {
                Id = s.Id,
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
            }).ToList()
        };

        return Ok(response);
    }

    // POST /api/courses (admin only)
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CourseResponse>> CreateCourse(CourseCreateRequest request)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        var title = request.Title.Trim();
        var departmentExists = await db.Departments.AnyAsync(d => d.Id == request.DepartmentId);
        if (!departmentExists)
        {
            return BadRequest(new { message = "Khoa không tồn tại." });
        }

        if (await db.Courses.AnyAsync(c => c.Code == code))
        {
            return Conflict(new { message = "Mã học phần này đã tồn tại." });
        }

        var course = new Course
        {
            Code = code,
            Title = title,
            Credits = request.Credits,
            Description = request.Description.Trim(),
            DepartmentId = request.DepartmentId
        };
        db.Courses.Add(course);
        await db.SaveChangesAsync();

        var department = await db.Departments.FindAsync(course.DepartmentId);

        return CreatedAtAction(nameof(GetCourse), new { id = course.Id }, new CourseResponse
        {
            Id = course.Id,
            Code = course.Code,
            Title = course.Title,
            Credits = course.Credits,
            Description = course.Description,
            DepartmentId = course.DepartmentId,
            DepartmentName = department!.Name
        });
    }

    // PUT /api/courses/{id} (admin only)
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateCourse(int id, CourseUpdateRequest request)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        var course = await db.Courses.FindAsync(id);
        if (course is null)
        {
            return NotFound();
        }

        var departmentExists = await db.Departments.AnyAsync(d => d.Id == request.DepartmentId);
        if (!departmentExists)
        {
            return BadRequest(new { message = "Khoa không tồn tại." });
        }

        if (await db.Courses.AnyAsync(c => c.Code == code && c.Id != id))
        {
            return Conflict(new { message = "Mã học phần này đã tồn tại." });
        }

        course.Code = code;
        course.Title = request.Title.Trim();
        course.Credits = request.Credits;
        course.Description = request.Description.Trim();
        course.DepartmentId = request.DepartmentId;

        await db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/courses/{id} (admin only)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteCourse(int id)
    {
        var course = await db.Courses.FindAsync(id);
        if (course is null)
        {
            return NotFound();
        }

        var hasSections = await db.CourseSections.AnyAsync(s => s.CourseId == id);
        var hasPrerequisites = await db.Prerequisites.AnyAsync(p => p.CourseId == id || p.RequiredCourseId == id);
        if (hasSections || hasPrerequisites)
        {
            return Conflict(new { message = "Không thể xóa học phần đang có lớp hoặc được dùng làm học phần tiên quyết." });
        }

        db.Courses.Remove(course);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static string[] GetSemesterAliases(string semester)
    {
        var aliases = new List<string> { semester };
        var seasons = new (string Vietnamese, string English)[]
        {
            ("Học kỳ Thu", "Fall"),
            ("Học kỳ Xuân", "Spring"),
            ("Học kỳ Hè", "Summer")
        };

        foreach (var (vietnamese, english) in seasons)
        {
            if (semester.StartsWith(vietnamese, StringComparison.OrdinalIgnoreCase))
            {
                aliases.Add(english + semester[vietnamese.Length..]);
            }
            else if (semester.StartsWith(english, StringComparison.OrdinalIgnoreCase))
            {
                aliases.Add(vietnamese + semester[english.Length..]);
            }
        }

        return aliases.ToArray();
    }
}
