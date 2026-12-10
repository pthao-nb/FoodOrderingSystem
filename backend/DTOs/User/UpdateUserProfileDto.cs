using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.User
{
    public class UpdateUserProfileDto
    {
        [Required(ErrorMessage = "Họ tên không được để trống")]
        [MaxLength(100)]
        public string Hoten { get; set; } = string.Empty;

        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        [MaxLength(100)]
        public string? Email { get; set; }

        [MaxLength(15)]
        [RegularExpression(@"^[0-9]{9,15}$", ErrorMessage = "Số điện thoại chỉ gồm 9 đến 15 chữ số")]
        public string? DienthoaiKH { get; set; }

        [MaxLength(255)]
        public string? DiachiKH { get; set; }

        public DateTime? Ngaysinh { get; set; }
    }
}