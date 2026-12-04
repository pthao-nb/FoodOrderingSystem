import { CommonModule, registerLocaleData } from '@angular/common';
import localeVi from '@angular/common/locales/vi';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { Food, FoodService } from '../../core/services/food.service';

registerLocaleData(localeVi);

export interface PromoFood extends Food {
  savedAmount: number;
  discountPercent: number;
}

@Component({
  selector: 'app-deals',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './deals.html',
  styleUrl: './deals.css'
})
export class Deals implements OnInit {
  private readonly foodService = inject(FoodService);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  promos = signal<PromoFood[]>([]);
  loading = signal(true);
  error = signal('');
  adding = signal(new Set<number>());
  toastMessage = signal('');
  toastError = signal(false);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
      }
    });
  }

  ngOnInit(): void {
    this.loadDeals();
  }

  loadDeals(): void {
    this.loading.set(true);
    this.error.set('');

    this.foodService.getDeals()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: foods => {
          const promos = foods
            .filter(food => food.originalPrice !== null && food.originalPrice > 0 && food.price < food.originalPrice)
            .map(food => {
              const original = food.originalPrice!;
              const savedAmount = Math.max(0, original - food.price);
              const discountPercent = Math.round((savedAmount / original) * 100);
              return {
                ...food,
                savedAmount,
                discountPercent
              };
            })
            .sort((a, b) => b.discountPercent - a.discountPercent || a.price - b.price);

          this.promos.set(promos);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Không thể tải danh sách món khuyến mãi. Vui lòng thử lại.');
          this.loading.set(false);
        }
      });
  }

  openDetail(foodId: number): void {
    this.router.navigate(['/food', foodId]);
  }

  addToCart(event: Event, food: PromoFood): void {
    event.stopPropagation();
    event.preventDefault();

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.adding().has(food.foodId)) return;

    this.adding.update(ids => new Set([...ids, food.foodId]));

    this.cart.add(food.foodId, 1)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.finishAdding(food.foodId);
          this.showToast('Đã thêm vào giỏ hàng 🛒', false);
        },
        error: err => {
          this.finishAdding(food.foodId);

          if (err.status === 401) {
            this.router.navigate(['/login']);
            return;
          }

          this.showToast('Không thể thêm món. Vui lòng thử lại.', true);
        }
      });
  }

  imageUrl(value: string | null | undefined): string {
    if (!value) {
      return '/assets/img/food-placeholder.svg';
    }

    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    const path = value
      .replace(/\\/g, '/')
      .replace(/^(\.\.\/|\.\/|\/)+/, '');

    return path.includes('/') ? '/' + path : '/assets/img/' + path;
  }

  imageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;

    if (!img.src.endsWith('/food-placeholder.svg')) {
      img.src = '/assets/img/food-placeholder.svg';
    }
  }

  private finishAdding(id: number): void {
    this.adding.update(ids => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }

  private showToast(message: string, isError: boolean): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }

    this.toastError.set(isError);
    this.toastMessage.set(message);
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set('');
    }, 2500);
  }
}
