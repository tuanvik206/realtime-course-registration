namespace CourseRegistration.Api.DTOs.Enrollments;

public class EnrollmentResponse
{
    public int Id { get; set; }
    public int SectionId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RegisteredOn { get; set; }
}
