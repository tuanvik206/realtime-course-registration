using System.ComponentModel.DataAnnotations;

namespace CourseRegistration.Api.DTOs.Students;

public class UpdateStudentProfileRequest
{
    [Required]
    [StringLength(120, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;
}

public class ChangeStudentPasswordRequest
{
    [Required]
    [StringLength(128)]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    [StringLength(72)]
    public string NewPassword { get; set; } = string.Empty;
}
