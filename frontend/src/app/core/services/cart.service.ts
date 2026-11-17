
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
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
}
