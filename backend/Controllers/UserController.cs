using backend.DTOs.User;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;

        public UserController(IUserService userService)
        {
            _userService = userService;
        }

        // Lấy hồ sơ người dùng đang đăng nhập
        [HttpGet("profile")]
        public async Task<IActionResult> GetProfile()
        {
            var uidClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(uidClaim, out int uid))
            {
                return Unauthorized(new { message = "Thông tin đăng nhập không hợp lệ!" });
            }

            var profile = await _userService.GetProfileAsync(uid);

            if (profile == null)
            {
                return NotFound(new { message = "Không tìm thấy người dùng!" });
            }

            return Ok(profile);
        }

        // Cập nhật hồ sơ người dùng đang đăng nhập
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile(
            [FromBody] UpdateUserProfileDto dto)
        {
            var uidClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(uidClaim, out int uid))
            {
                return Unauthorized(new { message = "Thông tin đăng nhập không hợp lệ!" });
            }

            var result = await _userService.UpdateProfileAsync(uid, dto);

            if (!result.Success)
            {
                return NotFound(new { message = result.Message });
            }

            return Ok(new { message = result.Message });
        }

        // Đổi mật khẩu người dùng đang đăng nhập
        [HttpPut("change-password")]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordDto dto)
        {
            var uidClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(uidClaim, out int uid))
            {
                return Unauthorized(new
                {
                    message = "Thông tin đăng nhập không hợp lệ!"
                });
            }

            var result = await _userService.ChangePasswordAsync(uid, dto);

            if (!result.Success)
            {
                return BadRequest(new
                {
                    message = result.Message
                });
            }

            return Ok(new
            {
                message = result.Message
            });
        }
    }
}