namespace CourseRegistration.Api.DTOs.Sections;

public class SectionResponse
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public int Credits { get; set; }
    public int InstructorId { get; set; }
    public string InstructorName { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int SeatsTaken { get; set; }
    public int SeatsAvailable { get; set; }
    public string ScheduleDays { get; set; } = string.Empty;
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public DateOnly? ExamDate { get; set; }
    public TimeOnly? ExamStartTime { get; set; }
    public TimeOnly? ExamEndTime { get; set; }
    public string? ExamRoom { get; set; }
}
