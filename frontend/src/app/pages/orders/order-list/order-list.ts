
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import {
  OrderService,
  OrderList as Order
} from '../../../core/services/order.service';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './order-list.html',
  styleUrl: './order-list.css'
})
export class OrderList implements OnInit {
  private orderService = inject(OrderService);
  private cdr = inject(ChangeDetectorRef);

  orders: Order[] = [];

  // Trạng thái bộ lọc hiện tại
  selectedStatus = 'Tất cả';

  loading = false;
  errorMessage = '';

  // Danh sách đơn hàng sau khi lọc
  get filteredOrders(): Order[] {
    if (this.selectedStatus === 'Tất cả') {
      return this.orders;
    }

    return this.orders.filter(
      order => order.status === this.selectedStatus
    );
  }

  // Số lượng đơn theo từng trạng thái
  getOrderCount(status: string): number {
    if (status === 'Tất cả') {
      return this.orders.length;
    }

    return this.orders.filter(
      order => order.status === status
    ).length;
  }

  // Chọn trạng thái cần lọc
  filterOrders(status: string): void {
    this.selectedStatus = status;
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  // Lấy danh sách đơn hàng
  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';

    this.cdr.markForCheck();

    this.orderService.getOrders().subscribe({
      next: result => {
        this.orders = result;
        this.loading = false;

        this.cdr.markForCheck();
      },
      error: error => {
        this.loading = false;

        if (error.status === 401) {
          this.errorMessage =
            'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        } else {
          this.errorMessage =
            'Không thể tải danh sách đơn hàng. Vui lòng thử lại.';
        }

        this.cdr.markForCheck();
      }
    });
  }
}
