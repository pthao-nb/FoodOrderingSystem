using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace backend.DTOs.Admin;

public class AdminFoodWriteDto
{
    [Required]
    [StringLength(100)]
    public string FoodName { get; set; } = string.Empty;

    [Range(typeof(decimal), "0.01", "99999999")]
    public decimal Price { get; set; }

    [Range(typeof(decimal), "0", "99999999")]
    public decimal? OriginalPrice { get; set; }

    [StringLength(500)]
    public string? Description { get; set; }

    [StringLength(255)]
    public string? ImageUrl { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    public IFormFile? ImageFile { get; set; }
}
