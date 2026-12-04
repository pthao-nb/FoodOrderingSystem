using backend.DTOs.Order;

namespace backend.Services;

public enum CancelOrderResult
{
    Cancelled,
    NotFound,
    NotCancellable
}

public interface IOrderService
{
    Task<OrderResultDto?> CreateOrderAsync(int userId, CreateOrderDto request);
    Task<CheckoutInfoDto?> GetCheckoutInfoAsync(int userId);

    Task<List<OrderListDto>> GetOrdersByUserAsync(int userId);

    Task<OrderDetailDto?> GetOrderDetailAsync(int userId, int orderId);

    Task<bool> UpdateOrderStatusAsync(int orderId, string status);

    Task<CancelOrderResult> CancelOrderAsync(int userId, int orderId);
}