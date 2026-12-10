
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, forkJoin, of, tap } from 'rxjs';
import { AuthService } from './auth.service';

// Thông tin từng món trong giỏ hàng
export interface CartItem {
  foodId: number;
  foodName: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  subtotal: number;
}

// Thông tin toàn bộ giỏ hàng
export interface CartResult {
  items: CartItem[];
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private apiUrl = 'http://localhost:7008/api/Cart';
  private readonly selectedFoodIdsKey = 'selectedCartFoodIds';
  private readonly buyNowItemKey = 'buyNowCheckoutItem';

  // Tổng số lượng món trong giỏ hàng
  cartCount = signal(0);

  // Tạo Header chứa JWT Token
  private getHeaders(): HttpHeaders {
    const token = this.auth.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Cập nhật số lượng món từ dữ liệu trên server
  refreshCartCount(): void {
    if (!this.auth.isLoggedIn()) {
      this.cartCount.set(0);
      return;
    }

    this.getCart().subscribe({
      next: result => {
        const count = result.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        );

        this.cartCount.set(count);
      },
      error: () => {
        this.cartCount.set(0);
      }
    });
  }

  // Xóa số lượng khi đăng xuất
  clearCartCount(): void {
    this.cartCount.set(0);
    this.clearSelectedFoodIds();
    this.clearBuyNowItem();
  }

  // Lấy món "Thanh toán ngay" (độc lập với giỏ hàng)
  getBuyNowItem(): CartItem | null {
    try {
      const raw = sessionStorage.getItem(this.buyNowItemKey);
      if (!raw) return null;
      const item = JSON.parse(raw) as CartItem;
      if (
        !item ||
        !Number.isInteger(item.foodId) ||
        item.foodId <= 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99 ||
        typeof item.price !== 'number'
      ) {
        return null;
      }
      return {
        ...item,
        subtotal: item.price * item.quantity
      };
    } catch {
      return null;
    }
  }

  // Lưu món "Thanh toán ngay"
  setBuyNowItem(item: CartItem): void {
    sessionStorage.setItem(
      this.buyNowItemKey,
      JSON.stringify({
        ...item,
        subtotal: item.price * item.quantity
      })
    );
  }

  // Xóa món "Thanh toán ngay"
  clearBuyNowItem(): void {
    sessionStorage.removeItem(this.buyNowItemKey);
  }

  // Lấy danh sách foodId đã tích chọn để thanh toán
  getSelectedFoodIds(): number[] {
    try {
      const raw = sessionStorage.getItem(this.selectedFoodIdsKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((id): id is number => Number.isInteger(id) && id > 0);
    } catch {
      return [];
    }
  }

  // Lưu danh sách foodId đã tích chọn
  setSelectedFoodIds(foodIds: number[]): void {
    const unique = Array.from(
      new Set(foodIds.filter((id) => Number.isInteger(id) && id > 0))
    );
    if (unique.length === 0) {
      sessionStorage.removeItem(this.selectedFoodIdsKey);
      return;
    }
    sessionStorage.setItem(this.selectedFoodIdsKey, JSON.stringify(unique));
  }

  // Xóa danh sách món đã chọn
  clearSelectedFoodIds(): void {
    sessionStorage.removeItem(this.selectedFoodIdsKey);
  }

  // 1. Lấy danh sách giỏ hàng
  getCart(): Observable<CartResult> {
    return this.http.get<CartResult>(
      this.apiUrl,
      { headers: this.getHeaders() }
    );
  }

  // 2. Thêm món vào giỏ hàng
  add(foodId: number, quantity: number = 1): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/items`,
      { foodId, quantity },
      { headers: this.getHeaders() }
    ).pipe(
      tap(() => this.refreshCartCount())
    );
  }

  // 3. Cập nhật số lượng món
  updateQuantity(foodId: number, quantity: number): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/items/${foodId}`,
      { quantity },
      { headers: this.getHeaders() }
    ).pipe(
      tap(() => this.refreshCartCount())
    );
  }

  // 4. Xóa món khỏi giỏ hàng
  remove(foodId: number): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/items/${foodId}`,
      { headers: this.getHeaders() }
    ).pipe(
      tap(() => this.refreshCartCount())
    );
  }

  // 5. Xóa nhiều món khỏi giỏ hàng
  removeMany(foodIds: number[]): Observable<any> {
    const unique = Array.from(
      new Set(foodIds.filter((id) => Number.isInteger(id) && id > 0))
    );
    if (unique.length === 0) {
      return of([]);
    }

    return forkJoin(
      unique.map((foodId) =>
        this.http.delete(`${this.apiUrl}/items/${foodId}`, {
          headers: this.getHeaders()
        })
      )
    ).pipe(
      tap(() => this.refreshCartCount())
    );
  }
}
