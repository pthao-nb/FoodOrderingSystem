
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

    // Lấy danh sách đơn hàng của người dùng
    [HttpGet]
    public async Task<IActionResult> GetOrders()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await orderService.GetOrdersByUserAsync(userId);

        return Ok(result);
    }

    // Lấy chi tiết đơn hàng
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetOrderDetail(int id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await orderService.GetOrderDetailAsync(userId, id);

        if (result == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy đơn hàng."
            });
        }

        return Ok(result);
    }

    // Admin cập nhật trạng thái đơn hàng
    [Authorize(Roles = "admin")]
    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> UpdateOrderStatus(
        int id,
        UpdateOrderStatusDto dto)
    {
        var result = await orderService.UpdateOrderStatusAsync(
            id,
            dto.Status);

        if (!result)
        {
            return BadRequest(new
            {
                message = "Không thể cập nhật trạng thái đơn hàng."
            });
        }

        return Ok(new
        {
            message = "Cập nhật trạng thái đơn hàng thành công."
        });
    }

    // Khách hàng hủy đơn khi đang ở trạng thái Đang xử lý
    [HttpPut("{id:int}/cancel")]
    public async Task<IActionResult> CancelOrder(int id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await orderService.CancelOrderAsync(userId, id);
        return result switch
        {
            CancelOrderResult.NotFound => NotFound(new
            {
                message = "Không tìm thấy đơn hàng hoặc bạn không có quyền hủy đơn hàng này."
            }),
            CancelOrderResult.NotCancellable => BadRequest(new
            {
                message = "Chỉ có thể hủy đơn hàng khi đang ở trạng thái Đang xử lý."
            }),
            _ => Ok(new
            {
                message = "Đã hủy đơn hàng thành công.",
                status = "Đã hủy"
            })
        };
    }
}
