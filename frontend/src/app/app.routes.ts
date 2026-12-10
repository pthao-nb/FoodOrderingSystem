import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: 'admin/orders/:id',
    canActivate: [adminGuard],
    title: 'Chi tiết đơn hàng - Quản trị',
    loadComponent: () =>
      import('./pages/admin/admin').then(m => m.Admin)
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    title: 'Quản trị - TFood',
    loadComponent: () =>
      import('./pages/admin/admin').then(m => m.Admin)
  },
  {
    path: 'menu',
    loadComponent: () => import('./pages/menu/menu').then(m => m.Menu),
    title: 'Thực đơn - TFood'
  },
  {
    path: 'search',
    loadComponent: () => import('./pages/search/search').then(m => m.Search),
    data: { search: true },
    title: 'Tìm kiếm - TFood'
  },
  {
    path: 'deals',
    loadComponent: () => import('./pages/deals/deals').then(m => m.Deals),
    title: 'Khuyến mãi - TFood'
  },
  {
    path: 'contact',
    loadComponent: () => import('./pages/contact/contact').then(m => m.Contact),
    title: 'Liên hệ - TFood'
  },
  {
    path: 'cart',
    title: 'Giỏ hàng - TFood',
    loadComponent: () =>
      import('./pages/cart/cart').then(m => m.CartComponent)
  },
  {
  path: 'checkout',
  title: 'Thanh toán - TFood',
  loadComponent: () =>
    import('./pages/checkout/checkout').then(m => m.Checkout)
  },
  {
    path: '',
    title: 'Trang chủ - TFood',
    loadComponent: () =>
      import('./pages/home/home').then(m => m.Home)
  },
  {
    path: 'login',
    title: 'Đăng nhập - TFood',
    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: 'register',
    title: 'Đăng ký - TFood',
    loadComponent: () =>
      import('./features/auth/register/register').then(m => m.Register)
  },
  {
    path: 'forgot-password',
    title: 'Quên mật khẩu - TFood',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password')
        .then(m => m.ForgotPassword)
  },
  {
    path: 'food/:id',
    title: 'Chi tiết món ăn - TFood',
    loadComponent: () =>
      import('./pages/food-detail/food-detail').then(m => m.FoodDetail)
  },
  {
    path: 'orders',
    title: 'Đơn hàng của tôi - TFood',
    loadComponent: () =>
      import('./pages/orders/order-list/order-list')
        .then(m => m.OrderList)
  },
  {
    path: 'orders/:id',
    title: 'Chi tiết đơn hàng - TFood',
    loadComponent: () =>
      import('./pages/orders/order-detail/order-detail')
        .then(m => m.OrderDetailComponent)
  },
  {
    path: 'profile',
    title: 'Thông tin tài khoản - TFood',
    loadComponent: () =>
      import('./pages/profile/profile').then(m => m.Profile)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
