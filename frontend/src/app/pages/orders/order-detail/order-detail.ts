
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';

import {
  OrderService,
  OrderDetail as Order
} from '../../../core/services/order.service';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.css'
})
export class OrderDetailComponent implements OnInit {
  private orderService = inject(OrderService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  order: Order | null = null;

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    const orderId = Number(this.route.snapshot.paramMap.get('id'));

    if (!orderId || orderId <= 0) {
      this.errorMessage = 'Mã đơn hàng không hợp lệ.';
      return;
    }

    this.loadOrderDetail(orderId);
  }

  // Lấy thông tin chi tiết đơn hàng
  loadOrderDetail(orderId: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.orderService.getOrderDetail(orderId).subscribe({
      next: result => {
        this.order = result;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => {
        this.loading = false;

        if (error.status === 401) {
          this.errorMessage =
            'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        } else if (error.status === 404) {
          this.errorMessage =
            'Không tìm thấy đơn hàng hoặc bạn không có quyền xem đơn hàng này.';
        } else {
          this.errorMessage =
            'Không thể tải chi tiết đơn hàng. Vui lòng thử lại.';
        }

        this.cdr.markForCheck();
      }
    });

    this.cdr.markForCheck();
  }
}
