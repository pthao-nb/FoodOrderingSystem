using backend.DTOs.Admin;
using backend.DTOs.Food;
using backend.Services;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[Authorize(Roles = "admin")]
[ApiController]
[Route("api/[controller]")]
public class AdminController(IAdminService adminService) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardDto>> GetDashboard()
        => Ok(await adminService.GetDashboardAsync());

    [HttpGet("foods")]
    public async Task<ActionResult<List<FoodDto>>> GetFoods()
        => Ok(await adminService.GetFoodsAsync());

    [HttpPost("foods")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> CreateFood([FromForm] AdminFoodWriteDto request)
    {
        var result = await adminService.CreateFoodAsync(request, GetPublicBaseUrl());
        if (result.Food == null)
            return BadRequest(new { message = result.Error });

        return Created($"/api/Food/{result.Food.FoodId}", result.Food);
    }

    [HttpPut("foods/{id:int}")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UpdateFood(
        int id, [FromForm] AdminFoodWriteDto request)
    {
        var result = await adminService.UpdateFoodAsync(
            id, request, GetPublicBaseUrl());

        if (result.Food == null)
            return result.Error == "Không tìm thấy món ăn."
                ? NotFound(new { message = result.Error })
                : BadRequest(new { message = result.Error });

        return Ok(result.Food);
    }

    [HttpDelete("foods/{id:int}")]
    public async Task<IActionResult> DeleteFood(int id)
    {
        var result = await adminService.DeleteFoodAsync(id);
        return result switch
        {
            FoodDeleteResult.Deleted => NoContent(),
            FoodDeleteResult.NotFound => NotFound(new
            {
                message = "Không tìm thấy món ăn."
            }),
            _ => Conflict(new
            {
                message = "Không thể xóa món đã xuất hiện trong lịch sử đơn hàng."
            })
        };
    }

    [HttpGet("orders")]
    public async Task<ActionResult<List<AdminOrderDto>>> GetOrders()
        => Ok(await adminService.GetOrdersAsync());

    [HttpGet("orders/{id:int}")]
    public async Task<IActionResult> GetOrderDetail(int id)
    {
        var result = await adminService.GetOrderDetailAsync(id);
        return result == null
            ? NotFound(new { message = "Không tìm thấy đơn hàng." })
            : Ok(result);
    }

    [HttpGet("users")]
    public async Task<ActionResult<List<AdminUserDto>>> GetUsers()
        => Ok(await adminService.GetUsersAsync());

    [HttpPut("users/{id:int}")]
    public async Task<IActionResult> UpdateUser(
        int id, [FromBody] AdminUserUpdateDto request)
    {
        if (string.IsNullOrWhiteSpace(request.FullName) ||
            request.FullName.Trim().Length > 100 ||
            request.Email?.Trim().Length > 100 ||
            request.Phone?.Trim().Length > 15 ||
            (!string.IsNullOrWhiteSpace(request.Phone) &&
             !System.Text.RegularExpressions.Regex.IsMatch(request.Phone.Trim(), @"^[0-9]{9,15}$")) ||
            (!string.IsNullOrWhiteSpace(request.Email) &&
             !new EmailAddressAttribute().IsValid(request.Email.Trim())))
            return BadRequest(new { message = "Thông tin người dùng không hợp lệ." });

        var result = await adminService.UpdateUserAsync(id, request);
        return result switch
        {
            AdminUserUpdateResult.Updated => Ok(new
            {
                message = "Cập nhật người dùng thành công."
            }),
            AdminUserUpdateResult.NotFound => NotFound(new
            {
                message = "Không tìm thấy người dùng."
            }),
            AdminUserUpdateResult.InvalidRole => BadRequest(new
            {
                message = "Vai trò người dùng không hợp lệ."
            }),
            AdminUserUpdateResult.DuplicateEmail => Conflict(new
            {
                message = "Email này đã được tài khoản khác sử dụng."
            }),
            _ => BadRequest(new
            {
                message = "Mật khẩu mới phải có từ 6 đến 72 ký tự."
            })
        };
    }

    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        if (!int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier), out var currentUserId))
            return Forbid();

        var result = await adminService.DeleteUserAsync(id, currentUserId);
        return result switch
        {
            AdminUserDeleteResult.Deleted => NoContent(),
            AdminUserDeleteResult.NotFound => NotFound(new
            {
                message = "Không tìm thấy người dùng."
            }),
            AdminUserDeleteResult.CurrentUser => Conflict(new
            {
                message = "Không thể xóa tài khoản đang đăng nhập."
            }),
            _ => Conflict(new
            {
                message = "Không thể xóa người dùng đã có lịch sử đơn hàng."
            })
        };
    }

    [HttpGet("comments")]
    public async Task<ActionResult<List<AdminCommentDto>>> GetComments()
        => Ok(await adminService.GetCommentsAsync());

    [HttpDelete("comments/{id:int}")]
    public async Task<IActionResult> DeleteComment(int id)
    {
        var deleted = await adminService.DeleteCommentAsync(id);
        return deleted
            ? NoContent()
            : NotFound(new { message = "Không tìm thấy bình luận." });
    }

    private string GetPublicBaseUrl()
        => $"{Request.Scheme}://{Request.Host}";
}
