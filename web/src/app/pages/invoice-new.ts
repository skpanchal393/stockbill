import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Product } from '../core/models';

interface Line {
  product: Product;
  quantity: number;
  rate: number;
}

/** Business state for GST; must match BUSINESS_STATE_CODE on the API. */
const BUSINESS_STATE = '24';

@Component({
  selector: 'app-invoice-new',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <h1>New invoice</h1>
    <div class="card row head">
      <div class="grow">
        <label for="customer">Customer</label>
        <select id="customer" [ngModel]="customerId()" (ngModelChange)="customerId.set($event)">
          <option [ngValue]="null" disabled>Select customer</option>
          @for (c of customers(); track c.id) {
            <option [ngValue]="c.id">{{ c.name }}{{ c.gstin ? ' · ' + c.gstin : '' }}</option>
          }
        </select>
      </div>
      <div><label for="date">Invoice date</label><input id="date" type="date" [(ngModel)]="date" /></div>
      <div class="grow">
        <label for="add">Add product</label>
        <select id="add" #adder (change)="addLine(+adder.value); adder.value = ''">
          <option value="">Choose a product…</option>
          @for (p of products(); track p.id) {
            <option [value]="p.id" [disabled]="p.stock_qty < 1">{{ p.name }} ({{ p.stock_qty }} in stock)</option>
          }
        </select>
      </div>
    </div>

    <div class="card">
      <table>
        <thead>
          <tr><th>Item</th><th class="num-cell">Qty</th><th class="num-cell">Rate</th><th class="num-cell">GST</th><th class="num-cell">Amount</th><th></th></tr>
        </thead>
        <tbody>
          @for (line of lines(); track line.product.id; let i = $index) {
            <tr>
              <td>{{ line.product.name }} <span class="muted">HSN {{ line.product.hsn_code }}</span></td>
              <td class="num-cell">
                <input type="number" min="1" [max]="line.product.stock_qty" [ngModel]="line.quantity" (ngModelChange)="update(i, { quantity: +$event })" aria-label="Quantity" />
              </td>
              <td class="num-cell">
                <input type="number" min="0" [ngModel]="line.rate" (ngModelChange)="update(i, { rate: +$event })" aria-label="Rate" />
              </td>
              <td class="num-cell">{{ +line.product.gst_rate }}%</td>
              <td class="num-cell">{{ line.quantity * line.rate | currency: 'INR' }}</td>
              <td><button class="btn ghost" (click)="remove(i)" aria-label="Remove line">✕</button></td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="muted">Add products to start the invoice.</td></tr>
          }
        </tbody>
      </table>

      <div class="totals">
        <div><span>Taxable value</span><strong>{{ totals().subtotal | currency: 'INR' }}</strong></div>
        @if (interState()) {
          <div><span>IGST</span><strong>{{ totals().tax | currency: 'INR' }}</strong></div>
        } @else {
          <div><span>CGST</span><strong>{{ totals().tax / 2 | currency: 'INR' }}</strong></div>
          <div><span>SGST</span><strong>{{ totals().tax / 2 | currency: 'INR' }}</strong></div>
        }
        <div class="grand"><span>Total</span><strong>{{ totals().total | currency: 'INR' }}</strong></div>
      </div>
    </div>

    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    <div class="actions">
      <button class="btn" [disabled]="!customerId() || !lines().length || saving()" (click)="save()">Create invoice</button>
    </div>
  `,
  styles: `
    .head { margin-bottom: 16px; }
    .grow { flex: 1; min-width: 200px; }
    td input { width: 90px; text-align: right; }
    .totals { margin-left: auto; max-width: 320px; margin-top: 16px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { border-top: 1px solid var(--border); margin-top: 6px; padding-top: 8px; font-size: 16px; }
    .actions { margin-top: 16px; text-align: right; }
  `,
})
export class InvoiceNewPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly customers = toSignal(this.api.customers({ per_page: 200 }).pipe(map((p) => p.data)), { initialValue: [] });
  protected readonly products = toSignal(this.api.products({ per_page: 200 }).pipe(map((p) => p.data)), { initialValue: [] });
  protected readonly lines = signal<Line[]>([]);
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly customerId = signal<number | null>(null);
  protected date = new Date().toISOString().slice(0, 10);

  protected readonly interState = computed(() => {
    const c = this.customers().find((x) => x.id === this.customerId());
    return !!c && c.state_code !== BUSINESS_STATE;
  });

  /** Preview only; the API recalculates and is the source of truth. */
  protected readonly totals = computed(() => {
    let subtotal = 0;
    let tax = 0;
    for (const l of this.lines()) {
      const taxable = Math.round(l.quantity * l.rate * 100) / 100;
      subtotal += taxable;
      tax += Math.round(taxable * +l.product.gst_rate) / 100;
    }
    return { subtotal, tax, total: subtotal + tax };
  });

  addLine(productId: number) {
    const product = this.products().find((p) => p.id === productId);
    if (!product || this.lines().some((l) => l.product.id === product.id)) return;
    this.lines.update((ls) => [...ls, { product, quantity: 1, rate: +product.price }]);
  }

  update(index: number, change: Partial<Line>) {
    this.lines.update((ls) => ls.map((l, i) => (i === index ? { ...l, ...change } : l)));
  }

  remove(index: number) {
    this.lines.update((ls) => ls.filter((_, i) => i !== index));
  }

  save() {
    const customerId = this.customerId();
    if (!customerId) return;
    this.saving.set(true);
    this.error.set('');
    this.api
      .createInvoice({
        customer_id: customerId,
        invoice_date: this.date,
        items: this.lines().map((l) => ({ product_id: l.product.id, quantity: l.quantity, rate: l.rate })),
      })
      .subscribe({
        next: (inv) => this.router.navigate(['/invoices', inv.id]),
        error: (err: HttpErrorResponse) => {
          this.error.set(errorMessage(err));
          this.saving.set(false);
        },
      });
  }
}
