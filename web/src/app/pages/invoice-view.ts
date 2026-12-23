import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Invoice, STATES } from '../core/models';

@Component({
  selector: 'app-invoice-view',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    @if (invoice(); as inv) {
      <div class="toolbar no-print">
        <a routerLink="/invoices" class="muted">← Invoices</a>
        <span class="spacer"></span>
        @if (inv.status === 'issued') {
          <button class="btn ghost" (click)="markPaid(inv)">Mark as paid</button>
        }
        @if (auth.isAdmin() && inv.status !== 'cancelled') {
          <button class="btn danger" (click)="cancel(inv)">Cancel invoice</button>
        }
        <button class="btn" (click)="print()">Print</button>
      </div>

      <article class="card invoice">
        <header>
          <div>
            <h1>Tax Invoice</h1>
            <div class="muted">{{ inv.number }} · {{ inv.invoice_date | date: 'dd MMM yyyy' }}</div>
          </div>
          <span class="badge status-{{ inv.status }}">{{ inv.status === 'issued' ? 'unpaid' : inv.status }}</span>
        </header>

        <section class="party">
          <div class="muted">Bill to</div>
          <strong>{{ inv.customer.name }}</strong>
          @if (inv.customer.gstin) {
            <div>GSTIN: {{ inv.customer.gstin }}</div>
          }
          <div>{{ inv.customer.address }}</div>
          <div>Place of supply: {{ states[inv.customer.state_code] ?? inv.customer.state_code }} ({{ inv.customer.state_code }})</div>
        </section>

        <table>
          <thead>
            <tr>
              <th>#</th><th>Item</th><th class="num-cell">Qty</th><th class="num-cell">Rate</th>
              <th class="num-cell">Taxable</th><th class="num-cell">GST</th><th class="num-cell">Amount</th>
            </tr>
          </thead>
          <tbody>
            @for (item of inv.items; track item.id; let i = $index) {
              <tr>
                <td>{{ i + 1 }}</td>
                <td>{{ item.description }}</td>
                <td class="num-cell">{{ item.quantity }}</td>
                <td class="num-cell">{{ +item.rate | currency: 'INR' }}</td>
                <td class="num-cell">{{ +item.taxable_amount | currency: 'INR' }}</td>
                <td class="num-cell">{{ +item.gst_rate }}%</td>
                <td class="num-cell">{{ +item.line_total | currency: 'INR' }}</td>
              </tr>
            }
          </tbody>
        </table>

        <div class="totals">
          <div><span>Taxable value</span><span>{{ +inv.subtotal | currency: 'INR' }}</span></div>
          @if (inv.inter_state) {
            <div><span>IGST</span><span>{{ +inv.igst | currency: 'INR' }}</span></div>
          } @else {
            <div><span>CGST</span><span>{{ +inv.cgst | currency: 'INR' }}</span></div>
            <div><span>SGST</span><span>{{ +inv.sgst | currency: 'INR' }}</span></div>
          }
          <div class="grand"><span>Total</span><strong>{{ +inv.total | currency: 'INR' }}</strong></div>
        </div>
      </article>
    }
  `,
  styles: `
    .spacer { flex: 1; }
    .invoice { max-width: 860px; margin: 0 auto; }
    header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
    .party { margin-bottom: 16px; line-height: 1.6; }
    .totals { margin-left: auto; max-width: 300px; margin-top: 16px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { border-top: 1px solid var(--border); padding-top: 8px; font-size: 16px; }
  `,
})
export class InvoiceViewPage {
  readonly id = input.required<string>();
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  protected readonly invoice = signal<Invoice | null>(null);
  protected readonly states = STATES;

  constructor() {
    effect(() => this.api.invoice(+this.id()).subscribe((inv) => this.invoice.set(inv)));
  }

  markPaid(inv: Invoice) {
    this.api.markPaid(inv.id).subscribe((updated) => this.invoice.set({ ...inv, status: updated.status }));
  }

  cancel(inv: Invoice) {
    if (!confirm(`Cancel ${inv.number}? Stock will be returned.`)) return;
    this.api.cancelInvoice(inv.id).subscribe((updated) => this.invoice.set(updated));
  }

  print() {
    window.print();
  }
}
