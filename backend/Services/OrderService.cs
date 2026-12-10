
using backend.DTOs.Order;
using backend.Models;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace backend.Services;

public class OrderService(FoodOrderingDbContext context) : IOrderService
{
    public async Task<OrderResultDto?> CreateOrderAsync(
        int userId,
        CreateOrderDto request)
    {
        // Kiểm tra thông tin người nhận
        if (string.IsNullOrWhiteSpace(request.ReceiverName) ||
            string.IsNullOrWhiteSpace(request.Phone) ||
            string.IsNullOrWhiteSpace(request.Address))
        {
            return null;
        }

        var receiverName = request.ReceiverName.Trim();
        var phone = request.Phone.Trim();
        var address = request.Address.Trim();

        if (receiverName.Length > 100 ||
            phone.Length > 15 ||
            address.Length > 255 ||
            !System.Text.RegularExpressions.Regex.IsMatch(phone, @"^[0-9]{9,15}$"))
        {
            return null;
        }

        await using var transaction =
            await context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        // Kiểm tra tài khoản người đặt
        var user = await context.Users
            .FirstOrDefaultAsync(u => u.UID == userId);

        if (user == null)
            return null;

        // Trường hợp "Thanh toán ngay" trực tiếp 1 món từ Trang chủ (không gộp với giỏ hàng)
        if (request.BuyNowItem != null)
        {
            if (request.BuyNowItem.FoodId <= 0 ||
                request.BuyNowItem.Quantity < 1 ||
                request.BuyNowItem.Quantity > 99)
            {
                return null;
            }

            var food = await context.Foods
                .AsNoTracking()
                .FirstOrDefaultAsync(f => f.MaMon == request.BuyNowItem.FoodId);

            if (food == null)
                return null;

            var buyNowTotal = food.GiaBan * request.BuyNowItem.Quantity;
            var buyNowOrder = new Order
            {
                UID = userId,
                TenNguoiNhan = receiverName,
                SDTNguoiNhan = phone,
                DiaChiGiaoHang = address
            };

            context.Orders.Add(buyNowOrder);
            await context.SaveChangesAsync();

            context.OrderDetails.Add(new OrderDetail
            {
                MaDH = buyNowOrder.MaDH,
                MaMon = food.MaMon,
                SoLuong = request.BuyNowItem.Quantity,
                DonGia = food.GiaBan
            });

            await context.SaveChangesAsync();
            await transaction.CommitAsync();

            return new OrderResultDto
            {
                OrderId = buyNowOrder.MaDH,
                Total = buyNowTotal,
                Status = buyNowOrder.TinhtrangDH
            };
        }

        // Lấy giỏ hàng và thông tin món ăn (lọc theo danh sách món đã chọn nếu có)
        var cartQuery = context.CartItems
            .Where(c => c.UID == userId);

        List<int>? selectedFoodIds = null;
        if (request.FoodIds != null)
        {
            selectedFoodIds = request.FoodIds
                .Where(id => id > 0)
                .Distinct()
                .ToList();

            if (selectedFoodIds.Count == 0)
                return null;

            cartQuery = cartQuery.Where(c => selectedFoodIds.Contains(c.MaMon));
        }

        var cartItems = await cartQuery
            .Include(c => c.Food)
            .ToListAsync();

        if (cartItems.Count == 0 || cartItems.Any(c => c.Food == null))
            return null;

        if (selectedFoodIds != null && cartItems.Count != selectedFoodIds.Count)
            return null;

        // Tính tổng tiền
        decimal total = 0;

        foreach (var item in cartItems)
        {
            if (item.SoLuong < 1 || item.SoLuong > 99)
                return null;

            total += item.Food!.GiaBan * item.SoLuong;
        }

        // Tạo đơn hàng và lưu riêng thông tin người nhận
        var order = new Order
        {
            UID = userId,
            TenNguoiNhan = receiverName,
            SDTNguoiNhan = phone,
            DiaChiGiaoHang = address
        };

        context.Orders.Add(order);

        // Lưu để SQL Server sinh MaDH
        await context.SaveChangesAsync();

        // Tạo chi tiết đơn hàng
        foreach (var item in cartItems)
        {
            context.OrderDetails.Add(new OrderDetail
            {
                MaDH = order.MaDH,
                MaMon = item.MaMon,
                SoLuong = item.SoLuong,
                DonGia = item.Food!.GiaBan
            });
        }

        // Xóa giỏ hàng của người đặt
        context.CartItems.RemoveRange(cartItems);

        await context.SaveChangesAsync();

        await transaction.CommitAsync();

        return new OrderResultDto
        {
            OrderId = order.MaDH,
            Total = total,
            Status = order.TinhtrangDH
        };
    }

