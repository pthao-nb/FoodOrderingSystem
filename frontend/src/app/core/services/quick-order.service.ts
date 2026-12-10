import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { CartService } from './cart.service';
import { Food } from './food.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class QuickOrderService {
  private readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly selectedFood = signal<Food | null>(null);
  readonly quantity = signal(1);
  readonly action = signal<'cart' | 'buy' | null>(null);
  readonly error = signal('');

  open(food: Food): void {
    this.selectedFood.set(food);
    this.quantity.set(1);
    this.action.set(null);
    this.error.set('');
  }

  close(): void {
    if (this.action()) return;
    this.selectedFood.set(null);
    this.error.set('');
  }

  decreaseQuantity(): void {
    if (this.quantity() > 1) {
      this.quantity.update(q => q - 1);
    }
  }

  increaseQuantity(): void {
    if (this.quantity() < 99) {
      this.quantity.update(q => q + 1);
    }
  }

  confirmAddToCart(): void {
    const food = this.selectedFood();
    if (!food || this.action()) return;

    if (!this.authService.isLoggedIn()) {
      this.selectedFood.set(null);
      this.router.navigate(['/login']);
      return;
    }

    const qty = this.quantity();
    this.action.set('cart');
    this.error.set('');

    this.cartService.add(food.foodId, qty).subscribe({
      next: () => {
        this.action.set(null);
        this.selectedFood.set(null);
        this.toastService.showSuccess(`Đã thêm ${qty} × "${food.foodName}" vào giỏ hàng!`);
      },
      error: (err) => {
        this.action.set(null);
        if (err.status === 401) {
          this.selectedFood.set(null);
          this.router.navigate(['/login']);
          return;
        }
        this.error.set('Không thể thêm món vào giỏ hàng. Vui lòng thử lại.');
      }
    });
  }

  confirmBuyNow(): void {
    const food = this.selectedFood();
    if (!food || this.action()) return;

    if (!this.authService.isLoggedIn()) {
      this.selectedFood.set(null);
      this.router.navigate(['/login']);
      return;
    }

    const qty = this.quantity();
    this.selectedFood.set(null);
    this.action.set(null);
    this.cartService.clearSelectedFoodIds?.();
    this.cartService.setBuyNowItem?.({
      foodId: food.foodId,
      foodName: food.foodName,
      price: food.price,
      imageUrl: this.imageUrl(food.imageUrl),
      quantity: qty,
      subtotal: food.price * qty
    });
    this.router.navigate(['/checkout']);
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN').format(price) + ' VNĐ';
  }

  imageUrl(value: string | null | undefined): string {
    if (!value) return '/assets/img/food-placeholder.svg';
    if (/^https?:\/\//i.test(value)) return value;

    const path = value.replace(/\\/g, '/').replace(/^(\.\.\/|\.\/|\/)+/, '');
    return path.includes('/') ? '/' + path : '/assets/img/' + path;
  }

  imageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    if (!img.src.endsWith('/food-placeholder.svg')) {
      img.src = '/assets/img/food-placeholder.svg';
    }
  }
}
