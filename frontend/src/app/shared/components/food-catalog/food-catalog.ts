
import { Component, DestroyRef, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import localeVi from '@angular/common/locales/vi';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { QuickOrderService } from '../../../core/services/quick-order.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, switchMap, tap, timer } from 'rxjs';
import {
  Category,
  Food,
  FoodService,
  MenuQuery,
  MenuResult
} from '../../../core/services/food.service';

registerLocaleData(localeVi);

@Component({
  selector: 'app-food-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './food-catalog.html',
  styleUrl: './food-catalog.css'
})
export class FoodCatalog {
  private api = inject(FoodService);
  private route = inject(ActivatedRoute);
  router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly isSearch = !!this.route.snapshot.data['search'];

  private cart = inject(CartService);
  private auth = inject(AuthService);
  private quickOrder = inject(QuickOrderService);
  private element = inject(ElementRef<HTMLElement>);
  private suggestionTerms = new Subject<{ term: string; categoryId: string }>();

  adding = signal(new Set<number>());
  cartMessage = signal('');

  suggestions = signal<Food[]>([]);
  suggestionsOpen = signal(false);
  suggestionsLoading = signal(false);
  suggestionsFailed = signal(false);
  activeSuggestion = signal(-1);

  categories = signal<Category[]>([]);
  categoryError = signal(false);

  result = signal<MenuResult | null>(null);
  loading = signal(false);
  error = signal('');

  keyword = '';
  categoryId = '';
  priceRange = 'all';
  sort = 'default';

  private query: MenuQuery = {
    keyword: '',
    categoryId: '',
    priceRange: 'all',
    sort: 'default',
    page: 1
  };

  constructor() {
    if (!this.isSearch) {
      this.api.getCategories()
        .pipe(takeUntilDestroyed())
        .subscribe({
          next: data => this.categories.set(data),
          error: () => this.categoryError.set(true)
        });

      this.suggestionTerms.pipe(
        switchMap(({ term, categoryId }) =>
          term && this.api.getSuggestions
            ? timer(250).pipe(
                switchMap(() => this.api.getSuggestions(term, categoryId)),
                map(items => ({ items, failed: false })),
                catchError(() => of({ items: [] as Food[], failed: true }))
              )
            : of({ items: [] as Food[], failed: false })
        ),
        takeUntilDestroyed()
      ).subscribe(res => {
        this.suggestions.set(res.items);
        this.suggestionsFailed.set(res.failed);
        this.suggestionsLoading.set(false);
      });
    }

    this.route.queryParamMap.pipe(
      tap(params => {
        this.keyword = (params.get('keyword') || '').trim().slice(0, 150);

        const category = params.get('categoryId') || '';
        this.categoryId =
          /^[1-9]\d*$/.test(category) &&
          Number(category) <= 2147483647
            ? category
            : '';

        const price = params.get('priceRange') || 'all';
        this.priceRange = [
          'all',
          'under-30000',
          '30000-50000',
          '50000-100000',
          'over-100000'
        ].includes(price) ? price : 'all';

        const sort = params.get('sort') || 'default';
        this.sort = [
          'default',
          'name-asc',
          'name-desc',
          'price-asc',
          'price-desc'
        ].includes(sort) ? sort : 'default';

        const page = Number(params.get('page'));

        if (this.isSearch) {
          this.categoryId = '';
          this.priceRange = 'all';
          this.sort = 'default';
        }

        this.query = {
          searchInDescription: false,
          keyword: this.keyword,
          categoryId: this.categoryId,
          priceRange: this.priceRange,
          sort: this.sort,
          page:
            Number.isInteger(page) && page > 0 && page <= 1000000
              ? page
              : 1
        };
      }),
      switchMap(() => this.fetch()),
      takeUntilDestroyed()
    ).subscribe(data => {
      this.result.set(data);
      this.loading.set(false);
    });
  }

  private fetch() {
    this.error.set('');
    this.loading.set(true);

    if (this.isSearch && !this.query.keyword) {
      return of(null);
    }

    return this.api.getMenu(this.query).pipe(
      catchError(() => {
        this.error.set(
          'Không thể tải món ăn. Vui lòng kiểm tra kết nối và thử lại.'
        );
        return of(null);
      })
    );
  }

  onKeywordChanged(): void {
    const term = this.keyword.trim().slice(0, 150);
    this.suggestions.set([]);
    this.activeSuggestion.set(-1);
    this.suggestionsFailed.set(false);
    this.suggestionsOpen.set(!!term);
    this.suggestionsLoading.set(!!term);
    this.suggestionTerms.next({ term, categoryId: this.categoryId });
  }

  onKeywordFocus(): void {
    if (this.keyword.trim()) {
      this.onKeywordChanged();
    }
  }

  onKeywordKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.dismissSuggestions();
      return;
    }

    if (!this.suggestionsOpen() || !this.suggestions().length) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const count = this.suggestions().length;
      const next =
        event.key === 'ArrowDown'
          ? this.activeSuggestion() + 1
          : this.activeSuggestion() < 0
            ? count - 1
            : this.activeSuggestion() - 1;
      this.activeSuggestion.set((next + count) % count);
    }
  }

  submitSearch(): void {
    const picked = this.suggestionsOpen()
      ? this.suggestions()[this.activeSuggestion()]
      : undefined;
    if (picked) {
      this.keyword = picked.foodName;
    }
    this.dismissSuggestions();
    this.apply(1);
  }

  pickSuggestion(food: Food): void {
    this.keyword = food.foodName;
    this.dismissSuggestions();
    this.apply(1);
  }

  dismissSuggestions(): void {
    this.suggestionsOpen.set(false);
    this.activeSuggestion.set(-1);
    this.suggestionTerms.next({ term: '', categoryId: '' });
  }

  onSearchFocusOut(event: FocusEvent): void {
    const container = this.element.nativeElement.querySelector('.search-field');
    if (container && !container.contains(event.relatedTarget as Node | null)) {
      this.dismissSuggestions();
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: PointerEvent): void {
    const container = this.element.nativeElement.querySelector('.search-field');
    if (container && !container.contains(event.target as Node)) {
      this.dismissSuggestions();
    }
  }

  formatSuggestionPrice(value: number): string {
    return new Intl.NumberFormat('vi-VN').format(value) + ' đ';
  }

  apply(page = 1): void {
    this.dismissSuggestions();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        keyword: this.keyword.trim() || null,
        categoryId: this.categoryId || null,
        priceRange: this.priceRange === 'all' ? null : this.priceRange,
        sort: this.sort === 'default' ? null : this.sort,
        page: page === 1 ? null : page
      }
    });
  }

  reset(): void {
    this.keyword = '';
    this.categoryId = '';
    this.priceRange = 'all';
    this.sort = 'default';
    this.dismissSuggestions();
    this.apply();
  }

  retry(): void {
    this.fetch()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {
        this.result.set(data);
        this.loading.set(false);
      });
  }

  get totalPages(): number {
    const r = this.result();
    return r ? Math.ceil(r.totalCount / r.pageSize) : 0;
  }

  get isAdmin(): boolean {
    return this.auth.getCurrentUser?.()?.role === 'admin';
  }

  discountPercent(food: Food): number | null {
    if (!food.originalPrice || food.originalPrice <= food.price || food.originalPrice <= 0) {
      return null;
    }
    return Math.round(((food.originalPrice - food.price) / food.originalPrice) * 100);
  }

  get pages(): number[] {
    const start = Math.max(
      1,
      Math.min((this.result()?.page || 1) - 2, this.totalPages - 4)
    );

    return Array.from(
      { length: Math.min(5, this.totalPages) },
      (_, i) => start + i
    );
  }

  addToCart(food: Food): void {
    this.quickOrder.open(food);
  }

  private finishAdding(id: number): void {
    this.adding.update(ids => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }

  imageUrl(value: string): string {
    if (!value) {
      return '/assets/img/food-placeholder.svg';
    }

    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    const path = value
      .replace(/\\/g, '/')
      .replace(/^(\.\.\/|\.\/|\/)+/, '');

    return path.includes('/')
      ? '/' + path
      : '/assets/img/' + path;
  }

  imageError(event: Event): void {
    const img = event.target as HTMLImageElement;

    img.onerror = null;

    if (!img.src.endsWith('/food-placeholder.svg')) {
      img.src = '/assets/img/food-placeholder.svg';
    }
  }
}
