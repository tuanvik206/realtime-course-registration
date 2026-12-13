namespace CourseRegistration.Api.Models;

public class CourseSection
{
    public int Id { get; set; }

    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    public int InstructorId { get; set; }
    public Instructor Instructor { get; set; } = null!;

    public string Semester { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int SeatsTaken { get; set; }

    // Schedule: which days of the week and what time block, e.g. "Mon,Wed,Fri" + 10:00-11:00
    public string ScheduleDays { get; set; } = string.Empty;
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    // Exam details are optional until the academic office publishes the exam plan.
    public DateOnly? ExamDate { get; set; }
    public TimeOnly? ExamStartTime { get; set; }
    public TimeOnly? ExamEndTime { get; set; }
    public string? ExamRoom { get; set; }

    public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
}
