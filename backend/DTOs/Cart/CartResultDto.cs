namespace backend.DTOs.Cart;

public class CartResultDto
{
    public List<CartItemDto> Items { get; set; } = new();

    public decimal Total { get; set; }
}