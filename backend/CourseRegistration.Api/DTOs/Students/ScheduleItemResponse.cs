namespace CourseRegistration.Api.DTOs.Students;

public class ScheduleItemResponse
{
    public int EnrollmentId { get; set; }
    public int SectionId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public int Credits { get; set; }
    public string InstructorName { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public string ScheduleDays { get; set; } = string.Empty;
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public DateOnly? ExamDate { get; set; }
    public TimeOnly? ExamStartTime { get; set; }
    public TimeOnly? ExamEndTime { get; set; }
    public string? ExamRoom { get; set; }
    public string Status { get; set; } = string.Empty;
}
