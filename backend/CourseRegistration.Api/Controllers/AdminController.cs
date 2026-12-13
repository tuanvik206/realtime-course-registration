using CourseRegistration.Api.Data;
using CourseRegistration.Api.DTOs.Admin;
using CourseRegistration.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController(AppDbContext db) : ControllerBase
{
    // GET /api/admin/stats - powers the Admin Dashboard's stat cards + enrollment trend chart
    [HttpGet("stats")]
    public async Task<ActionResult<AdminStatsResponse>> GetStats()
    {
        var totalStudents = await db.Students.CountAsync();
        var totalCourses = await db.Courses.CountAsync();
        var totalSections = await db.CourseSections.CountAsync();
        var activeEnrollments = await db.Enrollments.CountAsync(e => e.Status != EnrollmentStatus.Dropped);

        var since = DateTime.UtcNow.Date.AddDays(-13);
        var dailyCounts = await db.Enrollments
            .Where(e => e.RegisteredOn >= since)
            .GroupBy(e => e.RegisteredOn.Date)
            .Select(g => new { Date = g.Key, Count = g.Count() })
            .ToListAsync();

        var trend = Enumerable.Range(0, 14)
            .Select(offset => DateOnly.FromDateTime(since.AddDays(offset)))
            .Select(date => new EnrollmentTrendPoint
            {
                Date = date,
                Count = dailyCounts.FirstOrDefault(d => DateOnly.FromDateTime(d.Date) == date)?.Count ?? 0
            })
            .ToList();

        return Ok(new AdminStatsResponse
        {
            TotalStudents = totalStudents,
            TotalCourses = totalCourses,
            TotalSections = totalSections,
            ActiveEnrollments = activeEnrollments,
            EnrollmentTrend = trend
        });
    }
}
