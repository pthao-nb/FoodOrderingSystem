using backend.DTOs.User;

namespace backend.Services
{
    public interface IUserService
    {
        Task<UserProfileDto?> GetProfileAsync(int uid);

        Task<(bool Success, string Message)> UpdateProfileAsync(
            int uid,
            UpdateUserProfileDto dto
        );

        Task<(bool Success, string Message)> ChangePasswordAsync(
            int uid,
            ChangePasswordDto dto
        );
    }
}