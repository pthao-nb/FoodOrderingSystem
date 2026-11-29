using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace backend.Models;

[Table("Binhluan")]
public class Comment
{
    [Key]
    [Column("MaBL")]
    public int MaBL { get; set; }

    [Column("UID")]
    public int UID { get; set; }

    [Column("Mamon")]
    public int MaMon { get; set; }

    [Required]
    [MaxLength(1000)]
    [Column("Noidung")]
    public string Noidung { get; set; } = string.Empty;

    [Column("Ngaytao")]
    public DateTime Ngaytao { get; set; }

    public User? User { get; set; }
    public Food? Food { get; set; }
}
