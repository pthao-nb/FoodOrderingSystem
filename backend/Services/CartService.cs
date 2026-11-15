using backend.Models;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace backend.Services;

public class CartService(FoodOrderingDbContext context) : ICartService
{
    public async Task<bool> AddItemAsync(int userId, int foodId, int quantity)
    {
        if (quantity < 1 || quantity > 99)
            return false;

        if (!await context.Foods.AnyAsync(f => f.MaMon == foodId) ||
            !await context.Users.AnyAsync(u => u.UID == userId))
            return false;

        await using var transaction =
            await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var updated = await context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE Giohang SET Soluong = Soluong + {quantity} WHERE UID = {userId} AND Mamon = {foodId}");

        if (updated == 0)
        {
            await context.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO Giohang (UID, Mamon, Soluong) VALUES ({userId}, {foodId}, {quantity})");
        }

        await transaction.CommitAsync();
        return true;
    }
}