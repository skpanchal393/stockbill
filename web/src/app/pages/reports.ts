import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';

interface GstReport {
  invoices: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  by_rate: { gst_rate: number; taxable: number; tax: number }[];
}

@Component({
  selector: 'app-reports',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <div class="toolbar">
      <h1>GST summary</h1>
      <input type="date" [(ngModel)]="from" aria-label="From date" />
      <input type="date" [(ngModel)]="to" aria-label="To date" />
      <button class="btn" (click)="load()">Show</button>
    </div>
    @if (report(); as r) {
      <div class="grid">
        <div class="card"><div class="muted">Invoices</div><div class="num">{{ r.invoices }}</div></div>
        <div class="card"><div class="muted">Taxable value</div><div class="num">{{ r.taxable | currency: 'INR' }}</div></div>
        <div class="card"><div class="muted">CGST + SGST</div><div class="num">{{ r.cgst + r.sgst | currency: 'INR' }}</div></div>
        <div class="card"><div class="muted">IGST</div><div class="num">{{ r.igst | currency: 'INR' }}</div></div>
      </div>
      <div class="card section">
        <h2>By tax rate</h2>
        <table>
          <thead><tr><th>GST rate</th><th class="num-cell">Taxable value</th><th class="num-cell">Tax</th></tr></thead>
          <tbody>
            @for (row of r.by_rate; track row.gst_rate) {
              <tr>
                <td>{{ row.gst_rate }}%</td>
                <td class="num-cell">{{ row.taxable | currency: 'INR' }}</td>
                <td class="num-cell">{{ row.tax | currency: 'INR' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .num { font-size: 22px; font-weight: 700; margin-top: 4px; }
    .section { margin-top: 16px; }
  `,
})
export class ReportsPage {
  private readonly api = inject(ApiService);
  protected readonly report = signal<GstReport | null>(null);
  protected from = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString('en-CA');
  protected to = new Date().toLocaleDateString('en-CA');

  constructor() {
    this.load();
  }

  load() {
    this.api.gstReport(this.from, this.to).subscribe((r) => this.report.set(r as unknown as GstReport));
  }
}
