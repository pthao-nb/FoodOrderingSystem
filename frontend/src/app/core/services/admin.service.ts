import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { Food } from './food.service';

export interface AdminDashboard {
  foodCount: number;
  orderCount: number;
  customerCount: number;
  commentCount: number;
  ordersByStatus: { status: string; count: number }[];
}

export interface AdminFoodWrite {
  foodName: string;
  price: number;
  originalPrice: number | null;
  description: string;
  imageUrl: string;
  categoryId: number;
  imageFile?: File | null;
}

export interface AdminOrder {
  orderId: number;
  customerName: string;
  receiverName: string | null;
  orderDate: string;
  deliveryDate: string | null;
  status: string;
  total: number;
  itemCount: number;
}

export interface AdminOrderDetail extends AdminOrder {
  customerEmail: string | null;
  customerPhone: string | null;
  receiverPhone: string | null;
  deliveryAddress: string | null;
  items: {
    foodId: number;
    foodName: string;
    imageUrl: string | null;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
}

export interface AdminUser {
  userId: number;
  fullName: string;
  account: string;
  email: string | null;
  phone: string | null;
  role: string;
  orderCount: number;
}

export interface AdminUserUpdate {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  newPassword: string;
}

export interface AdminComment {
  commentId: number;
  customerName: string;
  foodName: string;
  content: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiBaseUrl = 'http://localhost:7008/api';
  private readonly apiUrl = `${this.apiBaseUrl}/Admin`;

  getDashboard(): Observable<AdminDashboard> {
    return this.http.get<AdminDashboard>(`${this.apiUrl}/dashboard`, {
      headers: this.headers()
    });
  }

  getFoods(): Observable<Food[]> {
    return this.http.get<Food[]>(`${this.apiUrl}/foods`, {
      headers: this.headers()
    });
  }

  saveFood(food: AdminFoodWrite, id: number | null): Observable<Food> {
    const body = new FormData();
    body.append('foodName', food.foodName);
    body.append('price', String(food.price));
    if (food.originalPrice !== null) {
      body.append('originalPrice', String(food.originalPrice));
    }
    body.append('description', food.description);
    body.append('imageUrl', food.imageUrl);
    body.append('categoryId', String(food.categoryId));

    if (food.imageFile) {
      body.append('imageFile', food.imageFile);
    }

    const url = id === null ? `${this.apiUrl}/foods` : `${this.apiUrl}/foods/${id}`;
    return id === null
      ? this.http.post<Food>(url, body, { headers: this.headers() })
      : this.http.put<Food>(url, body, { headers: this.headers() });
  }

  deleteFood(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/foods/${id}`, {
      headers: this.headers()
    });
  }

  getOrders(): Observable<AdminOrder[]> {
    return this.http.get<AdminOrder[]>(`${this.apiUrl}/orders`, {
      headers: this.headers()
    });
  }

  getOrderDetail(id: number): Observable<AdminOrderDetail> {
    return this.http.get<AdminOrderDetail>(`${this.apiUrl}/orders/${id}`, {
      headers: this.headers()
    });
  }

  updateOrderStatus(id: number, status: string): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      `${this.apiBaseUrl}/Order/${id}/status`,
      { status },
      { headers: this.headers() }
    );
  }

  getUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.apiUrl}/users`, {
      headers: this.headers()
    });
  }

  updateUser(id: number, user: AdminUserUpdate): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/users/${id}`,
      user,
      { headers: this.headers() }
    );
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/users/${id}`, {
      headers: this.headers()
    });
  }

  getComments(): Observable<AdminComment[]> {
    return this.http.get<AdminComment[]>(`${this.apiUrl}/comments`, {
      headers: this.headers()
    });
  }

  deleteComment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/comments/${id}`, {
      headers: this.headers()
    });
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`
    });
  }
}
