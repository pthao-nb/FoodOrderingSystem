using backend.DTOs.Order;

namespace backend.Services;

public interface IOrderService
{
    Task<OrderResultDto?> CreateOrderAsync(int userId, CreateOrderDto request);

    Task<CheckoutInfoDto?> GetCheckoutInfoAsync(int userId);
}
