import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CartService } from '../../core/services/cart.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Food, FoodComment, FoodService } from '../../core/services/food.service';

@Component({
  selector: 'app-food-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './food-detail.html',
  styleUrl: './food-detail.css'
})
export class FoodDetail {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private foodService = inject(FoodService);
  private cart = inject(CartService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  food = signal<Food | null>(null);
  loading = signal(true);
  error = signal('');
  adding = signal(false);
  quantity = signal(1);

  comments = signal<FoodComment[]>([]);
  commentsLoading = signal(false);
  commentsError = signal('');
  commentContent = '';
  submittingComment = signal(false);
  commentMessage = signal('');
  commentError = signal('');

  get isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  get isAdmin(): boolean {
    return this.auth.getCurrentUser?.()?.role === 'admin';
  }

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const id = Number(params.get('id'));

        if (!Number.isInteger(id) || id <= 0) {
          this.error.set('Mã món ăn không hợp lệ.');
          this.loading.set(false);
          return;
        }

        this.loading.set(true);
        this.error.set('');
        this.commentMessage.set('');
        this.commentError.set('');
        this.commentContent = '';

        this.foodService.getFoodById(id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: data => {
              this.food.set(data);
              this.quantity.set(1);
              this.loading.set(false);
              this.loadComments(id);
            },
            error: err => {
              this.error.set(
                err.status === 404
                  ? 'Không tìm thấy món ăn này.'
                  : 'Không thể tải thông tin món ăn. Vui lòng thử lại.'
              );
              this.loading.set(false);
            }
          });
      });
  }

  loadComments(foodId: number): void {
    this.commentsLoading.set(true);
    this.commentsError.set('');

    this.foodService.getComments(foodId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          this.comments.set(data);
          this.commentsLoading.set(false);
        },
        error: () => {
          this.commentsError.set('Không thể tải bình luận. Vui lòng thử lại.');
          this.commentsLoading.set(false);
        }
      });
  }

  submitComment(): void {
    const food = this.food();
    if (!food || this.submittingComment()) return;

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const content = this.commentContent.trim();
    this.commentMessage.set('');
    this.commentError.set('');

    if (!content) {
      this.commentError.set('Vui lòng nhập nội dung bình luận.');
      return;
    }

    if (content.length > 1000) {
      this.commentError.set('Bình luận không được vượt quá 1000 ký tự.');
      return;
    }

    this.submittingComment.set(true);

    this.foodService.addComment(food.foodId, content)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: created => {
          this.comments.update(list => [created, ...list]);
          this.commentContent = '';
          this.commentMessage.set('Đã gửi bình luận!');
          this.submittingComment.set(false);
        },
        error: err => {
          this.submittingComment.set(false);

          if (err.status === 401) {
            this.router.navigate(['/login']);
            return;
          }

          this.commentError.set(
            err.error?.message || 'Không thể gửi bình luận. Vui lòng thử lại.'
          );
        }
      });
  }

  imageUrl(value: string | null): string {
    if (!value) return '/assets/img/food-placeholder.svg';
    if (/^https?:\/\//i.test(value)) return value;

    const path = value.replace(/\\/g, '/').replace(/^(\.\.\/|\.\/|\/)+/, '');
    return path.includes('/') ? '/' + path : '/assets/img/' + path;
  }

  imageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = '/assets/img/food-placeholder.svg';
  }

  decreaseQuantity(): void {
    if (this.quantity() > 1) {
      this.quantity.update(value => value - 1);
    }
  }

  increaseQuantity(): void {
    if (this.quantity() < 99) {
      this.quantity.update(value => value + 1);
    }
  }

  addToCart(): void {
    const food = this.food();
    if (!food || this.adding()) return;

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const qty = Math.max(1, this.quantity());
    this.adding.set(true);

    this.cart.add(food.foodId, qty)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.adding.set(false);
          this.toast.showSuccess(`Đã thêm ${qty} × "${food.foodName}" vào giỏ hàng!`);
        },
        error: err => {
          this.adding.set(false);

          if (err.status === 401) {
            this.router.navigate(['/login']);
            return;
          }

          this.toast.showError('Không thể thêm món. Vui lòng thử lại.');
        }
      });
  }

  buyNow(): void {
    const food = this.food();
    if (!food || this.adding()) return;

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const qty = Math.max(1, this.quantity());
    this.cart.clearSelectedFoodIds?.();
    this.cart.setBuyNowItem?.({
      foodId: food.foodId,
      foodName: food.foodName,
      price: food.price,
      imageUrl: this.imageUrl(food.imageUrl),
      quantity: qty,
      subtotal: food.price * qty
    });
    this.router.navigate(['/checkout']);
  }
}
