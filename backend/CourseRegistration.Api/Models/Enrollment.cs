namespace CourseRegistration.Api.Models;

public class Enrollment
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    public int SectionId { get; set; }
    public CourseSection Section { get; set; } = null!;

    public EnrollmentStatus Status { get; set; }
    public DateTime RegisteredOn { get; set; }
}
