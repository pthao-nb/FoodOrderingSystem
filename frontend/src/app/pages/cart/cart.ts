import { ChangeDetectorRef, Component, HostListener, OnInit, inject } from '@angular/core';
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

  // Popup xác nhận xóa
  deleteModalOpen = false;
  deleteModalMode: 'single' | 'bulk' = 'single';
  pendingDeleteItem: CartItem | null = null;
  deleting = false;

  get selectedCount(): number {
    return this.cartItems.filter((item) => this.selectedFoodIds.has(item.foodId)).length;
  }

  get selectedTotal(): number {
    return this.cartItems
      .filter((item) => this.selectedFoodIds.has(item.foodId))
      .reduce((sum, item) => sum + item.subtotal, 0);
  }

  ngOnInit(): void {
    // Luôn reset danh sách tích chọn khi mới vào giỏ hàng (tránh dính dấu tích từ "Thanh toán ngay" hoặc phiên trước)
    this.selectedFoodIds.clear();
    this.cartService.clearSelectedFoodIds();
    this.cartService.clearBuyNowItem();
    this.loadCart();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.deleteModalOpen && !this.deleting) {
      this.closeDeleteModal();
    }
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
  }

  toggleAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedFoodIds = new Set(this.cartItems.map((item) => item.foodId));
    } else {
      this.selectedFoodIds.clear();
    }
  }

  proceedToCheckout(): void {
    if (this.selectedCount === 0) return;
    this.cartService.clearBuyNowItem();
    this.cartService.setSelectedFoodIds(Array.from(this.selectedFoodIds));
    this.router.navigate(['/checkout']);
  }

  // Tăng số lượng
  increaseQuantity(item: CartItem): void {
    if (item.quantity >= 99) return;
    this.updateQuantity(item, item.quantity + 1);
  }

  // Giảm số lượng (nếu đang là 1 thì giảm về 0 -> xác nhận xóa món)
  decreaseQuantity(item: CartItem): void {
    if (item.quantity <= 1) {
      this.removeItem(item);
      return;
    }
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

  // Mở popup xác nhận xóa 1 món
  removeItem(item: CartItem): void {
    this.deleteModalMode = 'single';
    this.pendingDeleteItem = item;
    this.deleteModalOpen = true;
    this.cdr.markForCheck();
  }

  // Mở popup xác nhận xóa các món đã tích (hoặc xóa tất cả)
  openBulkDeleteModal(): void {
    if (this.selectedCount === 0) return;
    this.deleteModalMode = 'bulk';
    this.pendingDeleteItem = null;
    this.deleteModalOpen = true;
    this.cdr.markForCheck();
  }

  closeDeleteModal(): void {
    if (this.deleting) return;
    this.deleteModalOpen = false;
    this.pendingDeleteItem = null;
    this.cdr.markForCheck();
  }

  confirmDelete(): void {
    if (this.deleting) return;

    if (this.deleteModalMode === 'single' && this.pendingDeleteItem) {
      const target = this.pendingDeleteItem;
      this.deleting = true;
      this.cdr.markForCheck();

      this.cartService.remove(target.foodId).subscribe({
        next: () => {
          this.selectedFoodIds.delete(target.foodId);
          this.deleting = false;
          this.deleteModalOpen = false;
          this.pendingDeleteItem = null;
          this.loadCart();
        },
        error: () => {
          this.deleting = false;
          this.deleteModalOpen = false;
          this.pendingDeleteItem = null;
          this.errorMessage = 'Không thể xóa món ăn khỏi giỏ hàng.';
          this.cdr.markForCheck();
        }
      });
      return;
    }

    if (this.deleteModalMode === 'bulk') {
      const ids = this.cartItems
        .filter((item) => this.selectedFoodIds.has(item.foodId))
        .map((item) => item.foodId);

      if (ids.length === 0) {
        this.closeDeleteModal();
        return;
      }

      this.deleting = true;
      this.cdr.markForCheck();

      this.cartService.removeMany(ids).subscribe({
        next: () => {
          ids.forEach((id) => this.selectedFoodIds.delete(id));
          this.deleting = false;
          this.deleteModalOpen = false;
          this.loadCart();
        },
        error: () => {
          this.deleting = false;
          this.deleteModalOpen = false;
          this.errorMessage = 'Không thể xóa các món đã chọn khỏi giỏ hàng.';
          this.cdr.markForCheck();
        }
      });
    }
  }
}
