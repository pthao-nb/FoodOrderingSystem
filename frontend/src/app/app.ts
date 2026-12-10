import { Component, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { PageNavigationService } from './core/services/page-navigation.service';
import { ToastService } from './core/services/toast.service';
import { QuickOrderService } from './core/services/quick-order.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly router = inject(Router);
  readonly pageNav = inject(PageNavigationService);
  readonly toast = inject(ToastService);
  readonly quickOrder = inject(QuickOrderService);
  readonly isAdminRoute = signal(this.router.url.startsWith('/admin'));

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.quickOrder.close();
  }

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(event => {
        this.isAdminRoute.set(event.urlAfterRedirects.startsWith('/admin'));
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
  }
}