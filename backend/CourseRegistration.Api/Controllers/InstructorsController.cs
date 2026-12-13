using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Instructors;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/instructors")]
[Authorize(Roles = "Admin")]
public class InstructorsController(AppDbContext db) : ControllerBase
{
    // Used to populate the instructor picker on the Manage Sections screen.
    [HttpGet]
    public async Task<ActionResult<List<InstructorResponse>>> GetInstructors()
    {
        var instructors = await db.Instructors
            .Include(i => i.User)
            .Include(i => i.Department)
            .OrderBy(i => i.User.Name)
            .Select(i => new InstructorResponse
            {
                Id = i.Id,
                Name = i.User.Name,
                DepartmentName = i.Department.Name
            })
            .ToListAsync();

        return Ok(instructors);
    }
}
