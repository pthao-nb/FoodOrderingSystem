
using backend.DTOs.Order;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace backend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class OrderController(IOrderService orderService) : ControllerBase
{
    // Lấy ID người dùng đang đăng nhập
    private bool TryGetUserId(out int userId)
    {
        return int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId);
    }

    // Tạo đơn hàng
    [HttpPost]
    public async Task<IActionResult> CreateOrder(CreateOrderDto dto)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await orderService.CreateOrderAsync(userId, dto);

        if (result == null)
        {
            return BadRequest(new
            {
                message = "Không thể đặt hàng. Vui lòng kiểm tra giỏ hàng và thông tin người nhận."
            });
        }

        return Ok(result);
    }

    // Lấy thông tin người nhận mặc định từ tài khoản
    [HttpGet("checkout-info")]
    public async Task<IActionResult> GetCheckoutInfo()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await orderService.GetCheckoutInfoAsync(userId);

        if (result == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy thông tin khách hàng."
            });
        }

        return Ok(result);
    }
}
