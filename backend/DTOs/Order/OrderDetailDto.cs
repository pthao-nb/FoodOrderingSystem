namespace backend.DTOs.Order;

public class OrderDetailDto
{
    public int OrderId { get; set; }

    public DateTime OrderDate { get; set; }

    public DateTime? DeliveryDate { get; set; }

    public string Status { get; set; } = string.Empty;

    public string? ReceiverName { get; set; }

    public string? ReceiverPhone { get; set; }

    public string? DeliveryAddress { get; set; }

    public decimal Total { get; set; }

    public List<OrderItemDto> Items { get; set; } = new();
}

public class OrderItemDto
{
    public int FoodId { get; set; }

    public string FoodName { get; set; } = string.Empty;

    public string? Image { get; set; }

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal Subtotal { get; set; }
}