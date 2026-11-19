using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace backend.Models
{
    [Table("Donhang")]
    public class Order
    {
        [Key]
        [Column("MaDH")]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int MaDH { get; set; }

        [Column("TinhtrangDH")]
        public string TinhtrangDH { get; set; } = "Đang xử lý";

        [Column("Ngaydat")]
        public DateTime Ngaydat { get; set; }

        [Column("Ngaygiao")]
        public DateTime? Ngaygiao { get; set; }

        [Column("UID")]
        public int UID { get; set; }

        // Thông tin người nhận hàng
        [Column("TenNguoiNhan")]
        public string? TenNguoiNhan { get; set; }

        [Column("SDTNguoiNhan")]
        public string? SDTNguoiNhan { get; set; }

        [Column("DiaChiGiaoHang")]
        public string? DiaChiGiaoHang { get; set; }

        // Người đặt hàng
        public User? User { get; set; }

        // Danh sách chi tiết đơn hàng
        public ICollection<OrderDetail> OrderDetails { get; set; }
            = new List<OrderDetail>();
    }
}
