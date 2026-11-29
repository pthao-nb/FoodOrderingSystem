using backend.DTOs.Admin;
using backend.DTOs.Food;

namespace backend.Services;

public interface IAdminService
{
    Task<AdminDashboardDto> GetDashboardAsync();
    Task<List<FoodDto>> GetFoodsAsync();
    Task<(FoodDto? Food, string? Error)> CreateFoodAsync(
        AdminFoodWriteDto request, string publicBaseUrl);
    Task<(FoodDto? Food, string? Error)> UpdateFoodAsync(
        int id, AdminFoodWriteDto request, string publicBaseUrl);
    Task<FoodDeleteResult> DeleteFoodAsync(int id);
    Task<List<AdminOrderDto>> GetOrdersAsync();
    Task<AdminOrderDetailDto?> GetOrderDetailAsync(int id);
    Task<List<AdminUserDto>> GetUsersAsync();
    Task<AdminUserUpdateResult> UpdateUserAsync(
        int id, AdminUserUpdateDto request);
    Task<AdminUserDeleteResult> DeleteUserAsync(int id, int currentUserId);
    Task<List<AdminCommentDto>> GetCommentsAsync();
    Task<bool> DeleteCommentAsync(int id);
}

public enum FoodDeleteResult
{
    Deleted,
    NotFound,
    HasOrderHistory
}

public enum AdminUserUpdateResult
{
    Updated,
    NotFound,
    InvalidRole,
    DuplicateEmail,
    InvalidPassword
}

public enum AdminUserDeleteResult
{
    Deleted,
    NotFound,
    HasOrderHistory,
    CurrentUser
}
