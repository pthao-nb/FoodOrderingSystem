
using backend.DTOs.Cart;
using backend.Models;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace backend.Services;

public class CartService(FoodOrderingDbContext context) : ICartService
{
    // Thêm món vào giỏ hàng
    public async Task<bool> AddItemAsync(int userId, int foodId, int quantity)
    {
        if (quantity < 1 || quantity > 99)
            return false;

        if (!await context.Foods.AnyAsync(f => f.MaMon == foodId) ||
            !await context.Users.AnyAsync(u => u.UID == userId))
            return false;

        await using var transaction =
            await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var cartItem = await context.CartItems
            .FirstOrDefaultAsync(c => c.UID == userId && c.MaMon == foodId);

        if (cartItem != null)
        {
            if (cartItem.SoLuong + quantity > 99)
                return false;

            cartItem.SoLuong += quantity;
        }
        else
        {
            context.CartItems.Add(new CartItem
            {
                UID = userId,
                MaMon = foodId,
                SoLuong = quantity
            });
        }

        await context.SaveChangesAsync();
        await transaction.CommitAsync();

        return true;
    }

    // Lấy danh sách món trong giỏ hàng
    public async Task<CartResultDto> GetCartAsync(int userId)
    {
        var cartItems = await context.CartItems
            .Where(c => c.UID == userId)
            .Include(c => c.Food)
            .ToListAsync();

        var result = new CartResultDto();

        foreach (var item in cartItems)
        {
            if (item.Food == null)
                continue;

            var subtotal = item.Food.GiaBan * item.SoLuong;

            result.Items.Add(new CartItemDto
            {
                FoodId = item.MaMon,
                FoodName = item.Food.TenMon,
                Price = item.Food.GiaBan,
                ImageUrl = item.Food.Anh,
                Quantity = item.SoLuong,
                Subtotal = subtotal
            });

            result.Total += subtotal;
        }

        return result;
    }

    // Cập nhật số lượng món trong giỏ hàng
    public async Task<bool> UpdateQuantityAsync(
        int userId, int foodId, int quantity)
    {
        if (quantity < 1 || quantity > 99)
            return false;

        var cartItem = await context.CartItems
            .FirstOrDefaultAsync(c =>
                c.UID == userId && c.MaMon == foodId);

        if (cartItem == null)
            return false;

        cartItem.SoLuong = quantity;

        await context.SaveChangesAsync();

        return true;
    }

    // Xóa món khỏi giỏ hàng
    public async Task<bool> RemoveItemAsync(int userId, int foodId)
    {
        var cartItem = await context.CartItems
            .FirstOrDefaultAsync(c =>
                c.UID == userId && c.MaMon == foodId);

        if (cartItem == null)
            return false;

        context.CartItems.Remove(cartItem);

        await context.SaveChangesAsync();

        return true;
    }
}
