import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PageNavigationService {
  readonly isNavigating = signal(false);
  readonly homeReload$ = new Subject<void>();

  private loadTimer: ReturnType<typeof setTimeout> | null = null;

  startLoadingBar(durationMs: number = 400): void {
    if (this.loadTimer) {
      clearTimeout(this.loadTimer);
    }

    this.isNavigating.set(true);
    this.loadTimer = setTimeout(() => {
      this.isNavigating.set(false);
      this.loadTimer = null;
    }, durationMs);
  }

  scrollToTop(smooth: boolean = true): void {
    window.scrollTo({
      top: 0,
      behavior: smooth ? 'smooth' : 'auto'
    });
  }

  goHome(router: Router): void {
    this.scrollToTop(true);
    this.startLoadingBar(450);

    const currentPath = router.url.split('?')[0].split('#')[0];
    if (currentPath === '/' || currentPath === '') {
      this.homeReload$.next();
      return;
    }

    router.navigate(['/']);
  }

  navigate(router: Router, path: string): void {
    if (path === '/') {
      this.goHome(router);
      return;
    }

    this.scrollToTop(true);
    this.startLoadingBar(380);
    router.navigate([path]);
  }
}
