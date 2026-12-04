import {Component, OnInit, ChangeDetectorRef, inject} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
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
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  cartItems: CartItem[] = [];
  selectedFoodIds = new Set<number>();
  loading: boolean = false;
  errorMessage: string = '';

  get selectedCount(): number {
    return this.cartItems.filter((item) => this.selectedFoodIds.has(item.foodId)).length;
  }

  get selectedTotal(): number {
    return this.cartItems
      .filter((item) => this.selectedFoodIds.has(item.foodId))
      .reduce((sum, item) => sum + item.subtotal, 0);
  }

  ngOnInit(): void {
    this.selectedFoodIds = new Set(this.cartService.getSelectedFoodIds());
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
        const availableIds = new Set(this.cartItems.map((item) => item.foodId));
        this.selectedFoodIds = new Set(
          Array.from(this.selectedFoodIds).filter((id) => availableIds.has(id))
        );
        this.cartService.setSelectedFoodIds(Array.from(this.selectedFoodIds));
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

  isSelected(foodId: number): boolean {
    return this.selectedFoodIds.has(foodId);
  }

  isAllSelected(): boolean {
    return (
      this.cartItems.length > 0 &&
      this.cartItems.every((item) => this.selectedFoodIds.has(item.foodId))
    );
  }

  toggleItem(foodId: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedFoodIds.add(foodId);
    } else {
      this.selectedFoodIds.delete(foodId);
    }
    this.cartService.setSelectedFoodIds(Array.from(this.selectedFoodIds));
  }

  toggleAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedFoodIds = new Set(this.cartItems.map((item) => item.foodId));
    } else {
      this.selectedFoodIds.clear();
    }
    this.cartService.setSelectedFoodIds(Array.from(this.selectedFoodIds));
  }

  proceedToCheckout(): void {
    if (this.selectedCount === 0) return;
    this.cartService.setSelectedFoodIds(Array.from(this.selectedFoodIds));
    this.router.navigate(['/checkout']);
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
