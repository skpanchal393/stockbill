import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <div class="toolbar">
      <h1>Dashboard</h1>
      <a class="btn" routerLink="/invoices/new">New invoice</a>
    </div>
    @if (data(); as d) {
      <div class="grid">
        <div class="card"><div class="muted">Sales today</div><div class="num">{{ d.sales_today | currency: 'INR' }}</div></div>
        <div class="card">
          <div class="muted">This month ({{ d.invoices_this_month }} invoices)</div>
          <div class="num">{{ d.sales_this_month | currency: 'INR' }}</div>
        </div>
        <div class="card"><div class="muted">Unpaid</div><div class="num warn">{{ d.unpaid_total | currency: 'INR' }}</div></div>
        <div class="card"><div class="muted">Stock value</div><div class="num">{{ d.stock_value | currency: 'INR' }}</div></div>
      </div>
      <div class="card section">
        <h2>Low stock</h2>
        @if (d.low_stock.length) {
          <table>
            <thead><tr><th>Product</th><th>SKU</th><th class="num-cell">In stock</th><th class="num-cell">Reorder at</th></tr></thead>
            <tbody>
              @for (p of d.low_stock; track p.id) {
                <tr>
                  <td>{{ p.name }}</td>
                  <td class="muted">{{ p.sku }}</td>
                  <td class="num-cell error">{{ p.stock_qty }} {{ p.unit }}</td>
                  <td class="num-cell">{{ p.reorder_level }}</td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="muted">All products are above their reorder level.</p>
        }
      </div>
    }
  `,
  styles: `
    .num { font-size: 24px; font-weight: 700; margin-top: 4px; }
    .num.warn { color: var(--warning); }
    .section { margin-top: 16px; }
    a.btn { text-decoration: none; }
  `,
})
export class DashboardPage {
  protected readonly data = toSignal(inject(ApiService).dashboard());
}
