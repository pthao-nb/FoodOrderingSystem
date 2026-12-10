import { FoodSearch } from '../components/food-search/food-search';
import { Component, inject } from '@angular/core';
import { CartService } from '../../core/services/cart.service';
import { PageNavigationService } from '../../core/services/page-navigation.service';
import {
  Router,
  RouterLink,
  NavigationEnd
} from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, FoodSearch],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  cartService = inject(CartService);
  private pageNav = inject(PageNavigationService);
  mobileMenuOpen = false;
  accountMenuOpen = false;

  isLoggedIn = false;
  userName = '';
  userRole = '';

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    this.updateAuthState();

    // Cập nhật Header khi chuyển trang
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateAuthState();
      });
  }

  // Lấy thông tin người dùng đã đăng nhập
  updateAuthState(): void {
    const user = this.authService.getCurrentUser();
    this.isLoggedIn = this.authService.isLoggedIn();

    this.userName = user?.hoten || '';
    this.userRole = user?.role || '';

    if (this.isLoggedIn) {
      this.cartService.refreshCartCount();
    } else {
      this.cartService.clearCartCount();
    }
  }

  goHome(event?: Event): void {
    event?.preventDefault();
    this.closeMobileMenu();
    this.pageNav.goHome(this.router);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }

  toggleAccountMenu(): void {
    this.accountMenuOpen = !this.accountMenuOpen;
  }

  logout(): void {
    this.authService.logout();

    // Xóa số lượng giỏ hàng trên Header ngay khi đăng xuất
    this.cartService.clearCartCount();

    this.isLoggedIn = false;
    this.userName = '';
    this.userRole = '';
    this.accountMenuOpen = false;
    this.mobileMenuOpen = false;

    this.router.navigate(['/']);
  }
}
