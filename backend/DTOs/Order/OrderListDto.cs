
namespace backend.DTOs.Order;

public class OrderListDto
{
    public int OrderId { get; set; }

    public DateTime OrderDate { get; set; }

    public DateTime? DeliveryDate { get; set; }

    public string Status { get; set; } = string.Empty;

    public string? ReceiverName { get; set; }

    public decimal Total { get; set; }

    public string? FirstFoodName { get; set; }

    public string? FirstFoodImage { get; set; }

    public int ItemCount { get; set; }
}
