using CourseRegistration.Api.Models;

namespace CourseRegistration.Api.Services;

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) GenerateToken(User user);
}
