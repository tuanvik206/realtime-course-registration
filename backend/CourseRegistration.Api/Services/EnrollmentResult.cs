using CourseRegistration.Api.Models;

namespace CourseRegistration.Api.Services;

public enum EnrollmentResultType
{
    Enrolled,
    Waitlisted,
    Dropped,
    AlreadyRegistered,
    ScheduleConflict,
    SectionNotFound,
    StudentNotFound,
    EnrollmentNotFound,
    NotOwner
}

public class EnrollmentResult
{
    public EnrollmentResultType Type { get; set; }
    public Enrollment? Enrollment { get; set; }
    public string? Message { get; set; }

    public static EnrollmentResult Of(EnrollmentResultType type, string? message = null, Enrollment? enrollment = null)
        => new() { Type = type, Message = message, Enrollment = enrollment };
}
