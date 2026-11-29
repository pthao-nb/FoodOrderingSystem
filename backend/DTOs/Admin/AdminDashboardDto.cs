namespace backend.DTOs.Admin;

public class AdminDashboardDto
{
    public int FoodCount { get; set; }
    public int OrderCount { get; set; }
    public int CustomerCount { get; set; }
    public int CommentCount { get; set; }
    public List<OrderStatusCountDto> OrdersByStatus { get; set; } = [];
}

public class OrderStatusCountDto
{
    public string Status { get; set; } = string.Empty;
    public int Count { get; set; }
}
