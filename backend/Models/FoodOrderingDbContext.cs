
using Microsoft.EntityFrameworkCore;

namespace backend.Models
{
    public class FoodOrderingDbContext : DbContext
    {
        public FoodOrderingDbContext(
            DbContextOptions<FoodOrderingDbContext> options)
            : base(options)
        {
        }

        public DbSet<Category> Categories { get; set; }
        public DbSet<Food> Foods { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<CartItem> CartItems { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderDetail> OrderDetails { get; set; }
        public DbSet<Comment> Comments { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Bảng loại món ăn
            modelBuilder.Entity<Category>(entity =>
            {
                entity.ToTable("Loaimonan");

                entity.HasKey(c => c.CategoryId);

                entity.Property(c => c.CategoryId)
                    .HasColumnName("Maloai");

                entity.Property(c => c.CategoryName)
                    .HasColumnName("Tenloai")
                    .HasMaxLength(100)
                    .IsRequired();
            });

            // Bảng món ăn
            modelBuilder.Entity<Food>(entity =>
            {
                entity.ToTable("Monan");

                entity.HasKey(f => f.MaMon);

                entity.Property(f => f.MaMon)
                    .HasColumnName("Mamon");

                entity.Property(f => f.TenMon)
                    .HasColumnName("Tenmon")
                    .HasMaxLength(150)
                    .IsRequired();

                entity.Property(f => f.GiaBan)
                    .HasColumnName("Giaban")
                    .HasColumnType("decimal(10,2)");

                entity.Property(f => f.GiaGoc)
                    .HasColumnName("Giagoc")
                    .HasColumnType("decimal(10,2)");

                entity.Property(f => f.NoiDung)
                    .HasColumnName("Noidung");

                entity.Property(f => f.Anh)
                    .HasColumnName("Anh")
                    .HasMaxLength(255);

                entity.Property(f => f.MaLoai)
                    .HasColumnName("Maloai");

                entity.HasOne(f => f.Category)
                    .WithMany(c => c.Foods)
                    .HasForeignKey(f => f.MaLoai)
                    .IsRequired(false);
            });

            // Bảng tài khoản người dùng
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("Users");

                entity.HasKey(u => u.UID);

                entity.HasIndex(u => u.Taikhoan)
                    .IsUnique();

                entity.Property(u => u.UID)
                    .HasColumnName("UID");

                entity.Property(u => u.Hoten)
                    .HasColumnName("Hoten")
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(u => u.Taikhoan)
                    .HasColumnName("Taikhoan")
                    .HasMaxLength(50)
                    .IsRequired();

                entity.Property(u => u.Matkhau)
                    .HasColumnName("Matkhau")
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(u => u.Email)
                    .HasColumnName("Email")
                    .HasMaxLength(100);

                entity.Property(u => u.DienthoaiKH)
                    .HasColumnName("DienthoaiKH")
                    .HasMaxLength(15);

                entity.Property(u => u.DiachiKH)
                    .HasColumnName("DiachiKH")
                    .HasMaxLength(255);

                entity.Property(u => u.Ngaysinh)
                    .HasColumnName("Ngaysinh");

                entity.Property(u => u.Role)
                    .HasColumnName("Role")
                    .HasMaxLength(20)
                    .IsRequired();
            });

            // Bảng giỏ hàng
            modelBuilder.Entity<CartItem>(entity =>
            {
                entity.ToTable("Giohang");

                entity.HasKey(c => c.MaGH);

                entity.Property(c => c.MaGH)
                    .HasColumnName("MaGH")
                    .ValueGeneratedOnAdd();

                entity.Property(c => c.UID)
                    .HasColumnName("UID");

                entity.Property(c => c.MaMon)
                    .HasColumnName("Mamon");

                entity.Property(c => c.SoLuong)
                    .HasColumnName("Soluong");

                entity.Property(c => c.NgayThem)
                    .HasColumnName("Ngaythem")
                    .HasDefaultValueSql("GETDATE()");

                entity.HasOne(c => c.User)
                    .WithMany()
                    .HasForeignKey(c => c.UID)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(c => c.Food)
                    .WithMany()
                    .HasForeignKey(c => c.MaMon)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Bảng đơn hàng
            modelBuilder.Entity<Order>(entity =>
            {
                entity.ToTable("Donhang");

                entity.HasKey(o => o.MaDH);

                entity.Property(o => o.MaDH)
                    .HasColumnName("MaDH")
                    .ValueGeneratedOnAdd();

                entity.Property(o => o.TinhtrangDH)
                    .HasColumnName("TinhtrangDH")
                    .HasDefaultValueSql("(N'Đang xử lý')");

                entity.Property(o => o.Ngaydat)
                    .HasColumnName("Ngaydat")
                    .HasDefaultValueSql("(GETDATE())");

                entity.Property(o => o.Ngaygiao)
                    .HasColumnName("Ngaygiao");

                entity.Property(o => o.UID)
                    .HasColumnName("UID");

                entity.HasOne(o => o.User)
                    .WithMany()
                    .HasForeignKey(o => o.UID)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // Bảng chi tiết đơn hàng
            modelBuilder.Entity<OrderDetail>(entity =>
            {
                entity.ToTable("Chitietdonhang");

                entity.HasKey(d => d.MaCTDH);

                entity.Property(d => d.MaCTDH)
                    .HasColumnName("MaCTDH")
                    .ValueGeneratedOnAdd();

                entity.Property(d => d.MaDH)
                    .HasColumnName("MaDH");

                entity.Property(d => d.MaMon)
                    .HasColumnName("Mamon");

                entity.Property(d => d.SoLuong)
                    .HasColumnName("Soluong");

                entity.Property(d => d.DonGia)
                    .HasColumnName("Dongia");

                entity.HasOne(d => d.Order)
                    .WithMany(o => o.OrderDetails)
                    .HasForeignKey(d => d.MaDH)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne(d => d.Food)
                    .WithMany()
                    .HasForeignKey(d => d.MaMon)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<Comment>(entity =>
            {
                entity.ToTable("Binhluan");

                entity.HasKey(c => c.MaBL);

                entity.Property(c => c.MaBL)
                    .HasColumnName("MaBL")
                    .ValueGeneratedOnAdd();

                entity.Property(c => c.UID).HasColumnName("UID");
                entity.Property(c => c.MaMon).HasColumnName("Mamon");
                entity.Property(c => c.Noidung)
                    .HasColumnName("Noidung")
                    .HasMaxLength(1000)
                    .IsRequired();
                entity.Property(c => c.Ngaytao).HasColumnName("Ngaytao");

                entity.HasOne(c => c.User)
                    .WithMany()
                    .HasForeignKey(c => c.UID)
                    .OnDelete(DeleteBehavior.NoAction);

                entity.HasOne(c => c.Food)
                    .WithMany()
                    .HasForeignKey(c => c.MaMon)
                    .OnDelete(DeleteBehavior.NoAction);
            });
        }
    }
}
