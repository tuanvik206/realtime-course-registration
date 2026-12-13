namespace CourseRegistration.Api.DTOs.Sections;

public class SectionEnrollmentResponse
{
    public int EnrollmentId { get; set; }
    public int StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string RollNo { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RegisteredOn { get; set; }
}
