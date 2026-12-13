using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Departments;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/departments")]
public class DepartmentsController(AppDbContext db) : ControllerBase
{
    // Public (no [Authorize]) - needed to populate the department picker on the registration form,
    // which runs before the user has a token.
    [HttpGet]
    public async Task<ActionResult<List<DepartmentResponse>>> GetDepartments()
    {
        var departments = await db.Departments
            .OrderBy(d => d.Name)
            .Select(d => new DepartmentResponse { Id = d.Id, Name = d.Name })
            .ToListAsync();

        return Ok(departments);
    }
}
