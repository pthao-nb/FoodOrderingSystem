namespace backend.DTOs.Admin;

public class AdminCommentDto
{
    public int CommentId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string FoodName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
