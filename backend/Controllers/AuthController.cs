
using backend.DTOs.Auth;
using backend.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        // Bước 1 đăng ký: gửi mã OTP xác thực qua email
        [HttpPost("register/request-otp")]
        public async Task<IActionResult> RequestRegisterOtp(RegisterDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _authService.RequestRegisterOtpAsync(dto);

            if (!result.Success)
                return BadRequest(new { message = result.Message });

            return Ok(new { message = result.Message });
        }

        // Bước 2 đăng ký: xác thực OTP và tạo tài khoản
        [HttpPost("register/verify-otp")]
        public async Task<IActionResult> VerifyRegisterOtp(VerifyRegisterOtpDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _authService.VerifyRegisterOtpAsync(dto);

            if (!result.Success)
                return BadRequest(new { message = result.Message });

            return Ok(new { message = result.Message });
        }

        // Endpoint cũ: yêu cầu xác thực OTP trước khi tạo tài khoản
        [HttpPost("register")]
        public IActionResult Register()
            => BadRequest(new { message = "Vui lòng xác thực mã OTP qua email để hoàn tất đăng ký." });

        // API đăng nhập
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _authService.LoginAsync(dto);

            if (result == null)
                return Unauthorized(new
                {
                    message = "Tài khoản hoặc mật khẩu không chính xác!"
                });

            return Ok(result);
        }

        // API xác nhận tài khoản khi quên mật khẩu
        [HttpPost("forgot-password/verify")]
        public async Task<IActionResult> VerifyForgotPassword(
            VerifyForgotPasswordDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _authService.VerifyForgotPasswordAsync(dto);

            if (!result.Success)
                return BadRequest(new { message = result.Message });

            return Ok(new { message = result.Message });
        }

        // API đặt lại mật khẩu
        [HttpPost("forgot-password/reset")]
        public async Task<IActionResult> ResetForgotPassword(
            ResetForgotPasswordDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _authService.ResetForgotPasswordAsync(dto);

            if (!result.Success)
                return BadRequest(new { message = result.Message });

            return Ok(new { message = result.Message });
        }

        // API lấy thông tin người dùng đang đăng nhập
        [Authorize]
        [HttpGet("me")]
        public IActionResult GetCurrentUser()
        {
            return Ok(new
            {
                UID = User.FindFirst(ClaimTypes.NameIdentifier)?.Value,
                Taikhoan = User.FindFirst(ClaimTypes.Name)?.Value,
                Role = User.FindFirst(ClaimTypes.Role)?.Value
            });
        }

        // API kiểm tra tài khoản khi người dùng chọn Quên mật khẩu
        [HttpGet("check-account")]
        public async Task<IActionResult> CheckAccount([FromQuery] string taikhoan)
        {
            if (string.IsNullOrWhiteSpace(taikhoan))
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập tài khoản!"
                });
            }

            bool exists = await _authService.CheckAccountExistsAsync(taikhoan);

            return Ok(new
            {
                exists = exists
            });
        }
    }
}
