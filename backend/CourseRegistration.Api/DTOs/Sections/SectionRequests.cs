using System.ComponentModel.DataAnnotations;

namespace CourseRegistration.Api.DTOs.Sections;

public class SectionCreateRequest
{
    [Range(1, int.MaxValue)]
    public int CourseId { get; set; }

    [Range(1, int.MaxValue)]
    public int InstructorId { get; set; }

    [Required]
    [StringLength(80)]
    public string Semester { get; set; } = string.Empty;

    [Range(1, 1000)]
    public int Capacity { get; set; }

    [Required]
    [StringLength(30)]
    public string ScheduleDays { get; set; } = string.Empty;

    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    public DateOnly? ExamDate { get; set; }
    public TimeOnly? ExamStartTime { get; set; }
    public TimeOnly? ExamEndTime { get; set; }

    [StringLength(120)]
    public string? ExamRoom { get; set; }
}

public class SectionUpdateRequest
{
    [Range(1, int.MaxValue)]
    public int InstructorId { get; set; }

    [Required]
    [StringLength(80)]
    public string Semester { get; set; } = string.Empty;

    [Range(1, 1000)]
    public int Capacity { get; set; }

    [Required]
    [StringLength(30)]
    public string ScheduleDays { get; set; } = string.Empty;

    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    public DateOnly? ExamDate { get; set; }
    public TimeOnly? ExamStartTime { get; set; }
    public TimeOnly? ExamEndTime { get; set; }

    [StringLength(120)]
    public string? ExamRoom { get; set; }
}
