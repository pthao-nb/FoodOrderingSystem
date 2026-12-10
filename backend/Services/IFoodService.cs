using backend.DTOs.Food;

namespace backend.Services
{
    public interface IFoodService
    {
        Task<List<FoodDto>> GetAllFoodsAsync();
        Task<List<FoodDto>> GetDealsAsync();
        Task<List<FoodDto>> GetSuggestionsAsync(string keyword, int? categoryId = null);
        Task<MenuResult> GetMenuAsync(MenuQuery query);
        Task<FoodDto?> GetFoodByIdAsync(int id);
        Task<List<FoodCommentDto>?> GetCommentsByFoodIdAsync(int foodId);
        Task<(FoodCommentDto? Comment, string? Error, bool NotFound)> AddCommentAsync(int foodId, int userId, string content);
    }
}