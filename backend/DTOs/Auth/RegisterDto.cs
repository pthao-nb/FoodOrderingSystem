
using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Auth
{
    public class RegisterDto
    {
        [Required(ErrorMessage = "Họ tên không được để trống")]
        [MaxLength(100, ErrorMessage = "Họ tên tối đa 100 ký tự")]
        public string Hoten { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tài khoản không được để trống")]
        [MaxLength(50, ErrorMessage = "Tài khoản tối đa 50 ký tự")]
        [RegularExpression(
            @"^[a-zA-Z0-9_.-]{3,50}$",
            ErrorMessage = "Tài khoản phải dài 3-50 ký tự, viết liền không dấu, không khoảng trắng"
        )]
        public string Taikhoan { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu không được để trống")]
        [MinLength(6, ErrorMessage = "Mật khẩu phải có ít nhất 6 ký tự")]
        [MaxLength(72, ErrorMessage = "Mật khẩu tối đa 72 ký tự")]
        [RegularExpression(
            @"^(?=.*[A-Z])(?=.*[^a-zA-Z0-9\s]).{6,}$",
            ErrorMessage = "Mật khẩu phải có ít nhất 1 chữ in hoa và 1 ký tự đặc biệt"
        )]
        public string Matkhau { get; set; } = string.Empty;

        [Required(ErrorMessage = "Email không được để trống")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        [MaxLength(100, ErrorMessage = "Email tối đa 100 ký tự")]
        public string Email { get; set; } = string.Empty;

        [MaxLength(15, ErrorMessage = "Số điện thoại tối đa 15 ký tự")]
        [RegularExpression(
            @"^[0-9]{9,15}$",
            ErrorMessage = "Số điện thoại chỉ gồm 9 đến 15 chữ số"
        )]
        public string? DienthoaiKH { get; set; }

        [MaxLength(255, ErrorMessage = "Địa chỉ tối đa 255 ký tự")]
        public string? DiachiKH { get; set; }

        public DateTime? Ngaysinh { get; set; }
    }
}
