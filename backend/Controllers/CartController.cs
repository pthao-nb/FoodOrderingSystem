
using backend.DTOs.Cart;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace backend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CartController(ICartService cartService) : ControllerBase
{
    // Lấy ID người dùng đang đăng nhập
    private bool TryGetUserId(out int userId)
    {
        return int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId);
    }

    // Lấy giỏ hàng
    [HttpGet]
    public async Task<IActionResult> GetCart()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await cartService.GetCartAsync(userId);

        return Ok(result);
    }

    // Thêm món vào giỏ hàng
    [HttpPost("items")]
    public async Task<IActionResult> AddItem(AddCartItemDto dto)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (!await cartService.AddItemAsync(
            userId, dto.FoodId, dto.Quantity))
        {
            return BadRequest(new
            {
                message = "Không thể thêm món vào giỏ hàng. Vui lòng kiểm tra món ăn và số lượng."
            });
        }

        return Ok(new
        {
            message = "Đã thêm món vào giỏ hàng."
        });
    }

    // Cập nhật số lượng món
    [HttpPut("items/{foodId:int}")]
    public async Task<IActionResult> UpdateQuantity(
        int foodId, UpdateCartItemDto dto)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (!await cartService.UpdateQuantityAsync(
            userId, foodId, dto.Quantity))
        {
            return NotFound(new
            {
                message = "Không tìm thấy món trong giỏ hàng."
            });
        }

        return Ok(new
        {
            message = "Đã cập nhật số lượng món."
        });
    }

    // Xóa món khỏi giỏ hàng
    [HttpDelete("items/{foodId:int}")]
    public async Task<IActionResult> RemoveItem(int foodId)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (!await cartService.RemoveItemAsync(userId, foodId))
        {
            return NotFound(new
            {
                message = "Không tìm thấy món trong giỏ hàng."
            });
        }

        return Ok(new
        {
            message = "Đã xóa món khỏi giỏ hàng."
        });
    }
}
