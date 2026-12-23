import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (auth.user(); as user) {
      <header class="topbar no-print">
        <a class="brand" routerLink="/dashboard">StockBill</a>
        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/invoices" routerLinkActive="active">Invoices</a>
          <a routerLink="/products" routerLinkActive="active">Products</a>
          <a routerLink="/customers" routerLinkActive="active">Customers</a>
          @if (auth.isAdmin()) {
            <a routerLink="/reports" routerLinkActive="active">GST report</a>
          }
        </nav>
        <span class="who">{{ user.name }} <span class="badge">{{ user.role }}</span></span>
        <button class="btn ghost" (click)="auth.logout()">Sign out</button>
      </header>
    }
    <main [class.with-topbar]="auth.isLoggedIn()"><router-outlet /></main>
  `,
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);
}
