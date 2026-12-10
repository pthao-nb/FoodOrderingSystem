import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './contact.html',
  styleUrl: './contact.css'
})
export class Contact {
  emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  phonePattern = /^[0-9]{9,15}$/;

  contactForm = {
    fullName: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  };

  submitted = false;
  errorMessage = '';
  successMessage = '';

  get fullNameError(): string {
    if (!this.submitted && !this.contactForm.fullName) return '';
    const val = this.contactForm.fullName.trim();
    if (!val) return 'Vui lòng nhập họ tên.';
    return val.length > 100 ? 'Họ tên tối đa 100 ký tự.' : '';
  }

  get emailError(): string {
    const val = this.contactForm.email.trim();
    if (!val) return this.submitted ? 'Vui lòng nhập email.' : '';
    return !this.emailPattern.test(val) ? 'Email không đúng định dạng.' : '';
  }

  get phoneError(): string {
    const val = this.contactForm.phone.trim();
    if (!val) return '';
    return !this.phonePattern.test(val)
      ? 'Số điện thoại chỉ gồm 9 đến 15 chữ số.'
      : '';
  }

  get subjectError(): string {
    if (!this.submitted && !this.contactForm.subject) return '';
    const val = this.contactForm.subject.trim();
    if (!val) return 'Vui lòng nhập chủ đề.';
    return val.length > 150 ? 'Chủ đề tối đa 150 ký tự.' : '';
  }

  get messageError(): string {
    if (!this.submitted && !this.contactForm.message) return '';
    const val = this.contactForm.message.trim();
    if (!val) return 'Vui lòng nhập nội dung cần hỗ trợ.';
    return val.length > 500 ? 'Nội dung tối đa 500 ký tự.' : '';
  }

  submitContact(): void {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    const firstError =
      this.fullNameError ||
      this.emailError ||
      this.phoneError ||
      this.subjectError ||
      this.messageError;

    if (firstError) {
      this.errorMessage = firstError;
      return;
    }

    this.successMessage =
      'Cảm ơn bạn đã liên hệ TFood! Chúng tôi đã ghi nhận thông tin và sẽ phản hồi qua email trong thời gian sớm nhất.';

    this.contactForm = {
      fullName: '',
      email: '',
      phone: '',
      subject: '',
      message: ''
    };
    this.submitted = false;
  }
}
