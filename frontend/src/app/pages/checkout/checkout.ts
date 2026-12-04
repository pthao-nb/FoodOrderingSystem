
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import {
  CheckoutService,
  CheckoutInfo
} from '../../core/services/checkout.service';

import {
  CartService,
  CartItem
} from '../../core/services/cart.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class Checkout implements OnInit {
  private checkoutService = inject(CheckoutService);
  private cartService = inject(CartService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  checkoutInfo: CheckoutInfo | null = null;

  cartItems: CartItem[] = [];
  total = 0;

  receiverName = '';
  phone = '';
  address = '';

  loading = false;
  submitting = false;
  editing = false;

  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadCheckoutInfo();
    this.loadCart();
  }

  loadCheckoutInfo(): void {
    this.loading = true;
    this.errorMessage = '';

    this.checkoutService.getCheckoutInfo().subscribe({
      next: result => {
        this.checkoutInfo = result;

        this.receiverName = result.hoten ?? '';
        this.phone = result.phone ?? '';
        this.address = result.address ?? '';

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => {
        this.loading = false;

        this.errorMessage = error.status === 401
          ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
          : 'Không thể tải thông tin khách hàng. Vui lòng thử lại.';

        this.cdr.markForCheck();
      }
    });
  }

  loadCart(): void {
    const selectedIds = this.cartService.getSelectedFoodIds();
    if (selectedIds.length === 0) {
      this.router.navigate(['/cart']);
      return;
    }

    const selectedSet = new Set(selectedIds);
    this.cartService.getCart().subscribe({
      next: result => {
        this.cartItems = result.items.filter(item => selectedSet.has(item.foodId));
        this.total = this.cartItems.reduce((sum, item) => sum + item.subtotal, 0);

        this.cdr.markForCheck();

        if (this.cartItems.length === 0) {
          this.router.navigate(['/cart']);
        }
      },
      error: () => {
        this.errorMessage = 'Không thể tải giỏ hàng. Vui lòng thử lại.';
        this.cdr.markForCheck();
      }
    });
  }

  // Mở form hoặc hủy chỉnh sửa
  toggleEdit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.editing) {
      // Hủy thì khôi phục thông tin mặc định từ tài khoản
      this.receiverName = this.checkoutInfo?.hoten ?? '';
      this.phone = this.checkoutInfo?.phone ?? '';
      this.address = this.checkoutInfo?.address ?? '';
    }

    this.editing = !this.editing;
    this.cdr.markForCheck();
  }

  // Xác nhận thông tin sau khi chỉnh sửa
  confirmEdit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.validateReceiverInfo()) {
      return;
    }

    // Chuẩn hóa khoảng trắng trước khi xác nhận
    this.receiverName = this.receiverName.trim();
    this.phone = this.phone.trim();
    this.address = this.address.trim();

    // Đóng form, hiển thị thông tin mới
    this.editing = false;

    this.cdr.markForCheck();
  }

  private validateReceiverInfo(): boolean {
    if (
      !this.receiverName.trim() ||
      !this.phone.trim() ||
      !this.address.trim()
    ) {
      this.errorMessage =
        'Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng.';
      return false;
    }

    if (
      this.receiverName.trim().length > 100 ||
      this.phone.trim().length > 15 ||
      this.address.trim().length > 255
    ) {
      this.errorMessage =
        'Thông tin người nhận vượt quá độ dài cho phép.';
      return false;
    }

    return true;
  }

  placeOrder(): void {
    this.errorMessage = '';
    this.successMessage = '';

    // Không cho đặt hàng khi form chỉnh sửa còn đang mở
    if (this.editing) {
      this.errorMessage =
        'Vui lòng cập nhật hoặc hủy chỉnh sửa thông tin người nhận trước khi đặt hàng.';
      return;
    }

    if (!this.validateReceiverInfo()) {
      return;
    }

    if (this.cartItems.length === 0) {
      this.errorMessage = 'Giỏ hàng đang trống.';
      return;
    }

    this.submitting = true;

    this.checkoutService.createOrder(
      this.receiverName.trim(),
      this.phone.trim(),
      this.address.trim(),
      this.cartItems.map(item => item.foodId)
    ).subscribe({
      next: result => {
        this.submitting = false;
        this.cartService.clearSelectedFoodIds();
        this.cartService.refreshCartCount();

        this.successMessage =
          `Đặt hàng thành công! Mã đơn hàng: ${result.orderId}`;

        this.cartItems = [];
        this.total = 0;
        this.editing = false;

        this.cdr.markForCheck();
      },
      error: error => {
        this.submitting = false;

        this.errorMessage =
          error.error?.message ||
          'Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại.';

        this.cdr.markForCheck();
      }
    });
  }
}
