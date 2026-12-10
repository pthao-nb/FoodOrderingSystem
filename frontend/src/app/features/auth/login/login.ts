
import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import {
  AuthService,
  LoginData
} from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  loginData: LoginData = {
    taikhoan: '',
    matkhau: ''
  };

  errorMessage = '';
  successMessage = '';
  isLoading = false;
  isCheckingAccount = false;
  showPassword = false;

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  constructor(
    private authService: AuthService,
    private router: Router, 
    private cdr: ChangeDetectorRef
  ) {}

  // Đăng nhập
  onLogin(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.loginData.taikhoan.trim() || !this.loginData.matkhau) {
      this.errorMessage = 'Vui lòng nhập đầy đủ tài khoản và mật khẩu!';
      return;
    }

    this.isLoading = true;

    this.authService.login({
      taikhoan: this.loginData.taikhoan.trim(),
      matkhau: this.loginData.matkhau
    }).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Đăng nhập thành công!';

        this.router.navigate(['/']);
      },

      error: (error) => {
        this.isLoading = false;

        this.errorMessage =
          error.error?.message ||
          'Tài khoản hoặc mật khẩu không chính xác!';

        this.cdr.detectChanges();
        console.error('Lỗi đăng nhập:', error);
      }
    });
  }

  // Kiểm tra tài khoản trước khi chuyển sang trang Quên mật khẩu
  onForgotPassword(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const taikhoan = this.loginData.taikhoan.trim();

    if (!taikhoan) {
      this.errorMessage = 'Vui lòng nhập tài khoản trước!';
      this.cdr.detectChanges();
      return;
    }

    this.isCheckingAccount = true;
    this.cdr.detectChanges();

    this.authService.checkAccount(taikhoan).subscribe({
      next: (response) => {
        this.isCheckingAccount = false;

        if (response.exists) {
          this.router.navigate(['/forgot-password'], {
            queryParams: { taikhoan: taikhoan }
          });
        } else {
          this.errorMessage = 'Tài khoản không chính xác!';
          this.cdr.detectChanges();
        }
      },

      error: (error) => {
        this.isCheckingAccount = false;

        this.errorMessage =
          error.error?.message ||
          'Không thể kiểm tra tài khoản. Vui lòng thử lại!';

        this.cdr.detectChanges();
      }
    });
  }
}
