import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  QueryList,
  ViewChildren
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import {
  AuthService,
  RegisterData
} from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register implements OnDestroy {

  usernamePattern = /^[a-zA-Z0-9_.-]{3,50}$/;
  passwordPattern = /^(?=.*[A-Z])(?=.*[^a-zA-Z0-9\s]).{6,}$/;
  emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  phonePattern = /^[0-9]{9,15}$/;
  otpPattern = /^\d{6}$/;
  todayDate = new Date().toISOString().split('T')[0];

  registerData: RegisterData = {
    hoten: '',
    taikhoan: '',
    matkhau: '',
    email: '',
    dienthoaiKH: '',
    diachiKH: '',
    ngaysinh: ''
  };

  @ViewChildren('otpBox') otpBoxes!: QueryList<ElementRef<HTMLInputElement>>;

  confirmPassword = '';
  showPassword = false;
  showConfirmPassword = false;
  readonly otpIndices = [0, 1, 2, 3, 4, 5];
  otpDigits: string[] = ['', '', '', '', '', ''];
  step: 'form' | 'otp' = 'form';

  get otp(): string {
    return this.otpDigits.join('');
  }
  resendCooldown = 0;
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  errorMessage = '';
  successMessage = '';
  isLoading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnDestroy(): void {
    this.stopCooldown();
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  private focusOtpBox(index: number): void {
    const boxes = this.otpBoxes?.toArray();
    if (!boxes || index < 0 || index >= boxes.length) return;
    const el = boxes[index].nativeElement;
    el.focus();
    el.select();
  }

  private clearOtpBoxes(): void {
    this.otpDigits = ['', '', '', '', '', ''];
    const boxes = this.otpBoxes?.toArray();
    if (boxes) {
      boxes.forEach(b => (b.nativeElement.value = ''));
    }
  }

  onOtpBoxFocus(index: number): void {
    const box = this.otpBoxes?.get(index)?.nativeElement;
    if (box && box.value) {
      box.select();
    }
  }

  onOtpBoxInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');

    if (!digits) {
      this.otpDigits[index] = '';
      input.value = '';
      return;
    }

    // Trường hợp autofill/paste nhiều chữ số cùng lúc (>= 3 số)
    if (digits.length >= 3) {
      const start = digits.length >= 6 ? 0 : index;
      const chars = digits.slice(0, 6 - start).split('');
      chars.forEach((ch, offset) => {
        const targetIndex = start + offset;
        this.otpDigits[targetIndex] = ch;
        const box = this.otpBoxes?.get(targetIndex)?.nativeElement;
        if (box) box.value = ch;
      });
      const nextIndex = Math.min(5, start + chars.length - 1);
      this.focusOtpBox(nextIndex);
      return;
    }

    const prev = this.otpDigits[index];
    const digit =
      prev && digits.length === 2
        ? digits[0] === prev
          ? digits[1]
          : digits[0]
        : digits.slice(-1);

    this.otpDigits[index] = digit;
    input.value = digit;
    if (index < 5) {
      this.focusOtpBox(index + 1);
    }
  }

  onOtpKeyDown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace') {
      if (this.otpDigits[index]) {
        this.otpDigits[index] = '';
        const box = this.otpBoxes?.get(index)?.nativeElement;
        if (box) box.value = '';
      } else if (index > 0) {
        this.otpDigits[index - 1] = '';
        const prevBox = this.otpBoxes?.get(index - 1)?.nativeElement;
        if (prevBox) prevBox.value = '';
        this.focusOtpBox(index - 1);
      }
      event.preventDefault();
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focusOtpBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      this.focusOtpBox(index + 1);
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    const digits = text.replace(/\D/g, '').slice(0, 6);
    if (!digits) return;

    event.preventDefault();
    this.clearOtpBoxes();
    digits.split('').forEach((ch, i) => {
      this.otpDigits[i] = ch;
      const box = this.otpBoxes?.get(i)?.nativeElement;
      if (box) box.value = ch;
    });
    this.focusOtpBox(Math.min(5, digits.length - 1));
  }

  private buildPayload(): RegisterData {
    const phone = this.registerData.dienthoaiKH?.trim();
    const address = this.registerData.diachiKH?.trim();
    const birthDate = this.registerData.ngaysinh?.trim();

    return {
      hoten: this.registerData.hoten.trim(),
      taikhoan: this.registerData.taikhoan.trim(),
      matkhau: this.registerData.matkhau,
      email: this.registerData.email.trim(),
      dienthoaiKH: phone ? phone : undefined,
      diachiKH: address ? address : undefined,
      ngaysinh: birthDate ? birthDate : undefined
    };
  }

  private startCooldown(seconds: number = 60): void {
    this.stopCooldown();
    this.resendCooldown = seconds;
    this.cdr.markForCheck();

    this.cooldownTimer = setInterval(() => {
      if (this.resendCooldown > 0) {
        this.resendCooldown--;
      }
      if (this.resendCooldown <= 0) {
        this.stopCooldown();
      }
      this.cdr.markForCheck();
    }, 1000);
  }

  private stopCooldown(): void {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  private extractErrorMessage(error: any, fallback: string): string {
    if (error?.error?.message) {
      return error.error.message;
    }

    const errors = error?.error?.errors;
    if (errors && typeof errors === 'object') {
      for (const value of Object.values(errors)) {
        if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') {
          return value[0];
        }
      }
    }

    return fallback;
  }

  get usernameError(): string {
    const val = this.registerData.taikhoan;
    if (!val) return '';
    if (/\s/.test(val)) {
      return 'Tài khoản phải viết liền, không được chứa khoảng trắng!';
    }
    if (/[^\x00-\x7F]/.test(val)) {
      return 'Tài khoản không được gõ tiếng Việt có dấu!';
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(val)) {
      return 'Tài khoản chỉ được dùng chữ cái không dấu (a-z), số, _, ., -';
    }
    if (val.length < 3 || val.length > 50) {
      return 'Tài khoản phải dài từ 3 đến 50 ký tự!';
    }
    return '';
  }

  get passwordError(): string {
    const val = this.registerData.matkhau;
    if (!val) return '';
    if (val.length < 6) {
      return 'Mật khẩu phải có ít nhất 6 ký tự!';
    }
    if (val.length > 72) {
      return 'Mật khẩu tối đa 72 ký tự!';
    }
    if (!this.passwordPattern.test(val)) {
      return 'Mật khẩu phải có ít nhất 1 chữ in hoa và 1 ký tự đặc biệt!';
    }
    return '';
  }

  get confirmPasswordError(): string {
    if (!this.confirmPassword) return '';
    return this.registerData.matkhau !== this.confirmPassword
      ? 'Mật khẩu xác nhận không khớp!'
      : '';
  }

  get emailError(): string {
    const val = this.registerData.email.trim();
    if (!val) return '';
    return !this.emailPattern.test(val) ? 'Email không đúng định dạng!' : '';
  }

  get phoneError(): string {
    const val = this.registerData.dienthoaiKH?.trim() ?? '';
    if (!val) return '';
    return !this.phonePattern.test(val)
      ? 'Số điện thoại chỉ gồm 9 đến 15 chữ số (không có chữ hoặc khoảng trắng)!'
      : '';
  }

  get birthDateError(): string {
    const val = this.registerData.ngaysinh?.trim() ?? '';
    if (!val) return '';
    return val > this.todayDate ? 'Ngày sinh không được lớn hơn ngày hiện tại!' : '';
  }

  onRegister(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const hoten = this.registerData.hoten.trim();
    const taikhoan = this.registerData.taikhoan;
    const email = this.registerData.email.trim();

    if (!hoten || !taikhoan || !this.registerData.matkhau || !email) {
      this.errorMessage = 'Vui lòng nhập đầy đủ họ tên, tài khoản, mật khẩu và email!';
      return;
    }

    if (hoten.length > 100) {
      this.errorMessage = 'Họ tên tối đa 100 ký tự!';
      return;
    }

    if (this.usernameError) {
      this.errorMessage = this.usernameError;
      return;
    }

    if (this.passwordError) {
      this.errorMessage = this.passwordError;
      return;
    }

    if (this.registerData.matkhau !== this.confirmPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp!';
      return;
    }

    if (!this.emailPattern.test(email)) {
      this.errorMessage = 'Email không hợp lệ!';
      return;
    }

    if (this.phoneError) {
      this.errorMessage = this.phoneError;
      return;
    }

    if (this.birthDateError) {
      this.errorMessage = this.birthDateError;
      return;
    }

    this.isLoading = true;
    this.cdr.markForCheck();

    this.authService.requestRegisterOtp(this.buildPayload()).subscribe({
      next: () => {
        this.isLoading = false;
        this.step = 'otp';
        this.clearOtpBoxes();
        this.successMessage = '';
        this.startCooldown(60);
        this.cdr.markForCheck();
        setTimeout(() => this.focusOtpBox(0), 0);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Không thể gửi mã OTP! Vui lòng thử lại.'
        );
        this.cdr.markForCheck();
      }
    });
  }

  onVerifyOtp(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const trimmedOtp = this.otp.trim();
    if (!this.otpPattern.test(trimmedOtp)) {
      this.errorMessage = 'Vui lòng nhập đúng mã OTP gồm 6 chữ số!';
      return;
    }

    this.isLoading = true;
    this.cdr.markForCheck();

    this.authService
      .verifyRegisterOtp(this.registerData.email.trim(), trimmedOtp)
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          this.stopCooldown();
          this.successMessage = response?.message || 'Đăng ký tài khoản thành công!';
          this.cdr.markForCheck();

          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 1500);
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Xác thực OTP thất bại! Vui lòng thử lại.'
          );
          this.cdr.markForCheck();
        }
      });
  }

  onResendOtp(): void {
    if (this.resendCooldown > 0 || this.isLoading) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.isLoading = true;
    this.cdr.markForCheck();

    this.authService.requestRegisterOtp(this.buildPayload()).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.clearOtpBoxes();
        this.successMessage =
          response?.message || 'Đã gửi lại mã OTP mới qua email.';
        this.startCooldown(60);
        this.cdr.markForCheck();
        setTimeout(() => this.focusOtpBox(0), 0);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Không thể gửi lại mã OTP! Vui lòng thử lại.'
        );
        this.cdr.markForCheck();
      }
    });
  }

  backToForm(): void {
    this.step = 'form';
    this.clearOtpBoxes();
    this.errorMessage = '';
    this.successMessage = '';
    this.stopCooldown();
    this.resendCooldown = 0;
  }
}
