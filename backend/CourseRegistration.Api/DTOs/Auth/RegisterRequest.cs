using System.ComponentModel.DataAnnotations;

namespace CourseRegistration.Api.DTOs.Auth;

public class RegisterRequest
{
    [Required]
    [StringLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    [StringLength(72)]
    public string Password { get; set; } = string.Empty;

    [Required]
    [StringLength(30)]
    public string RollNo { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int DepartmentId { get; set; }
}
