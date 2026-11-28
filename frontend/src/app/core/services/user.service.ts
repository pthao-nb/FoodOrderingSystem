import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface UserProfile {
  uid: number;
  hoten: string;
  taikhoan: string;
  email: string | null;
  dienthoaiKH: string | null;
  diachiKH: string | null;
  ngaysinh: string | null;
}

export interface UpdateUserProfile {
  hoten: string;
  email: string | null;
  dienthoaiKH: string | null;
  diachiKH: string | null;
  ngaysinh: string | null;
}

export interface ChangePassword {
  matKhauHienTai: string;
  matKhauMoi: string;
  xacNhanMatKhau: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = 'http://localhost:7008/api/User';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Lấy hồ sơ người dùng
  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(
      `${this.apiUrl}/profile`,
      { headers: this.getHeaders() }
    );
  }

  // Cập nhật hồ sơ người dùng
  updateProfile(data: UpdateUserProfile): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/profile`,
      data,
      { headers: this.getHeaders() }
    );
  }

  // Đổi mật khẩu người dùng
  changePassword(data: ChangePassword): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/change-password`,
      data,
      { headers: this.getHeaders() }
    );
  }
}