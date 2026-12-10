
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface CheckoutInfo {
  hoten: string | null;
  phone: string | null;
  address: string | null;
}

export interface CreateOrderResult {
  orderId: number;
  total: number;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class CheckoutService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private apiUrl = 'http://localhost:7008/api/Order';

  private getHeaders(): HttpHeaders {
    const token = this.auth.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  getCheckoutInfo(): Observable<CheckoutInfo> {
    return this.http.get<CheckoutInfo>(
      `${this.apiUrl}/checkout-info`,
      { headers: this.getHeaders() }
    );
  }

  createOrder(
    receiverName: string,
    phone: string,
    address: string,
    options: {
      foodIds?: number[];
      buyNowItem?: { foodId: number; quantity: number };
    }
  ): Observable<CreateOrderResult> {
    return this.http.post<CreateOrderResult>(
      this.apiUrl,
      {
        receiverName,
        phone,
        address,
        foodIds: options.foodIds,
        buyNowItem: options.buyNowItem
      },
      { headers: this.getHeaders() }
    );
  }
}
