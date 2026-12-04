
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface OrderList {
  orderId: number;
  orderDate: string;
  deliveryDate: string | null;
  status: string;
  receiverName: string | null;
  total: number;

  // Thông tin món ăn hiển thị trong danh sách đơn hàng
  firstFoodName: string | null;
  firstFoodImage: string | null;
  itemCount: number;
}

export interface OrderItem {
  foodId: number;
  foodName: string;
  image: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderDetail {
  orderId: number;
  orderDate: string;
  deliveryDate: string | null;
  status: string;
  receiverName: string | null;
  receiverPhone: string | null;
  deliveryAddress: string | null;
  total: number;
  items: OrderItem[];
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private apiUrl = 'http://localhost:7008/api/Order';

  private getHeaders(): HttpHeaders {
    const token = this.auth.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Lấy danh sách đơn hàng của người dùng đang đăng nhập
  getOrders(): Observable<OrderList[]> {
    return this.http.get<OrderList[]>(
      this.apiUrl,
      { headers: this.getHeaders() }
    );
  }

  // Lấy chi tiết một đơn hàng
  getOrderDetail(orderId: number): Observable<OrderDetail> {
    return this.http.get<OrderDetail>(
      `${this.apiUrl}/${orderId}`,
      { headers: this.getHeaders() }
    );
  }

  // Cập nhật trạng thái đơn hàng (dành cho Admin)
  updateOrderStatus(
    orderId: number,
    status: string
  ): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/${orderId}/status`,
      { status },
      { headers: this.getHeaders() }
    );
  }

  // Khách hàng hủy đơn khi đang xử lý
  cancelOrder(
    orderId: number
  ): Observable<{ message: string; status: string }> {
    return this.http.put<{ message: string; status: string }>(
      `${this.apiUrl}/${orderId}/cancel`,
      {},
      { headers: this.getHeaders() }
    );
  }
}
