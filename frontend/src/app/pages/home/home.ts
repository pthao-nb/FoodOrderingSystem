import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Food, FoodService } from '../../core/services/food.service';
import { AuthService } from '../../core/services/auth.service';
import { PageNavigationService } from '../../core/services/page-navigation.service';
import { QuickOrderService } from '../../core/services/quick-order.service';

export type HomeFilterKey = 'all' | 'rice-pho' | 'fried-noodles' | 'drinks-dessert';

interface HomeCategoryCard {
  key: HomeFilterKey;
  title: string;
  subtitle: string;
  image: string;
  categories: string[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit {
  private pageNav = inject(PageNavigationService);
  private authService = inject(AuthService);
  private quickOrder = inject(QuickOrderService);
  private destroyRef = inject(DestroyRef);

  readonly pageSize = 12;

  readonly categoryCards: HomeCategoryCard[] = [
    {
      key: 'rice-pho',
      title: 'Cơm & Phở nóng hổi',
      subtitle: 'Chuẩn vị Việt, đậm đà tròn vị',
      image: '/assets/img/comgaxoimo.jpg',
      categories: ['Cơm', 'Phở']
    },
    {
      key: 'fried-noodles',
      title: 'Gà rán, Mì & Pizza',
      subtitle: 'Giòn rụm, thơm lừng đậm vị',
      image: '/assets/img/garan.jpg',
      categories: ['Gà rán', 'Mì']
    },
    {
      key: 'drinks-dessert',
      title: 'Đồ uống & Tráng miệng',
      subtitle: 'Trà sữa, nước ép tươi mát lạnh',
      image: '/assets/img/trasua.webp',
      categories: ['Đồ uống', 'Bánh ngọt']
    }
  ];

  readonly filterTabs: { key: HomeFilterKey; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: 'rice-pho', label: 'Cơm & Phở' },
    { key: 'fried-noodles', label: 'Gà rán & Mì' },
    { key: 'drinks-dessert', label: 'Đồ uống & Tráng miệng' }
  ];

  foods: Food[] = [];
  activeFilter: HomeFilterKey = 'all';
  currentPage = 1;

  isLoading = true;
  errorMessage = '';

  constructor(
    private foodService: FoodService,
    private cdr: ChangeDetectorRef
  ) {
    this.pageNav.homeReload$
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.activeFilter = 'all';
        this.currentPage = 1;
        this.loadFoods();
      });
  }

  get isAdmin(): boolean {
    return this.authService.getCurrentUser()?.role === 'admin';
  }

  get filteredFoods(): Food[] {
    if (this.activeFilter === 'all') {
      return this.foods;
    }

    const card = this.categoryCards.find(c => c.key === this.activeFilter);
    if (!card) return this.foods;

    const allowed = new Set(card.categories.map(name => name.toLowerCase()));
    return this.foods.filter(food =>
      food.categoryName ? allowed.has(food.categoryName.toLowerCase()) : false
    );
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredFoods.length / this.pageSize));
  }

  get pagedFoods(): Food[] {
    const safePage = Math.min(this.currentPage, this.totalPages);
    const start = (safePage - 1) * this.pageSize;
    return this.filteredFoods.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    const total = this.totalPages;
    const start = Math.max(1, Math.min(this.currentPage - 2, total - 4));
    const count = Math.min(5, total);
    return Array.from({ length: count }, (_, idx) => start + idx);
  }

  ngOnInit(): void {
    this.loadFoods();
  }

  loadFoods(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.foodService.getAllFoods()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.foods = data;
          this.currentPage = 1;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Không thể tải danh sách món ăn.';
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  selectFilter(key: HomeFilterKey, scrollToSection: boolean = false): void {
    this.activeFilter = key;
    this.currentPage = 1;
    this.cdr.markForCheck();

    if (scrollToSection) {
      this.scrollToFeatured();
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.currentPage) return;
    this.currentPage = page;
    this.cdr.markForCheck();
    this.scrollToFeatured();
  }

  private scrollToFeatured(): void {
    const el = document.getElementById('featured-foods');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  openQuickAddModal(food: Food, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.quickOrder.open(food);
  }

  discountPercent(food: Food): number | null {
    if (!food.originalPrice || food.originalPrice <= food.price || food.originalPrice <= 0) {
      return null;
    }
    return Math.round(((food.originalPrice - food.price) / food.originalPrice) * 100);
  }

  formatPrice(price: number): string {
    return this.quickOrder.formatPrice(price);
  }

  getImageUrl(imageUrl: string | null | undefined): string {
    return this.quickOrder.imageUrl(imageUrl);
  }

  onImageError(event: Event): void {
    this.quickOrder.imageError(event);
  }
}
