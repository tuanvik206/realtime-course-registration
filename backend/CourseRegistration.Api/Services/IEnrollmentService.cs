namespace CourseRegistration.Api.Services;

public interface IEnrollmentService
{
    Task<EnrollmentResult> EnrollAsync(int studentId, int sectionId);
    Task<EnrollmentResult> DropAsync(int studentId, int enrollmentId, bool isAdmin);
}
