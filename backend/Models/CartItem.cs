using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace backend.Models
{
    [Table("Giohang")]
    public class CartItem
    {
        [Key]
        [Column("MaGH")]
        public int MaGH { get; set; }

        [Column("UID")]
        public int UID { get; set; }

        [Column("Mamon")]
        public int MaMon { get; set; }

        [Column("Soluong")]
        public int SoLuong { get; set; }

        [Column("Ngaythem")]
        public DateTime NgayThem { get; set; }

        public User? User { get; set; }

        public Food? Food { get; set; }
    }
}