using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Auth
{
    public class VerifyRegisterOtpDto
    {
        [Required(ErrorMessage = "Email không được để trống")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mã OTP không được để trống")]
        [RegularExpression(@"^\d{6}$", ErrorMessage = "Mã OTP phải gồm đúng 6 chữ số")]
        public string Otp { get; set; } = string.Empty;
    }
}
