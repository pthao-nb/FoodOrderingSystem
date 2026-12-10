
using backend.DTOs.Auth;
using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace backend.Services
{
    public class AuthService : IAuthService
    {
        private const int OtpExpiryMinutes = 5;
        private const int OtpResendCooldownSeconds = 60;
        private const int MaxOtpVerifyAttempts = 5;

        private readonly FoodOrderingDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IMemoryCache _cache;
        private readonly IEmailService _emailService;

        public AuthService(
            FoodOrderingDbContext context,
            IConfiguration configuration,
            IMemoryCache cache,
            IEmailService emailService)
        {
            _context = context;
            _configuration = configuration;
            _cache = cache;
            _emailService = emailService;
        }

        private sealed class PendingRegistrationOtp
        {
            public string Hoten { get; set; } = string.Empty;
            public string Taikhoan { get; set; } = string.Empty;
            public string PasswordHash { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string? DienthoaiKH { get; set; }
            public string? DiachiKH { get; set; }
            public DateTime? Ngaysinh { get; set; }
            public byte[] OtpHash { get; set; } = [];
            public DateTime LastSentAtUtc { get; set; }
            public DateTime ExpiresAtUtc { get; set; }
            public int FailedAttempts { get; set; }
        }

        private static string GetOtpCacheKey(string normalizedEmail)
            => $"reg_otp:{normalizedEmail}";

        private static byte[] ComputeOtpHash(string normalizedEmail, string otp)
            => SHA256.HashData(Encoding.UTF8.GetBytes($"{normalizedEmail}:{otp}"));

        // Bước 1: Kiểm tra thông tin đăng ký và gửi mã OTP qua email
        public async Task<(bool Success, string Message)> RequestRegisterOtpAsync(RegisterDto dto)
        {
            var hoten = dto.Hoten.Trim();
            var taikhoan = dto.Taikhoan.Trim();
            var email = dto.Email.Trim();
            var emailLower = email.ToLowerInvariant();
            var phone = string.IsNullOrWhiteSpace(dto.DienthoaiKH) ? null : dto.DienthoaiKH.Trim();
            var address = string.IsNullOrWhiteSpace(dto.DiachiKH) ? null : dto.DiachiKH.Trim();

            if (string.IsNullOrEmpty(hoten) || string.IsNullOrEmpty(taikhoan) || string.IsNullOrEmpty(email))
                return (false, "Vui lòng nhập đầy đủ họ tên, tài khoản và email!");

            if (await _context.Users.AnyAsync(u => u.Taikhoan == taikhoan))
                return (false, "Tài khoản đã tồn tại!");

            if (await _context.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == emailLower))
                return (false, "Email này đã được sử dụng cho tài khoản khác!");

            var cacheKey = GetOtpCacheKey(emailLower);
            var now = DateTime.UtcNow;

            if (_cache.TryGetValue<PendingRegistrationOtp>(cacheKey, out var existing) &&
                existing != null &&
                now < existing.LastSentAtUtc.AddSeconds(OtpResendCooldownSeconds))
            {
                var remaining = Math.Max(1, (int)Math.Ceiling((existing.LastSentAtUtc.AddSeconds(OtpResendCooldownSeconds) - now).TotalSeconds));
                return (false, $"Vui lòng đợi {remaining} giây trước khi gửi lại mã OTP.");
            }

            var otp = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
            var pending = new PendingRegistrationOtp
            {
                Hoten = hoten,
                Taikhoan = taikhoan,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Matkhau),
                Email = email,
                DienthoaiKH = phone,
                DiachiKH = address,
                Ngaysinh = dto.Ngaysinh,
                OtpHash = ComputeOtpHash(emailLower, otp),
                LastSentAtUtc = now,
                ExpiresAtUtc = now.AddMinutes(OtpExpiryMinutes),
                FailedAttempts = 0
            };

            _cache.Set(cacheKey, pending, TimeSpan.FromMinutes(OtpExpiryMinutes));

            try
            {
                await _emailService.SendRegistrationOtpEmailAsync(email, hoten, otp);
            }
            catch (InvalidOperationException ex)
            {
                _cache.Remove(cacheKey);
                return (false, ex.Message);
            }
            catch
            {
                _cache.Remove(cacheKey);
                return (false, "Không thể gửi email xác thực OTP. Vui lòng kiểm tra cấu hình Gmail SMTP hoặc địa chỉ email.");
            }

            return (true, $"Mã OTP gồm 6 chữ số đã được gửi tới email {email}.");
        }

        // Bước 2: Xác thực OTP và tạo tài khoản
        public async Task<(bool Success, string Message)> VerifyRegisterOtpAsync(VerifyRegisterOtpDto dto)
        {
            var emailLower = dto.Email.Trim().ToLowerInvariant();
            var otp = dto.Otp.Trim();
            var cacheKey = GetOtpCacheKey(emailLower);

            if (!_cache.TryGetValue<PendingRegistrationOtp>(cacheKey, out var pending) ||
                pending == null ||
                DateTime.UtcNow > pending.ExpiresAtUtc)
            {
                _cache.Remove(cacheKey);
                return (false, "Mã OTP đã hết hạn hoặc chưa được yêu cầu. Vui lòng gửi lại mã mới.");
            }

            var expectedHash = pending.OtpHash;
            var actualHash = ComputeOtpHash(emailLower, otp);

            if (!CryptographicOperations.FixedTimeEquals(expectedHash, actualHash))
            {
                pending.FailedAttempts++;
                if (pending.FailedAttempts >= MaxOtpVerifyAttempts)
                {
                    _cache.Remove(cacheKey);
                    return (false, "Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.");
                }

                var remainingAttempts = MaxOtpVerifyAttempts - pending.FailedAttempts;
                return (false, $"Mã OTP không chính xác! Bạn còn {remainingAttempts} lần thử.");
            }

            if (await _context.Users.AnyAsync(u => u.Taikhoan == pending.Taikhoan))
            {
                _cache.Remove(cacheKey);
                return (false, "Tài khoản đã tồn tại!");
            }

            if (await _context.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == emailLower))
            {
                _cache.Remove(cacheKey);
                return (false, "Email này đã được sử dụng cho tài khoản khác!");
            }

            var user = new User
            {
                Hoten = pending.Hoten,
                Taikhoan = pending.Taikhoan,
                Matkhau = pending.PasswordHash,
                Email = pending.Email,
                DienthoaiKH = pending.DienthoaiKH,
                DiachiKH = pending.DiachiKH,
                Ngaysinh = pending.Ngaysinh,
                Role = "khach"
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();
            _cache.Remove(cacheKey);

            return (true, "Đăng ký tài khoản thành công!");
        }

        // Đăng nhập
        public async Task<AuthResponseDto?> LoginAsync(LoginDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Taikhoan == dto.Taikhoan);

            if (user == null)
            {
                return null;
            }

            bool passwordValid = BCrypt.Net.BCrypt.Verify(
                dto.Matkhau,
                user.Matkhau
            );

            if (!passwordValid)
            {
                return null;
            }

            string key = _configuration["Jwt:Key"]!;
            string issuer = _configuration["Jwt:Issuer"]!;
            string audience = _configuration["Jwt:Audience"]!;
            int expireMinutes = int.Parse(
                _configuration["Jwt:ExpireMinutes"]!
            );

            var securityKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(key)
            );

            var credentials = new SigningCredentials(
                securityKey,
                SecurityAlgorithms.HmacSha256
            );

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.UID.ToString()),
                new Claim(ClaimTypes.Name, user.Taikhoan),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(expireMinutes),
                signingCredentials: credentials
            );

            string tokenString = new JwtSecurityTokenHandler()
                .WriteToken(token);

            return new AuthResponseDto
            {
                UID = user.UID,
                Hoten = user.Hoten,
                Taikhoan = user.Taikhoan,
                Role = user.Role,
                Token = tokenString
            };
        }

        // Xác nhận tài khoản và số điện thoại khi quên mật khẩu
        public async Task<(bool Success, string Message)> VerifyForgotPasswordAsync(
            VerifyForgotPasswordDto dto)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u =>
                u.Taikhoan == dto.Taikhoan.Trim() &&
                u.DienthoaiKH == dto.DienthoaiKH.Trim()
            );

            if (user == null)
            {
                return (false, "Tài khoản hoặc số điện thoại không chính xác!");
            }

            return (true, "Xác nhận thông tin thành công!");
        }

        // Đặt lại mật khẩu
        public async Task<(bool Success, string Message)> ResetForgotPasswordAsync(
            ResetForgotPasswordDto dto)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u =>
                u.Taikhoan == dto.Taikhoan.Trim() &&
                u.DienthoaiKH == dto.DienthoaiKH.Trim()
            );

            if (user == null)
            {
                return (false, "Tài khoản hoặc số điện thoại không chính xác!");
            }

            // Mã hóa mật khẩu mới bằng BCrypt
            user.Matkhau = BCrypt.Net.BCrypt.HashPassword(dto.MatkhauMoi);

            await _context.SaveChangesAsync();

            return (true, "Đổi mật khẩu thành công!");
        }

        // Kiểm tra tài khoản có tồn tại hay không
        public async Task<bool> CheckAccountExistsAsync(string taikhoan)
        {
            if (string.IsNullOrWhiteSpace(taikhoan))
                return false;

            string account = taikhoan.Trim();

            return await _context.Users
                .AnyAsync(u => u.Taikhoan == account);
        }
    }
}
