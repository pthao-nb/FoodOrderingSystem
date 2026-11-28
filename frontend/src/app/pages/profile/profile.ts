
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import {
  UserService,
  UserProfile,
  UpdateUserProfile,
  ChangePassword
} from '../../core/services/user.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  passwordPattern = /^(?=.*[A-Z])(?=.*[^a-zA-Z0-9\s]).{6,}$/;
  profile: UserProfile | null = null;

  formData: UpdateUserProfile = {
    hoten: '',
    email: '',
    dienthoaiKH: '',
    diachiKH: '',
    ngaysinh: ''
  };

  passwordData: ChangePassword = {
    matKhauHienTai: '',
    matKhauMoi: '',
    xacNhanMatKhau: ''
  };

  loading = true;
  saving = false;
  changingPassword = false;

  errorMessage = '';
  successMessage = '';

  isEditing = false;
  isChangingPassword = false;

  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  constructor(
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  // Lấy thông tin hồ sơ
  loadProfile(): void {
    this.loading = true;
    this.errorMessage = '';

    this.userService.getProfile().subscribe({
      next: (data) => {
        this.profile = data;

        this.formData = {
          hoten: data.hoten || '',
          email: data.email || '',
          dienthoaiKH: data.dienthoaiKH || '',
          diachiKH: data.diachiKH || '',
          ngaysinh: data.ngaysinh
            ? data.ngaysinh.substring(0, 10)
            : ''
        };

        this.loading = false;
        this.cdr.detectChanges();
      },

      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Không thể tải thông tin hồ sơ!';

        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Bật chế độ chỉnh sửa hồ sơ
  editProfile(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.isEditing = true;
  }

  // Hủy chỉnh sửa hồ sơ
  cancelEdit(): void {
    this.isEditing = false;
    this.errorMessage = '';
    this.loadProfile();
  }

  // Lưu hồ sơ
  saveProfile(): void {
    if (!this.formData.hoten.trim()) {
      this.errorMessage = 'Họ tên không được để trống!';
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const data: UpdateUserProfile = {
      ...this.formData,
      hoten: this.formData.hoten.trim(),
      email: this.formData.email?.trim() || null,
      dienthoaiKH: this.formData.dienthoaiKH?.trim() || null,
      diachiKH: this.formData.diachiKH?.trim() || null,
      ngaysinh: this.formData.ngaysinh || null
    };

    this.userService.updateProfile(data).subscribe({
      next: (response) => {
        this.successMessage =
          response.message || 'Cập nhật hồ sơ thành công!';

        this.isEditing = false;
        this.saving = false;

        this.cdr.detectChanges();
        this.loadProfile();
      },

      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Cập nhật hồ sơ thất bại!';

        this.saving = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Mở form đổi mật khẩu
  openChangePassword(): void {
    this.errorMessage = '';
    this.successMessage = '';

    this.resetPasswordForm();
    this.isChangingPassword = true;
  }

  // Hủy đổi mật khẩu
  cancelChangePassword(): void {
    this.isChangingPassword = false;
    this.errorMessage = '';

    this.resetPasswordForm();
  }

  // Xóa dữ liệu form mật khẩu
  private resetPasswordForm(): void {
    this.passwordData = {
      matKhauHienTai: '',
      matKhauMoi: '',
      xacNhanMatKhau: ''
    };

    this.showCurrentPassword = false;
    this.showNewPassword = false;
    this.showConfirmPassword = false;
  }

  // Gửi yêu cầu đổi mật khẩu
  changePassword(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (
      !this.passwordData.matKhauHienTai ||
      !this.passwordData.matKhauMoi ||
      !this.passwordData.xacNhanMatKhau
    ) {
      this.errorMessage = 'Vui lòng nhập đầy đủ thông tin!';
      return;
    }

    if (this.passwordData.matKhauMoi.length < 6) {
      this.errorMessage = 'Mật khẩu mới phải có ít nhất 6 ký tự!';
      return;
    }

    if (!this.passwordPattern.test(this.passwordData.matKhauMoi)) {
      this.errorMessage =
        'Mật khẩu phải có ít nhất 1 chữ in hoa và 1 ký tự đặc biệt!';
      return;
    }

    if (
      this.passwordData.matKhauMoi !==
      this.passwordData.xacNhanMatKhau
    ) {
      this.errorMessage = 'Xác nhận mật khẩu không khớp!';
      return;
    }

    this.changingPassword = true;

    this.userService.changePassword(this.passwordData).subscribe({
      next: (response) => {
        this.successMessage =
          response.message || 'Đổi mật khẩu thành công!';

        this.changingPassword = false;
        this.isChangingPassword = false;

        this.resetPasswordForm();
        this.cdr.detectChanges();
      },

      error: (error) => {
        this.errorMessage =
          error.error?.message ||
          'Đổi mật khẩu thất bại! Vui lòng thử lại.';

        this.changingPassword = false;
        this.cdr.detectChanges();
      }
    });
  }
}
