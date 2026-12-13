using System.ComponentModel.DataAnnotations;

namespace CourseRegistration.Api.DTOs.Enrollments;

public class EnrollRequest
{
    [Range(1, int.MaxValue)]
    public int SectionId { get; set; }
}
