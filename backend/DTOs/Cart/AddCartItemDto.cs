using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Cart;

public class AddCartItemDto
{
    [Range(1, int.MaxValue)]
    public int FoodId { get; set; }

    [Range(1, 99)]
    public int Quantity { get; set; } = 1;
}