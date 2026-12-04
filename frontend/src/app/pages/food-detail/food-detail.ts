import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CartService } from '../../core/services/cart.service';
import { AuthService } from '../../core/services/auth.service';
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

  food = signal<Food | null>(null);
  loading = signal(true);
  error = signal('');
  cartMessage = signal('');
  adding = signal(false);
  quantity = signal(0);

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
        this.cartMessage.set('');
        this.commentMessage.set('');
        this.commentError.set('');
        this.commentContent = '';

        this.foodService.getFoodById(id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: data => {
              this.food.set(data);
              this.quantity.set(0);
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
    if (this.quantity() > 0) {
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
    if (!food || this.adding() || this.quantity() <= 0) return;

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.adding.set(true);
    this.cartMessage.set('');

    this.cart.add(food.foodId, this.quantity())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.cartMessage.set('Đã thêm món ăn vào giỏ hàng!');
          this.adding.set(false);
        },
        error: err => {
          this.adding.set(false);

          if (err.status === 401) {
            this.router.navigate(['/login']);
            return;
          }

          this.cartMessage.set('Không thể thêm món. Vui lòng thử lại.');
        }
      });
  }
}
