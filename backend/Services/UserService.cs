using backend.DTOs.User;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class UserService : IUserService
    {
        private readonly FoodOrderingDbContext _context;

        public UserService(FoodOrderingDbContext context)
        {
            _context = context;
        }

        // Lấy thông tin hồ sơ người dùng
        public async Task<UserProfileDto?> GetProfileAsync(int uid)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UID == uid);

            if (user == null)
            {
                return null;
            }

            return new UserProfileDto
            {
                UID = user.UID,
                Hoten = user.Hoten,
                Taikhoan = user.Taikhoan,
                Email = user.Email,
                DienthoaiKH = user.DienthoaiKH,
                DiachiKH = user.DiachiKH,
                Ngaysinh = user.Ngaysinh
            };
        }

        // Cập nhật thông tin hồ sơ người dùng
        public async Task<(bool Success, string Message)> UpdateProfileAsync(
            int uid,
            UpdateUserProfileDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UID == uid);

            if (user == null)
            {
                return (false, "Không tìm thấy người dùng!");
            }

            var email = string.IsNullOrWhiteSpace(dto.Email) ? null : dto.Email.Trim();
            if (email != null)
            {
                var emailLower = email.ToLowerInvariant();
                bool emailExists = await _context.Users.AnyAsync(u =>
                    u.UID != uid &&
                    u.Email != null &&
                    u.Email.ToLower() == emailLower);

                if (emailExists)
                {
                    return (false, "Email này đã được tài khoản khác sử dụng!");
                }
            }

            if (dto.Ngaysinh.HasValue && dto.Ngaysinh.Value.Date > DateTime.Today)
            {
                return (false, "Ngày sinh không được lớn hơn ngày hiện tại!");
            }

            user.Hoten = dto.Hoten.Trim();
            user.Email = email;
            user.DienthoaiKH = string.IsNullOrWhiteSpace(dto.DienthoaiKH) ? null : dto.DienthoaiKH.Trim();
            user.DiachiKH = string.IsNullOrWhiteSpace(dto.DiachiKH) ? null : dto.DiachiKH.Trim();
            user.Ngaysinh = dto.Ngaysinh;

            await _context.SaveChangesAsync();

            return (true, "Cập nhật hồ sơ thành công!");
        }

        // Đổi mật khẩu người dùng
        public async Task<(bool Success, string Message)> ChangePasswordAsync(
            int uid,
            ChangePasswordDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UID == uid);

            if (user == null)
            {
                return (false, "Không tìm thấy người dùng!");
            }

            // Kiểm tra mật khẩu hiện tại
            bool isPasswordValid = BCrypt.Net.BCrypt.Verify(
                dto.MatKhauHienTai,
                user.Matkhau
            );

            if (!isPasswordValid)
            {
                return (false, "Mật khẩu hiện tại không chính xác!");
            }

            // Không cho dùng lại mật khẩu cũ
            bool isSamePassword = BCrypt.Net.BCrypt.Verify(
                dto.MatKhauMoi,
                user.Matkhau
            );

            if (isSamePassword)
            {
                return (false, "Mật khẩu mới phải khác mật khẩu hiện tại!");
            }

            // Mã hóa mật khẩu mới
            user.Matkhau = BCrypt.Net.BCrypt.HashPassword(dto.MatKhauMoi);

            await _context.SaveChangesAsync();

            return (true, "Đổi mật khẩu thành công!");
        }
    }
}