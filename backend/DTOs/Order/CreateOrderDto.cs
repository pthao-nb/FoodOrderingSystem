using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Order
{
    public class CreateOrderDto
    {
        [Required]
        [MaxLength(100)]
        public string ReceiverName { get; set; } = string.Empty;

        [Required]
        [MaxLength(15)]
        [RegularExpression(@"^[0-9]{9,15}$", ErrorMessage = "Số điện thoại người nhận chỉ gồm 9 đến 15 chữ số")]
        public string Phone { get; set; } = string.Empty;

        [Required]
        [MaxLength(255)]
        public string Address { get; set; } = string.Empty;

        public List<int>? FoodIds { get; set; }

        public BuyNowOrderItemDto? BuyNowItem { get; set; }
    }

    public class BuyNowOrderItemDto
    {
        [Range(1, int.MaxValue)]
        public int FoodId { get; set; }

        [Range(1, 99)]
        public int Quantity { get; set; }
    }
}
