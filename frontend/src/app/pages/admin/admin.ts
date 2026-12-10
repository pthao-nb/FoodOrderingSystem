import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  AdminComment,
  AdminDashboard,
  AdminFoodWrite,
  AdminOrder,
  AdminOrderDetail,
  AdminService,
  AdminUser,
  AdminUserUpdate
} from '../../core/services/admin.service';
import { Category, Food, FoodService } from '../../core/services/food.service';

type AdminSection = 'dashboard' | 'foods' | 'orders' | 'users' | 'comments';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly adminService = inject(AdminService);
  private readonly foodService = inject(FoodService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly currentUserId = this.authService.getCurrentUser()?.uid;

  readonly statuses = ['Đang xử lý', 'Đang giao', 'Đã giao', 'Đã hủy'];
  readonly sections: { id: AdminSection; label: string; iconClass: string }[] = [
    { id: 'dashboard', label: 'Dashboard', iconClass: 'fa-solid fa-gauge-high' },
    { id: 'foods', label: 'Quản lý món ăn', iconClass: 'fa-solid fa-utensils' },
    { id: 'orders', label: 'Quản lý đơn hàng', iconClass: 'fa-solid fa-receipt' },
    { id: 'users', label: 'Quản lý người dùng', iconClass: 'fa-solid fa-users' },
    { id: 'comments', label: 'Quản lý bình luận', iconClass: 'fa-solid fa-comments' }
  ];

  section: AdminSection = 'dashboard';
  dashboard: AdminDashboard | null = null;
  categories: Category[] = [];
  foods: Food[] = [];
  orders: AdminOrder[] = [];
  users: AdminUser[] = [];
  comments: AdminComment[] = [];
  selectedOrder: AdminOrderDetail | null = null;
  orderDetailPage = false;
  orderStatusDraft: Record<number, string> = {};

  foodForm: AdminFoodWrite = this.emptyFoodForm();
  editingFoodId: number | null = null;
  selectedImage: File | null = null;
  savingFood = false;
  editingUserId: number | null = null;
  editingUserAccount = '';
  userForm: AdminUserUpdate = this.emptyUserForm();
  savingUser = false;
  loading = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    const orderId = this.route.snapshot.paramMap.get('id');
    this.orderDetailPage = orderId !== null;

    if (orderId !== null) {
      this.section = 'orders';
      const parsedId = Number(orderId);
      if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
        this.errorMessage = 'Mã đơn hàng không hợp lệ.';
      } else {
        this.loadOrderDetail(parsedId);
      }
      return;
    }

    const requestedSection = this.route.snapshot.queryParamMap.get('section');
    this.section = this.sections.find(item => item.id === requestedSection)?.id
      ?? 'dashboard';
    this.loadSection(this.section);
    this.foodService.getCategories().subscribe({
      next: categories => {
        this.categories = categories;
        if (!this.foodForm.categoryId && categories.length) {
          this.foodForm.categoryId = categories[0].categoryId;
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Không thể tải danh sách loại món ăn.';
        this.cdr.markForCheck();
      }
    });
  }

  selectSection(section: AdminSection): void {
    this.section = section;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.orderDetailPage) {
      this.router.navigate(['/admin'], { queryParams: { section } });
      return;
    }

    this.loadSection(section);
  }

  private loadSection(section: AdminSection): void {
    switch (section) {
      case 'dashboard':
        this.loadDashboard();
        break;
      case 'foods':
        this.loadFoods();
        break;
      case 'orders':
        this.loadOrders();
        break;
      case 'users':
        this.loadUsers();
        break;
      case 'comments':
        this.loadComments();
        break;
    }
  }

  loadDashboard(): void {
    this.loading = true;
    this.adminService.getDashboard().subscribe({
      next: result => {
        this.dashboard = result;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể tải Dashboard.')
    });
  }

  loadFoods(): void {
    this.loading = true;
    this.adminService.getFoods().subscribe({
      next: result => {
        this.foods = result;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể tải danh sách món ăn.')
    });
  }

  startAddFood(): void {
    this.editingFoodId = null;
    this.foodForm = this.emptyFoodForm();
    if (this.categories.length) {
      this.foodForm.categoryId = this.categories[0].categoryId;
    }
    this.selectedImage = null;
    this.errorMessage = '';
  }

  startEditFood(food: Food): void {
    this.editingFoodId = food.foodId;
    this.foodForm = {
      foodName: food.foodName,
      price: food.price,
      originalPrice: food.originalPrice,
      description: food.description || '',
      imageUrl: food.imageUrl || '',
      categoryId: food.categoryId
    };
    this.selectedImage = null;
    this.errorMessage = '';
  }

  onImageSelected(event: Event): void {
    this.errorMessage = '';
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    if (!file) {
      this.selectedImage = null;
      this.foodForm.imageFile = null;
      return;
    }

    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = allowedExtensions.some(ext => lowerName.endsWith(ext));
    if (!hasValidExt) {
      this.errorMessage = 'Chỉ chấp nhận ảnh định dạng JPG, PNG hoặc WebP.';
      input.value = '';
      this.selectedImage = null;
      this.foodForm.imageFile = null;
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage = 'Dung lượng ảnh không được vượt quá 5 MB.';
      input.value = '';
      this.selectedImage = null;
      this.foodForm.imageFile = null;
      return;
    }

    this.selectedImage = file;
    this.foodForm.imageFile = file;
  }

  saveFood(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const foodName = this.foodForm.foodName.trim();
    const description = this.foodForm.description.trim();

    if (!foodName || this.foodForm.price <= 0 ||
        !this.foodForm.categoryId) {
      this.errorMessage = 'Vui lòng nhập tên, giá bán hợp lệ và loại món ăn.';
      return;
    }

    if (foodName.length > 100) {
      this.errorMessage = 'Tên món ăn tối đa 100 ký tự.';
      return;
    }

    if (description.length > 500) {
      this.errorMessage = 'Mô tả món ăn tối đa 500 ký tự.';
      return;
    }

    const rawOriginal = this.foodForm.originalPrice;
    const hasOriginal = rawOriginal !== null && rawOriginal !== undefined &&
      String(rawOriginal).trim() !== '';
    const originalPrice = hasOriginal ? Number(rawOriginal) : null;

    if (originalPrice !== null && (Number.isNaN(originalPrice) || originalPrice < 0)) {
      this.errorMessage = 'Giá gốc không hợp lệ.';
      return;
    }

    if (originalPrice !== null && originalPrice > 0 &&
        this.foodForm.price > originalPrice) {
      this.errorMessage =
        'Giá gốc phải lớn hơn hoặc bằng giá bán (hoặc để trống nếu không giảm giá).';
      return;
    }

    this.savingFood = true;
    const id = this.editingFoodId;
    const request = {
      ...this.foodForm,
      originalPrice,
      foodName: this.foodForm.foodName.trim(),
      description: this.foodForm.description.trim(),
      imageUrl: this.foodForm.imageUrl.trim()
    };

    this.adminService.saveFood(request, id).subscribe({
      next: () => {
        this.savingFood = false;
        this.successMessage = id === null
          ? 'Đã thêm món ăn.'
          : 'Đã cập nhật món ăn.';
        this.startAddFood();
        this.loadFoods();
        this.loadDashboard();
        this.cdr.markForCheck();
      },
      error: error => {
        this.savingFood = false;
        this.fail(error, 'Không thể lưu món ăn.');
      }
    });
  }

  deleteFood(food: Food): void {
    if (!confirm(`Bạn có chắc muốn xóa "${food.foodName}"?`)) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.adminService.deleteFood(food.foodId).subscribe({
      next: () => {
        this.successMessage = 'Đã xóa món ăn.';
        this.loadFoods();
        this.loadDashboard();
        this.cdr.markForCheck();
      },
      error: error => this.fail(
        error,
        'Không thể xóa món ăn. Món có trong lịch sử đơn hàng sẽ được giữ lại.'
      )
    });
  }

  loadOrders(): void {
    this.loading = true;
    this.selectedOrder = null;
    this.adminService.getOrders().subscribe({
      next: result => {
        this.orders = result;
        this.orderStatusDraft = Object.fromEntries(
          result.map(order => [order.orderId, order.status])
        );
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể tải danh sách đơn hàng.')
    });
  }

  viewOrder(order: AdminOrder): void {
    this.router.navigate(['/admin/orders', order.orderId]);
  }

  private loadOrderDetail(id: number): void {
    this.loading = true;
    this.adminService.getOrderDetail(id).subscribe({
      next: result => {
        this.selectedOrder = result;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể tải chi tiết đơn hàng.')
    });
  }

  backToOrders(): void {
    this.router.navigate(['/admin'], { queryParams: { section: 'orders' } });
  }

  updateOrderStatus(order: AdminOrder): void {
    const status = this.orderStatusDraft[order.orderId];
    if (!this.statuses.includes(status) || status === order.status) return;

    this.adminService.updateOrderStatus(order.orderId, status).subscribe({
      next: () => {
        order.status = status;
        this.successMessage = `Đã cập nhật trạng thái đơn #${order.orderId}.`;
        if (this.selectedOrder?.orderId === order.orderId) {
          this.selectedOrder.status = status;
        }
        this.loadDashboard();
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể cập nhật trạng thái đơn hàng.')
    });
  }

  loadUsers(): void {
    this.loading = true;
    this.adminService.getUsers().subscribe({
      next: result => {
        this.users = result;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể tải danh sách người dùng.')
    });
  }

  startEditUser(user: AdminUser): void {
    this.editingUserId = user.userId;
    this.editingUserAccount = user.account;
    this.userForm = {
      fullName: user.fullName,
      email: user.email || '',
      phone: user.phone || '',
      role: user.role,
      newPassword: ''
    };
    this.errorMessage = '';
  }

  get userEmailError(): string {
    const val = this.userForm.email.trim();
    if (!val) return '';
    return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)
      ? 'Email không đúng định dạng.'
      : '';
  }

  get userPhoneError(): string {
    const val = this.userForm.phone.trim();
    if (!val) return '';
    return !/^[0-9]{9,15}$/.test(val)
      ? 'Số điện thoại chỉ gồm 9 đến 15 chữ số.'
      : '';
  }

  get userNewPasswordError(): string {
    const val = this.userForm.newPassword;
    if (!val) return '';
    if (val.length < 6 || val.length > 72) {
      return 'Mật khẩu mới phải có từ 6 đến 72 ký tự.';
    }
    return '';
  }

  saveUser(): void {
    this.errorMessage = '';
    if (this.editingUserId === null) return;

    const fullName = this.userForm.fullName.trim();
    if (!fullName || fullName.length > 100) {
      this.errorMessage = 'Họ tên không được để trống và tối đa 100 ký tự.';
      return;
    }

    if (this.userEmailError) {
      this.errorMessage = this.userEmailError;
      return;
    }

    if (this.userPhoneError) {
      this.errorMessage = this.userPhoneError;
      return;
    }

    if (this.userNewPasswordError) {
      this.errorMessage = this.userNewPasswordError;
      return;
    }

    this.savingUser = true;
    const id = this.editingUserId;
    this.adminService.updateUser(id, {
      ...this.userForm,
      fullName: this.userForm.fullName.trim(),
      email: this.userForm.email.trim(),
      phone: this.userForm.phone.trim()
    }).subscribe({
      next: () => {
        this.savingUser = false;
        this.editingUserId = null;
        this.editingUserAccount = '';
        this.successMessage = 'Đã cập nhật người dùng.';
        this.loadUsers();
        this.cdr.markForCheck();
      },
      error: error => {
        this.savingUser = false;
        this.fail(error, 'Không thể cập nhật người dùng.')
      }
    });
  }

  deleteUser(user: AdminUser): void {
    if (user.userId === this.currentUserId) {
      this.errorMessage = 'Không thể xóa tài khoản đang đăng nhập.';
      return;
    }
    if (user.orderCount > 0) {
      this.errorMessage = 'Không thể xóa người dùng đã có lịch sử đơn hàng.';
      return;
    }
    if (!confirm(`Xóa người dùng "${user.fullName}"? Bình luận của người dùng này cũng sẽ bị xóa.`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.adminService.deleteUser(user.userId).subscribe({
      next: () => {
        this.successMessage = `Đã xóa người dùng "${user.fullName}".`;
        this.loadUsers();
        this.loadDashboard();
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể xóa người dùng.')
    });
  }

  cancelEditUser(): void {
    this.editingUserId = null;
    this.editingUserAccount = '';
    this.userForm = this.emptyUserForm();
  }

  loadComments(): void {
    this.loading = true;
    this.adminService.getComments().subscribe({
      next: result => {
        this.comments = result;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể tải danh sách bình luận.')
    });
  }

  deleteComment(comment: AdminComment): void {
    if (!confirm(`Xóa bình luận của "${comment.customerName}"?`)) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.adminService.deleteComment(comment.commentId).subscribe({
      next: () => {
        this.successMessage = 'Đã xóa bình luận.';
        this.loadComments();
        this.loadDashboard();
        this.cdr.markForCheck();
      },
      error: error => this.fail(error, 'Không thể xóa bình luận.')
    });
  }

  statusGradient(): string {
    const orders = this.dashboard?.ordersByStatus ?? [];
    const total = orders.reduce((sum, item) => sum + item.count, 0);
    if (!total) return 'conic-gradient(#e5e7eb 0deg 360deg)';

    let start = 0;
    const segments = orders.map(item => {
      const end = start + item.count / total * 360;
      const segment = `${this.statusColor(item.status)} ${start}deg ${end}deg`;
      start = end;
      return segment;
    });

    return `conic-gradient(${segments.join(', ')})`;
  }

  statusColor(status: string): string {
    switch (status) {
      case 'Đã giao': return '#4f46e5';
      case 'Đã hủy': return '#6366f1';
      case 'Đang giao': return '#10b981';
      case 'Đang xử lý': return '#ef4444';
      default: return '#64748b';
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  imageUrl(value: string | null | undefined): string {
    if (!value) return '/assets/img/food-placeholder.svg';
    if (/^https?:\/\//i.test(value)) return value;
    return value.startsWith('/') ? value : `/${value}`;
  }

  formatPrice(value: number): string {
    return new Intl.NumberFormat('vi-VN').format(value) + ' đ';
  }

  private fail(error: HttpErrorResponse, fallback: string): void {
    this.loading = false;
    this.errorMessage = error.error?.message || fallback;
    this.cdr.markForCheck();
  }

  private emptyFoodForm(): AdminFoodWrite {
    return {
      foodName: '',
      price: 0,
      originalPrice: null,
      description: '',
      imageUrl: '',
      categoryId: 0,
      imageFile: null
    };
  }

  private emptyUserForm(): AdminUserUpdate {
    return {
      fullName: '',
      email: '',
      phone: '',
      role: 'khach',
      newPassword: ''
    };
  }
}
