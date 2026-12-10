
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface Food {
  foodId: number;
  foodName: string;
  price: number;
  originalPrice: number | null;
  description: string;
  imageUrl: string;
  categoryId: number;
  categoryName: string;
}

export interface Category { categoryId: number; categoryName: string; }
export interface MenuResult { items: Food[]; totalCount: number; page: number; pageSize: number; }
export interface MenuQuery { searchInDescription?: boolean; keyword: string; categoryId: string; priceRange: string; sort: string; page: number; }
export interface FoodComment {
  commentId: number;
  customerName: string;
  content: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class FoodService {
  private readonly apiUrl = 'http://localhost:7008/api/Food';

  constructor(private http: HttpClient, private auth: AuthService) {}

  getSuggestions(keyword: string, categoryId: string = ''): Observable<Food[]> {
    let params = new HttpParams().set('keyword', keyword);
    if (categoryId) {
      params = params.set('categoryId', categoryId);
    }
    return this.http.get<Food[]>(`${this.apiUrl}/suggestions`, { params });
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>('http://localhost:7008/api/Category');
  }

  getMenu(query: MenuQuery): Observable<MenuResult> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== '') params = params.set(key, value);
    }
    return this.http.get<MenuResult>(`${this.apiUrl}/menu`, { params });
  }

  getAllFoods(): Observable<Food[]> {
    return this.http.get<Food[]>(this.apiUrl);
  }

  getDeals(): Observable<Food[]> {
    return this.http.get<Food[]>(`${this.apiUrl}/deals`);
  }

  getFoodById(id: number): Observable<Food> {
    return this.http.get<Food>(`${this.apiUrl}/${id}`);
  }

  getComments(foodId: number): Observable<FoodComment[]> {
    return this.http.get<FoodComment[]>(`${this.apiUrl}/${foodId}/comments`);
  }

  addComment(foodId: number, content: string): Observable<FoodComment> {
    const token = this.auth.getToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
    return this.http.post<FoodComment>(
      `${this.apiUrl}/${foodId}/comments`,
      { content },
      { headers }
    );
  }
}
