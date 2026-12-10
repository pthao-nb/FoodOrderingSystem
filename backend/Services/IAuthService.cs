using backend.DTOs.Auth;

namespace backend.Services
{
    public interface IAuthService
    {
        Task<(bool Success, string Message)> RequestRegisterOtpAsync(RegisterDto dto);

        Task<(bool Success, string Message)> VerifyRegisterOtpAsync(VerifyRegisterOtpDto dto);

        Task<AuthResponseDto?> LoginAsync(LoginDto dto);

        Task<bool> CheckAccountExistsAsync(string taikhoan);
        
        Task<(bool Success, string Message)> VerifyForgotPasswordAsync(
    VerifyForgotPasswordDto dto
        );

        Task<(bool Success, string Message)> ResetForgotPasswordAsync(
            ResetForgotPasswordDto dto
        );
    }
}