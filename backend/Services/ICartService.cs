using backend.DTOs.Cart;

namespace backend.Services;

public interface ICartService
{
    Task<bool> AddItemAsync(int userId, int foodId, int quantity);

    Task<CartResultDto> GetCartAsync(int userId);

    Task<bool> UpdateQuantityAsync(int userId, int foodId, int quantity);

    Task<bool> RemoveItemAsync(int userId, int foodId);
}