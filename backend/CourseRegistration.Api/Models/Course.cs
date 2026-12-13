namespace CourseRegistration.Api.Models;

public class Course
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public int Credits { get; set; }
    public string Description { get; set; } = string.Empty;

    public int DepartmentId { get; set; }
    public Department Department { get; set; } = null!;

    public ICollection<CourseSection> Sections { get; set; } = new List<CourseSection>();

    // Prerequisites this course requires
    public ICollection<Prerequisite> Prerequisites { get; set; } = new List<Prerequisite>();
    // Courses that require this course as a prerequisite
    public ICollection<Prerequisite> RequiredByCourses { get; set; } = new List<Prerequisite>();
}
