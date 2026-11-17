
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CartService, CartItem } from '../../core/services/cart.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class CartComponent implements OnInit {
  private cartService = inject(CartService);
  private cdr = inject(ChangeDetectorRef);

  cartItems: CartItem[] = [];
  total: number = 0;
  loading: boolean = false;
  errorMessage: string = '';

  ngOnInit(): void {
    this.loadCart();
  }

  // Lấy dữ liệu giỏ hàng
  loadCart(): void {
    this.loading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.cartService.getCart().subscribe({
      next: (result) => {
        this.cartItems = result.items;
        this.total = result.total;
        this.loading = false;

        // Thông báo Angular cập nhật giao diện
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.loading = false;

        if (error.status === 401) {
          this.errorMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        } else {
          this.errorMessage = 'Không thể tải giỏ hàng. Vui lòng thử lại.';
        }

        this.cdr.markForCheck();
      }
    });
  }

  // Tăng số lượng
  increaseQuantity(item: CartItem): void {
    if (item.quantity >= 99) return;

    this.updateQuantity(item, item.quantity + 1);
  }

  // Giảm số lượng
  decreaseQuantity(item: CartItem): void {
    if (item.quantity <= 1) return;

    this.updateQuantity(item, item.quantity - 1);
  }

  // Cập nhật số lượng
  private updateQuantity(item: CartItem, quantity: number): void {
    this.cartService.updateQuantity(item.foodId, quantity).subscribe({
      next: () => this.loadCart(),
      error: () => {
        this.errorMessage = 'Không thể cập nhật số lượng món ăn.';
        this.cdr.markForCheck();
      }
    });
  }

  // Xóa món khỏi giỏ hàng
  removeItem(item: CartItem): void {
    const confirmed = confirm(
      `Bạn có chắc muốn xóa "${item.foodName}" khỏi giỏ hàng?`
    );

    if (!confirmed) return;

    this.cartService.remove(item.foodId).subscribe({
      next: () => this.loadCart(),
      error: () => {
        this.errorMessage = 'Không thể xóa món ăn khỏi giỏ hàng.';
        this.cdr.markForCheck();
      }
    });
  }
}
