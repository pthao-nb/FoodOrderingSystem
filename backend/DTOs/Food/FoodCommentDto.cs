namespace backend.DTOs.Food;

public class FoodCommentDto
{
    public int CommentId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