    public async Task<CheckoutInfoDto?> GetCheckoutInfoAsync(int userId)
    {
        // Lấy thông tin tài khoản làm thông tin người nhận mặc định
        return await context.Users
            .Where(u => u.UID == userId)
            .Select(u => new CheckoutInfoDto
            {
                Hoten = u.Hoten,
                Phone = u.DienthoaiKH,
                Address = u.DiachiKH
            })
            .FirstOrDefaultAsync();
    }

    
    public async Task<List<OrderListDto>> GetOrdersByUserAsync(int userId)
    {
        return await context.Orders
            .Where(o => o.UID == userId)
            .Select(o => new OrderListDto
            {
                OrderId = o.MaDH,
                OrderDate = o.Ngaydat,
                DeliveryDate = o.Ngaygiao,
                Status = o.TinhtrangDH,
                ReceiverName = o.TenNguoiNhan,

                // Tổng tiền đơn hàng
                Total = o.OrderDetails.Sum(d => d.DonGia * d.SoLuong),

                // Tên món đầu tiên
                FirstFoodName = o.OrderDetails
                    .OrderBy(d => d.MaCTDH)
                    .Select(d => d.Food != null ? d.Food.TenMon : null)
                    .FirstOrDefault(),

                // Hình ảnh món đầu tiên
                FirstFoodImage = o.OrderDetails
                    .OrderBy(d => d.MaCTDH)
                    .Select(d => d.Food != null ? d.Food.Anh : null)
                    .FirstOrDefault(),

                // Tổng số lượng món trong đơn hàng
                ItemCount = o.OrderDetails.Sum(d => (int?)d.SoLuong) ?? 0
            })
            .OrderByDescending(o => o.OrderDate)
            .ToListAsync();
    }

    public async Task<OrderDetailDto?> GetOrderDetailAsync(
        int userId,
        int orderId)
    {
        return await context.Orders
            .Where(o => o.MaDH == orderId && o.UID == userId)
            .Select(o => new OrderDetailDto
            {
                OrderId = o.MaDH,
                OrderDate = o.Ngaydat,
                DeliveryDate = o.Ngaygiao,
                Status = o.TinhtrangDH,
                ReceiverName = o.TenNguoiNhan,
                ReceiverPhone = o.SDTNguoiNhan,
                DeliveryAddress = o.DiaChiGiaoHang,

                Total = o.OrderDetails.Sum(d => d.DonGia * d.SoLuong),

                Items = o.OrderDetails.Select(d => new OrderItemDto
                {
                    FoodId = d.MaMon,
                    FoodName = d.Food != null ? d.Food.TenMon : string.Empty,
                    Image = d.Food != null ? d.Food.Anh : null,
                    Quantity = d.SoLuong,
                    UnitPrice = d.DonGia,
                    Subtotal = d.DonGia * d.SoLuong
                }).ToList()
            })
            .FirstOrDefaultAsync();
    }

    public async Task<bool> UpdateOrderStatusAsync(int orderId, string status)
    {
        var allowedStatuses = new[]
        {
            "Đang xử lý",
            "Đang giao",
            "Đã giao",
            "Đã hủy"
        };

        if (!allowedStatuses.Contains(status))
            return false;

        var order = await context.Orders
            .FirstOrDefaultAsync(o => o.MaDH == orderId);

        if (order == null)
            return false;

        order.TinhtrangDH = status;

        if (status == "Đã giao")
            order.Ngaygiao = DateTime.Now;

        await context.SaveChangesAsync();

        return true;
    }

    public async Task<CancelOrderResult> CancelOrderAsync(int userId, int orderId)
    {
        await using var transaction =
            await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var order = await context.Orders
            .FirstOrDefaultAsync(o => o.MaDH == orderId && o.UID == userId);

        if (order == null)
            return CancelOrderResult.NotFound;

        if (order.TinhtrangDH != "Đang xử lý")
            return CancelOrderResult.NotCancellable;

        order.TinhtrangDH = "Đã hủy";
        await context.SaveChangesAsync();
        await transaction.CommitAsync();

        return CancelOrderResult.Cancelled;
    }
}
