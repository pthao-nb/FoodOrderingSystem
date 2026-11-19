USE [FoodOrderingDB];
GO

-- Thêm tên người nhận nếu chưa tồn tại
IF COL_LENGTH('dbo.Donhang', 'TenNguoiNhan') IS NULL
BEGIN
    ALTER TABLE dbo.Donhang
    ADD TenNguoiNhan NVARCHAR(100) NULL;
END
GO

-- Thêm số điện thoại người nhận nếu chưa tồn tại
IF COL_LENGTH('dbo.Donhang', 'SDTNguoiNhan') IS NULL
BEGIN
    ALTER TABLE dbo.Donhang
    ADD SDTNguoiNhan NVARCHAR(15) NULL;
END
GO

-- Thêm địa chỉ giao hàng nếu chưa tồn tại
IF COL_LENGTH('dbo.Donhang', 'DiaChiGiaoHang') IS NULL
BEGIN
    ALTER TABLE dbo.Donhang
    ADD DiaChiGiaoHang NVARCHAR(255) NULL;
END
GO
