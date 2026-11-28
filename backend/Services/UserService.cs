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

            user.Hoten = dto.Hoten.Trim();
            user.Email = dto.Email?.Trim();
            user.DienthoaiKH = dto.DienthoaiKH?.Trim();
            user.DiachiKH = dto.DiachiKH?.Trim();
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