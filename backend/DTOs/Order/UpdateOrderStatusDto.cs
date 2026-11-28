using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Order;

public class UpdateOrderStatusDto
{
    [Required]
    public string Status { get; set; } = string.Empty;
}