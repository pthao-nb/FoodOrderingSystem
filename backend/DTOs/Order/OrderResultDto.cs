namespace backend.DTOs.Order
{
    public class OrderResultDto
    {
        public int OrderId { get; set; }

        public decimal Total { get; set; }

        public string Status { get; set; } = "Đang xử lý";
    }
}
