import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  readonly message = signal('');
  readonly type = signal<'success' | 'error'>('success');
  readonly showCartLink = signal(false);

  private timer: ReturnType<typeof setTimeout> | null = null;

  showSuccess(message: string, showCartLink: boolean = true, durationMs: number = 3500): void {
    this.show(message, 'success', showCartLink, durationMs);
  }

  showError(message: string, durationMs: number = 3500): void {
    this.show(message, 'error', false, durationMs);
  }

  dismiss(): void {
    this.message.set('');
    this.showCartLink.set(false);
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private show(
    message: string,
    type: 'success' | 'error',
    showCartLink: boolean,
    durationMs: number
  ): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }

    this.message.set(message);
    this.type.set(type);
    this.showCartLink.set(showCartLink);

    this.timer = setTimeout(() => {
      this.message.set('');
      this.showCartLink.set(false);
      this.timer = null;
    }, durationMs);
  }
}
