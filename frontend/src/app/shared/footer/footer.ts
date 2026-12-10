import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PageNavigationService } from '../../core/services/page-navigation.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css'
})
export class Footer {
  private readonly router = inject(Router);
  private readonly pageNav = inject(PageNavigationService);

  currentYear = new Date().getFullYear();

  navigateTo(event: Event, path: string): void {
    event.preventDefault();
    this.pageNav.navigate(this.router, path);
  }
}
