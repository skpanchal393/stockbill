import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Invoice } from '../core/models';

@Component({
  selector: 'app-invoices',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  template: `
    <div class="toolbar">
      <h1>Invoices</h1>
      <input type="date" [(ngModel)]="from" (ngModelChange)="load()" aria-label="From date" />
      <input type="date" [(ngModel)]="to" (ngModelChange)="load()" aria-label="To date" />
      <select [(ngModel)]="status" (ngModelChange)="load()" aria-label="Status">
        <option value="">All statuses</option>
        <option value="issued">Unpaid</option>
        <option value="paid">Paid</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <a class="btn" routerLink="/invoices/new">New invoice</a>
    </div>
    <div class="card">
      <table>
        <thead><tr><th>Number</th><th>Date</th><th>Customer</th><th class="num-cell">Total</th><th>Status</th></tr></thead>
        <tbody>
          @for (inv of invoices(); track inv.id) {
            <tr>
              <td><a [routerLink]="['/invoices', inv.id]">{{ inv.number }}</a></td>
              <td>{{ inv.invoice_date | date: 'dd MMM yyyy' }}</td>
              <td>{{ inv.customer.name }}</td>
              <td class="num-cell">{{ +inv.total | currency: 'INR' }}</td>
              <td><span class="badge status-{{ inv.status }}">{{ inv.status === 'issued' ? 'unpaid' : inv.status }}</span></td>
            </tr>
          } @empty {
            <tr><td colspan="5" class="muted">No invoices for this filter.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `a.btn { text-decoration: none; }`,
})
export class InvoicesPage {
  private readonly api = inject(ApiService);
  protected readonly invoices = signal<Invoice[]>([]);
  protected from = '';
  protected to = '';
  protected status = '';

  constructor() {
    this.load();
  }

  load() {
    this.api
      .invoices({ from: this.from, to: this.to, status: this.status, per_page: 100 })
      .subscribe((p) => this.invoices.set(p.data));
  }
}
