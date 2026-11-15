
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'menu', loadComponent: () => import('./pages/menu/menu').then(m => m.Menu), title: 'Thực đơn - TFood' },
  { path: 'search', loadComponent: () => import('./pages/search/search').then(m => m.Search), data: { search: true }, title: 'Tìm kiếm - TFood' },
  { path: 'deals', loadComponent: () => import('./pages/deals/deals').then(m => m.Deals), title: 'Khuyến mãi - TFood' },
  // Trang chủ
  {
    path: '',
    title: 'Trang chủ - TFood',
    loadComponent: () =>
      import('./pages/home/home').then((m) => m.Home)
  },

  // Trang đăng nhập
  {
    path: 'login',
    title: 'Đăng nhập - TFood',
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login)
  },

  // Trang đăng ký
  {
    path: 'register',
    title: 'Đăng ký - TFood',
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.Register)
  },

  // Trang quên mật khẩu
  {
    path: 'forgot-password',
    title: 'Quên mật khẩu - TFood',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password')
        .then((m) => m.ForgotPassword)
  },

  {
  path: 'food/:id',
  title: 'Chi tiết món ăn - TFood',
  loadComponent: () =>
    import('./pages/food-detail/food-detail').then(m => m.FoodDetail)
  },

  {
  path: 'food/:id',
  title: 'Chi tiết món ăn - TFood',
  loadComponent: () =>
    import('./pages/food-detail/food-detail').then(m => m.FoodDetail)
  },

  // Đường dẫn không tồn tại
  {
    path: '**',
    redirectTo: ''
  }
];
