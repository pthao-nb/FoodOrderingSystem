
import {
  Component,
  OnDestroy,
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
export class Checkout implements OnInit, OnDestroy {
  private checkoutService = inject(CheckoutService);
  private cartService = inject(CartService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  checkoutInfo: CheckoutInfo | null = null;

  cartItems: CartItem[] = [];
  buyNowItem: CartItem | null = null;
  total = 0;

  receiverName = '';
  phone = '';
  address = '';
  phonePattern = /^[0-9]{9,15}$/;

  get receiverNameError(): string {
    const val = this.receiverName.trim();
    if (!val) return 'Họ tên người nhận không được để trống.';
    return val.length > 100 ? 'Họ tên tối đa 100 ký tự.' : '';
  }

  get phoneError(): string {
    const val = this.phone.trim();
    if (!val) return 'Số điện thoại người nhận không được để trống.';
    return !this.phonePattern.test(val)
      ? 'Số điện thoại chỉ gồm 9 đến 15 chữ số.'
      : '';
  }

  get addressError(): string {
    const val = this.address.trim();
    if (!val) return 'Địa chỉ giao hàng không được để trống.';
    return val.length > 255 ? 'Địa chỉ tối đa 255 ký tự.' : '';
  }

  loading = false;
  submitting = false;
  editing = false;

  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadCheckoutInfo();
    this.loadCart();
  }

  ngOnDestroy(): void {
    this.cartService.clearBuyNowItem();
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
    const buyNow = this.cartService.getBuyNowItem();
    if (buyNow) {
      this.buyNowItem = buyNow;
      this.cartItems = [buyNow];
      this.total = buyNow.subtotal;
      this.cdr.markForCheck();
      return;
    }

    const selectedIds = this.cartService.getSelectedFoodIds();
    if (selectedIds.length === 0) {
      this.router.navigate(['/cart']);
      return;
    }

    const selectedSet = new Set(selectedIds);
    this.cartService.getCart().subscribe({
      next: result => {
        this.buyNowItem = null;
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
    if (this.receiverNameError) {
      this.errorMessage = this.receiverNameError;
      return false;
    }

    if (this.phoneError) {
      this.errorMessage = this.phoneError;
      return false;
    }

    if (this.addressError) {
      this.errorMessage = this.addressError;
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

    const orderPayload = this.buyNowItem
      ? {
          buyNowItem: {
            foodId: this.buyNowItem.foodId,
            quantity: this.buyNowItem.quantity
          }
        }
      : {
          foodIds: this.cartItems.map(item => item.foodId)
        };

    this.checkoutService.createOrder(
      this.receiverName.trim(),
      this.phone.trim(),
      this.address.trim(),
      orderPayload
    ).subscribe({
      next: result => {
        this.submitting = false;
        this.cartService.clearBuyNowItem();
        this.cartService.clearSelectedFoodIds();
        this.cartService.refreshCartCount();

        this.successMessage =
          `Đặt hàng thành công! Mã đơn hàng: ${result.orderId}`;

        this.buyNowItem = null;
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
