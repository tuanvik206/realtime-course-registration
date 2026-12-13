namespace CourseRegistration.Api.DTOs.Admin;

public class AdminStatsResponse
{
    public int TotalStudents { get; set; }
    public int TotalCourses { get; set; }
    public int TotalSections { get; set; }
    public int ActiveEnrollments { get; set; }
    public List<EnrollmentTrendPoint> EnrollmentTrend { get; set; } = new();
}

public class EnrollmentTrendPoint
{
    public DateOnly Date { get; set; }
    public int Count { get; set; }
}
