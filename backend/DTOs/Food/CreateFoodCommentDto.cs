using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Food;

public class CreateFoodCommentDto
{
    [Required(ErrorMessage = "Vui lòng nhập nội dung bình luận.")]
    [StringLength(1000, ErrorMessage = "Bình luận không được vượt quá 1000 ký tự.")]
    public string Content { get; set; } = string.Empty;
}
