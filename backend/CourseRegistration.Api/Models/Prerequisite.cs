namespace CourseRegistration.Api.Models;

public class Prerequisite
{
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    public int RequiredCourseId { get; set; }
    public Course RequiredCourse { get; set; } = null!;
}
