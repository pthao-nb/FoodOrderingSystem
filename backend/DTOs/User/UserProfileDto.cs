namespace backend.DTOs.User
{
    public class UserProfileDto
    {
        public int UID { get; set; }

        public string Hoten { get; set; } = string.Empty;

        public string Taikhoan { get; set; } = string.Empty;

        public string? Email { get; set; }

        public string? DienthoaiKH { get; set; }

        public string? DiachiKH { get; set; }

        public DateTime? Ngaysinh { get; set; }
    }
}