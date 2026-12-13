namespace CourseRegistration.Api.DTOs.Courses;

public class CourseDetailResponse
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public int Credits { get; set; }
    public string Description { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public List<string> PrerequisiteCodes { get; set; } = new();
    public List<CourseSectionSummary> Sections { get; set; } = new();
}

public class CourseSectionSummary
{
    public int Id { get; set; }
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
