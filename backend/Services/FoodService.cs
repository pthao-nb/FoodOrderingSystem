
using backend.DTOs.Food;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class FoodService : IFoodService
    {
        private readonly FoodOrderingDbContext _context;

        public FoodService(FoodOrderingDbContext context)
        {
            _context = context;
        }

        public async Task<List<FoodDto>> GetSuggestionsAsync(string keyword, int? categoryId = null)
        {
            keyword = keyword.Trim();
            if (keyword.Length == 0) return [];
            var query = _context.Foods.AsNoTracking()
                .Where(f => EF.Functions.Collate(f.TenMon, "Latin1_General_100_CI_AI").Contains(keyword));

            if (categoryId.HasValue && categoryId.Value > 0)
                query = query.Where(f => f.MaLoai == categoryId.Value);

            return await query
                .OrderBy(f => f.TenMon).ThenBy(f => f.MaMon)
                .Select(f => new FoodDto { FoodId = f.MaMon, FoodName = f.TenMon, Price = f.GiaBan })
                .ToListAsync();
        }

        public async Task<MenuResult> GetMenuAsync(MenuQuery query)
        {
            var foods = _context.Foods.AsNoTracking().AsQueryable();
            var keyword = query.Keyword?.Trim();
            if (!string.IsNullOrEmpty(keyword))
            {
                // Accent-insensitive Vietnamese search; Contains treats wildcard characters literally.
                foods = foods.Where(f =>
                    EF.Functions.Collate(f.TenMon, "Latin1_General_100_CI_AI").Contains(keyword) ||
                    (query.SearchInDescription && f.NoiDung != null && EF.Functions.Collate(f.NoiDung, "Latin1_General_100_CI_AI").Contains(keyword)));
            }
            if (query.CategoryId.HasValue)
                foods = foods.Where(f => f.MaLoai == query.CategoryId);
            foods = query.PriceRange switch
            {
                "under-30000" => foods.Where(f => f.GiaBan < 30000),
                "30000-50000" => foods.Where(f => f.GiaBan >= 30000 && f.GiaBan < 50000),
                "50000-100000" => foods.Where(f => f.GiaBan >= 50000 && f.GiaBan <= 100000),
                "over-100000" => foods.Where(f => f.GiaBan > 100000),
                _ => foods
            };
            var total = await foods.CountAsync();
            var sorted = query.Sort switch
            {
                "name-asc" => foods.OrderBy(f => f.TenMon).ThenBy(f => f.MaMon),
                "name-desc" => foods.OrderByDescending(f => f.TenMon).ThenBy(f => f.MaMon),
                "price-asc" => foods.OrderBy(f => f.GiaBan).ThenBy(f => f.MaMon),
                "price-desc" => foods.OrderByDescending(f => f.GiaBan).ThenBy(f => f.MaMon),
                _ => foods.OrderBy(f => f.MaMon)
            };
            const int pageSize = 8;
            var page = Math.Min(query.Page, Math.Max(1, (int)Math.Ceiling(total / (double)pageSize)));
            var items = await sorted.Skip((page - 1) * pageSize).Take(pageSize)
                .Select(f => new FoodDto
                {
                    FoodId = f.MaMon, FoodName = f.TenMon, Price = f.GiaBan,
                    OriginalPrice = f.GiaGoc, Description = f.NoiDung, ImageUrl = f.Anh,
                    CategoryId = f.MaLoai,
                    CategoryName = f.Category != null ? f.Category.CategoryName : null
                }).ToListAsync();
            return new MenuResult(items, total, page, pageSize);
        }

        public async Task<List<FoodDto>> GetAllFoodsAsync()
        {
            return await _context.Foods
                .AsNoTracking()
                .Include(f => f.Category)
                .Select(f => new FoodDto
                {
                    FoodId = f.MaMon,
                    FoodName = f.TenMon,
                    Price = f.GiaBan,
                    OriginalPrice = f.GiaGoc,
                    Description = f.NoiDung,
                    ImageUrl = f.Anh,
                    CategoryId = f.MaLoai,
                    CategoryName = f.Category != null
                        ? f.Category.CategoryName
                        : null
                })
                .ToListAsync();
        }

        public async Task<List<FoodDto>> GetDealsAsync()
        {
            return await _context.Foods
                .AsNoTracking()
                .Where(f => f.GiaGoc != null && f.GiaGoc > 0 && f.GiaBan < f.GiaGoc)
                .OrderByDescending(f => (f.GiaGoc!.Value - f.GiaBan) / f.GiaGoc.Value)
                .ThenBy(f => f.GiaBan)
                .ThenBy(f => f.MaMon)
                .Select(f => new FoodDto
                {
                    FoodId = f.MaMon,
                    FoodName = f.TenMon,
                    Price = f.GiaBan,
                    OriginalPrice = f.GiaGoc,
                    Description = f.NoiDung,
                    ImageUrl = f.Anh,
                    CategoryId = f.MaLoai,
                    CategoryName = f.Category != null
                        ? f.Category.CategoryName
                        : null
                })
                .ToListAsync();
        }

        public async Task<FoodDto?> GetFoodByIdAsync(int id)
        {
            return await _context.Foods
                .AsNoTracking()
                .Where(f => f.MaMon == id)
                .Select(f => new FoodDto
                {
                    FoodId = f.MaMon,
                    FoodName = f.TenMon,
                    Price = f.GiaBan,
                    OriginalPrice = f.GiaGoc,
                    Description = f.NoiDung,
                    ImageUrl = f.Anh,
                    CategoryId = f.MaLoai,
                    CategoryName = f.Category != null
                        ? f.Category.CategoryName
                        : null
                })
                .FirstOrDefaultAsync();
        }

        public async Task<List<FoodCommentDto>?> GetCommentsByFoodIdAsync(int foodId)
        {
            if (!await _context.Foods.AsNoTracking().AnyAsync(f => f.MaMon == foodId))
                return null;

            return await _context.Comments
                .AsNoTracking()
                .Where(c => c.MaMon == foodId)
                .OrderByDescending(c => c.Ngaytao)
                .ThenByDescending(c => c.MaBL)
                .Select(c => new FoodCommentDto
                {
                    CommentId = c.MaBL,
                    CustomerName = c.User != null ? c.User.Hoten : "Khách hàng",
                    Content = c.Noidung,
                    CreatedAt = c.Ngaytao
                })
                .ToListAsync();
        }

        public async Task<(FoodCommentDto? Comment, string? Error, bool NotFound)> AddCommentAsync(
            int foodId, int userId, string content)
        {
            var trimmed = content.Trim();
            if (trimmed.Length == 0)
                return (null, "Vui lòng nhập nội dung bình luận.", false);

            if (trimmed.Length > 1000)
                return (null, "Bình luận không được vượt quá 1000 ký tự.", false);

            if (!await _context.Foods.AsNoTracking().AnyAsync(f => f.MaMon == foodId))
                return (null, "Không tìm thấy món ăn.", true);

            var user = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.UID == userId);

            if (user == null)
                return (null, "Không tìm thấy tài khoản.", false);

            var comment = new Comment
            {
                UID = userId,
                MaMon = foodId,
                Noidung = trimmed,
                Ngaytao = DateTime.Now
            };

            _context.Comments.Add(comment);
            await _context.SaveChangesAsync();

            return (new FoodCommentDto
            {
                CommentId = comment.MaBL,
                CustomerName = user.Hoten,
                Content = comment.Noidung,
                CreatedAt = comment.Ngaytao
            }, null, false);
        }
    }
}
