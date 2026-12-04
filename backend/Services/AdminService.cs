using backend.DTOs.Admin;
using backend.DTOs.Food;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class AdminService(
    FoodOrderingDbContext context,
    IWebHostEnvironment environment) : IAdminService
{
    private static readonly HashSet<string> AllowedRoles =
        ["khach", "nhanvien", "admin"];

    private const long MaxImageSize = 5 * 1024 * 1024;
    private const string ImageError =
        "Ảnh phải là JPG, PNG hoặc WebP và không vượt quá 5 MB.";

    public async Task<AdminDashboardDto> GetDashboardAsync()
    {
        var statuses = await context.Orders
            .AsNoTracking()
            .GroupBy(order => order.TinhtrangDH)
            .Select(group => new OrderStatusCountDto
            {
                Status = group.Key,
                Count = group.Count()
            })
            .OrderBy(item => item.Status)
            .ToListAsync();

        return new AdminDashboardDto
        {
            FoodCount = await context.Foods.CountAsync(),
            OrderCount = await context.Orders.CountAsync(),
            CustomerCount = await context.Users.CountAsync(user => user.Role == "khach"),
            CommentCount = await context.Comments.CountAsync(),
            OrdersByStatus = statuses
        };
    }

    public async Task<List<FoodDto>> GetFoodsAsync()
    {
        return await context.Foods
            .AsNoTracking()
            .OrderByDescending(food => food.MaMon)
            .Select(food => new FoodDto
            {
                FoodId = food.MaMon,
                FoodName = food.TenMon,
                Price = food.GiaBan,
                OriginalPrice = food.GiaGoc,
                Description = food.NoiDung,
                ImageUrl = food.Anh,
                CategoryId = food.MaLoai,
                CategoryName = food.Category != null
                    ? food.Category.CategoryName
                    : null
            })
            .ToListAsync();
    }

    public async Task<(FoodDto? Food, string? Error)> CreateFoodAsync(
        AdminFoodWriteDto request, string publicBaseUrl)
    {
        var priceError = ValidateFoodPrice(request.Price, request.OriginalPrice);
        if (priceError != null)
            return (null, priceError);

        if (!await context.Categories.AnyAsync(
            category => category.CategoryId == request.CategoryId))
            return (null, "Không tìm thấy loại món ăn.");

        var image = await SaveImageAsync(request.ImageFile, publicBaseUrl);
        if (image.Error != null)
            return (null, image.Error);

        var food = new Food
        {
            TenMon = request.FoodName.Trim(),
            GiaBan = request.Price,
            GiaGoc = request.OriginalPrice,
            NoiDung = Normalize(request.Description),
            Anh = image.Url ?? Normalize(request.ImageUrl),
            MaLoai = request.CategoryId
        };

        context.Foods.Add(food);
        try
        {
            await context.SaveChangesAsync();
        }
        catch
        {
            DeleteSavedImage(image.Path);
            throw;
        }

        return (await GetFoodAsync(food.MaMon), null);
    }

    public async Task<(FoodDto? Food, string? Error)> UpdateFoodAsync(
        int id, AdminFoodWriteDto request, string publicBaseUrl)
    {
        var priceError = ValidateFoodPrice(request.Price, request.OriginalPrice);
        if (priceError != null)
            return (null, priceError);

        var food = await context.Foods.FirstOrDefaultAsync(item => item.MaMon == id);
        if (food == null)
            return (null, "Không tìm thấy món ăn.");

        if (!await context.Categories.AnyAsync(
            category => category.CategoryId == request.CategoryId))
            return (null, "Không tìm thấy loại món ăn.");

        var image = await SaveImageAsync(request.ImageFile, publicBaseUrl);
        if (image.Error != null)
            return (null, image.Error);

        food.TenMon = request.FoodName.Trim();
        food.GiaBan = request.Price;
        food.GiaGoc = request.OriginalPrice;
        food.NoiDung = Normalize(request.Description);
        food.Anh = image.Url ?? Normalize(request.ImageUrl);
        food.MaLoai = request.CategoryId;

        try
        {
            await context.SaveChangesAsync();
        }
        catch
        {
            DeleteSavedImage(image.Path);
            throw;
        }

        return (await GetFoodAsync(food.MaMon), null);
    }

    public async Task<FoodDeleteResult> DeleteFoodAsync(int id)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable);

        var food = await context.Foods.FirstOrDefaultAsync(item => item.MaMon == id);
        if (food == null)
            return FoodDeleteResult.NotFound;

        if (await context.OrderDetails.AnyAsync(detail => detail.MaMon == id))
            return FoodDeleteResult.HasOrderHistory;

        var comments = await context.Comments
            .Where(comment => comment.MaMon == id)
            .ToListAsync();
        var cartItems = await context.CartItems
            .Where(item => item.MaMon == id)
            .ToListAsync();

        context.Comments.RemoveRange(comments);
        context.CartItems.RemoveRange(cartItems);
        context.Foods.Remove(food);
        await context.SaveChangesAsync();
        await transaction.CommitAsync();

        return FoodDeleteResult.Deleted;
    }

    public async Task<List<AdminOrderDto>> GetOrdersAsync()
    {
        return await context.Orders
            .AsNoTracking()
            .OrderByDescending(order => order.Ngaydat)
            .Select(order => new AdminOrderDto
            {
                OrderId = order.MaDH,
                CustomerName = order.User != null ? order.User.Hoten : string.Empty,
                ReceiverName = order.TenNguoiNhan,
                OrderDate = order.Ngaydat,
                DeliveryDate = order.Ngaygiao,
                Status = order.TinhtrangDH,
                Total = order.OrderDetails.Sum(detail =>
                    (decimal?)(detail.DonGia * detail.SoLuong)) ?? 0,
                ItemCount = order.OrderDetails.Sum(detail =>
                    (int?)detail.SoLuong) ?? 0
            })
            .ToListAsync();
    }

    public async Task<AdminOrderDetailDto?> GetOrderDetailAsync(int id)
    {
        return await context.Orders
            .AsNoTracking()
            .Where(order => order.MaDH == id)
            .Select(order => new AdminOrderDetailDto
            {
                OrderId = order.MaDH,
                CustomerName = order.User != null ? order.User.Hoten : string.Empty,
                CustomerEmail = order.User != null ? order.User.Email : null,
                CustomerPhone = order.User != null ? order.User.DienthoaiKH : null,
                ReceiverName = order.TenNguoiNhan,
                ReceiverPhone = order.SDTNguoiNhan,
                DeliveryAddress = order.DiaChiGiaoHang,
                OrderDate = order.Ngaydat,
                DeliveryDate = order.Ngaygiao,
                Status = order.TinhtrangDH,
                Total = order.OrderDetails.Sum(detail =>
                    (decimal?)(detail.DonGia * detail.SoLuong)) ?? 0,
                ItemCount = order.OrderDetails.Sum(detail =>
                    (int?)detail.SoLuong) ?? 0,
                Items = order.OrderDetails.Select(detail => new AdminOrderItemDto
                {
                    FoodId = detail.MaMon,
                    FoodName = detail.Food != null ? detail.Food.TenMon : string.Empty,
                    ImageUrl = detail.Food != null ? detail.Food.Anh : null,
                    Quantity = detail.SoLuong,
                    UnitPrice = detail.DonGia,
                    Subtotal = detail.DonGia * detail.SoLuong
                }).ToList()
            })
            .FirstOrDefaultAsync();
    }

    public async Task<List<AdminUserDto>> GetUsersAsync()
    {
        return await context.Users
            .AsNoTracking()
            .OrderByDescending(user => user.UID)
            .Select(user => new AdminUserDto
            {
                UserId = user.UID,
                FullName = user.Hoten,
                Account = user.Taikhoan,
                Email = user.Email,
                Phone = user.DienthoaiKH,
                Role = user.Role,
                OrderCount = context.Orders.Count(order => order.UID == user.UID)
            })
            .ToListAsync();
    }

    public async Task<AdminUserUpdateResult> UpdateUserAsync(
        int id, AdminUserUpdateDto request)
    {
        var user = await context.Users.FirstOrDefaultAsync(item => item.UID == id);
        if (user == null)
            return AdminUserUpdateResult.NotFound;

        if (!AllowedRoles.Contains(request.Role))
            return AdminUserUpdateResult.InvalidRole;

        var email = Normalize(request.Email);
        if (email != null && await context.Users.AnyAsync(item =>
            item.UID != id && item.Email == email))
            return AdminUserUpdateResult.DuplicateEmail;

        var newPassword = request.NewPassword;
        if (!string.IsNullOrEmpty(newPassword) &&
            (newPassword.Length < 6 || newPassword.Length > 72))
            return AdminUserUpdateResult.InvalidPassword;

        user.Hoten = request.FullName.Trim();
        user.Email = email;
        user.DienthoaiKH = Normalize(request.Phone);
        user.Role = request.Role;

        if (!string.IsNullOrEmpty(newPassword))
            user.Matkhau = BCrypt.Net.BCrypt.HashPassword(newPassword);

        await context.SaveChangesAsync();
        return AdminUserUpdateResult.Updated;
    }

    public async Task<AdminUserDeleteResult> DeleteUserAsync(
        int id, int currentUserId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable);

        var user = await context.Users.FirstOrDefaultAsync(item => item.UID == id);
        if (user == null)
            return AdminUserDeleteResult.NotFound;

        if (id == currentUserId)
            return AdminUserDeleteResult.CurrentUser;

        if (await context.Orders.AnyAsync(order => order.UID == id))
            return AdminUserDeleteResult.HasOrderHistory;

        var comments = await context.Comments
            .Where(comment => comment.UID == id)
            .ToListAsync();

        context.Comments.RemoveRange(comments);
        context.Users.Remove(user);
        await context.SaveChangesAsync();
        await transaction.CommitAsync();

        return AdminUserDeleteResult.Deleted;
    }

    public async Task<List<AdminCommentDto>> GetCommentsAsync()
    {
        return await context.Comments
            .AsNoTracking()
            .OrderByDescending(comment => comment.Ngaytao)
            .Select(comment => new AdminCommentDto
            {
                CommentId = comment.MaBL,
                CustomerName = comment.User != null ? comment.User.Hoten : string.Empty,
                FoodName = comment.Food != null ? comment.Food.TenMon : string.Empty,
                Content = comment.Noidung,
                CreatedAt = comment.Ngaytao
            })
            .ToListAsync();
    }

    public async Task<bool> DeleteCommentAsync(int id)
    {
        var comment = await context.Comments
            .FirstOrDefaultAsync(item => item.MaBL == id);
        if (comment == null)
            return false;

        context.Comments.Remove(comment);
        await context.SaveChangesAsync();
        return true;
    }

    private Task<FoodDto?> GetFoodAsync(int id)
    {
        return context.Foods
            .AsNoTracking()
            .Where(food => food.MaMon == id)
            .Select(food => new FoodDto
            {
                FoodId = food.MaMon,
                FoodName = food.TenMon,
                Price = food.GiaBan,
                OriginalPrice = food.GiaGoc,
                Description = food.NoiDung,
                ImageUrl = food.Anh,
                CategoryId = food.MaLoai,
                CategoryName = food.Category != null
                    ? food.Category.CategoryName
                    : null
            })
            .FirstOrDefaultAsync();
    }

    private async Task<(string? Url, string? Path, string? Error)> SaveImageAsync(
        IFormFile? file, string publicBaseUrl)
    {
        if (file == null || file.Length == 0)
            return (null, null, null);

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length > MaxImageSize ||
            !new[] { ".jpg", ".jpeg", ".png", ".webp" }.Contains(extension) ||
            !await HasValidImageSignatureAsync(file, extension))
            return (null, null, ImageError);

        var webRoot = environment.WebRootPath ??
            Path.Combine(environment.ContentRootPath, "wwwroot");
        var directory = Path.Combine(webRoot, "uploads", "foods");
        Directory.CreateDirectory(directory);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var physicalPath = Path.Combine(directory, fileName);
        await using (var stream = new FileStream(
            physicalPath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
        {
            await file.CopyToAsync(stream);
        }

        var imageUrl = $"{publicBaseUrl.TrimEnd('/')}/uploads/foods/{fileName}";
        return (imageUrl, physicalPath, null);
    }

    private static async Task<bool> HasValidImageSignatureAsync(
        IFormFile file, string extension)
    {
        var header = new byte[12];
        await using var stream = file.OpenReadStream();
        var read = await stream.ReadAsync(header);

        return extension switch
        {
            ".jpg" or ".jpeg" =>
                read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
            ".png" =>
                read >= 8 && header[0] == 0x89 && header[1] == 0x50 &&
                header[2] == 0x4E && header[3] == 0x47 && header[4] == 0x0D &&
                header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A,
            ".webp" =>
                read >= 12 && header[0] == 'R' && header[1] == 'I' &&
                header[2] == 'F' && header[3] == 'F' && header[8] == 'W' &&
                header[9] == 'E' && header[10] == 'B' && header[11] == 'P',
            _ => false
        };
    }

    private static string? ValidateFoodPrice(decimal price, decimal? originalPrice)
    {
        if (originalPrice is > 0 && price > originalPrice.Value)
            return "Giá gốc phải lớn hơn hoặc bằng giá bán (hoặc để trống nếu không giảm giá).";

        return null;
    }

    private static string? Normalize(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private static void DeleteSavedImage(string? path)
    {
        if (path != null && File.Exists(path))
            File.Delete(path);
    }
}
