using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace backend.Models
{
    [Table("Chitietdonhang")]
    public class OrderDetail
    {
        [Key]
        [Column("MaCTDH")]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int MaCTDH { get; set; }

        [Column("MaDH")]
        public int MaDH { get; set; }

        [Column("Mamon")]
        public int MaMon { get; set; }

        [Column("Soluong")]
        public int SoLuong { get; set; }

        [Column("Dongia", TypeName = "decimal(10,2)")]
        public decimal DonGia { get; set; }

        // Đơn hàng chứa chi tiết này
        public Order? Order { get; set; }

        // Món ăn được đặt
        public Food? Food { get; set; }
    }
}
