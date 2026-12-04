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
        public string Phone { get; set; } = string.Empty;

        [Required]
        [MaxLength(255)]
        public string Address { get; set; } = string.Empty;

        public List<int>? FoodIds { get; set; }
    }
}
