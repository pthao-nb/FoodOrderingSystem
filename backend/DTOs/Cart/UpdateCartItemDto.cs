using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Cart;

public class UpdateCartItemDto
{
    [Range(1, 99)]
    public int Quantity { get; set; }
}