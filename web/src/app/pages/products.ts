import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { Product } from '../core/models';

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe, FormsModule, ReactiveFormsModule],
  template: `
    <div class="toolbar">
      <h1>Products</h1>
      <input placeholder="Search name or SKU" [(ngModel)]="search" (ngModelChange)="load()" />
      <label class="inline"><input type="checkbox" [(ngModel)]="lowOnly" (ngModelChange)="load()" /> Low stock only</label>
      @if (auth.isAdmin()) {
        <button class="btn" (click)="showForm.set(!showForm())">{{ showForm() ? 'Close' : 'Add product' }}</button>
      }
    </div>

    @if (showForm()) {
      <form class="card row form" [formGroup]="form" (ngSubmit)="save()">
        <div class="grow"><label for="name">Name</label><input id="name" formControlName="name" /></div>
        <div><label for="sku">SKU</label><input id="sku" formControlName="sku" /></div>
        <div><label for="hsn">HSN</label><input id="hsn" formControlName="hsn_code" /></div>
        <div><label for="price">Price (₹, excl. GST)</label><input id="price" type="number" formControlName="price" /></div>
        <div>
          <label for="gst">GST %</label>
          <select id="gst" formControlName="gst_rate">
            @for (r of gstRates; track r) {
              <option [ngValue]="r">{{ r }}%</option>
            }
          </select>
        </div>
        <div><label for="qty">Opening stock</label><input id="qty" type="number" formControlName="stock_qty" /></div>
        <div><label for="reorder">Reorder at</label><input id="reorder" type="number" formControlName="reorder_level" /></div>
        <button class="btn" type="submit" [disabled]="form.invalid">Save</button>
      </form>
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>Product</th><th>SKU</th><th>HSN</th><th class="num-cell">Price</th><th class="num-cell">GST</th>
            <th class="num-cell">Stock</th>
            @if (auth.isAdmin()) {
              <th>Stock in / adjust</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (p of products(); track p.id) {
            <tr>
              <td>{{ p.name }}</td>
              <td class="muted">{{ p.sku }}</td>
              <td class="muted">{{ p.hsn_code }}</td>
              <td class="num-cell">{{ +p.price | currency: 'INR' }}</td>
              <td class="num-cell">{{ +p.gst_rate }}%</td>
              <td class="num-cell" [class.error]="p.stock_qty <= p.reorder_level">{{ p.stock_qty }} {{ p.unit }}</td>
              @if (auth.isAdmin()) {
                <td>
                  <div class="adjust">
                    <input type="number" #qty placeholder="Qty" aria-label="Quantity" />
                    <button class="btn ghost" (click)="adjust(p, +qty.value); qty.value = ''">Apply</button>
                  </div>
                </td>
              }
            </tr>
          } @empty {
            <tr><td colspan="7" class="muted">No products found.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .form { margin-bottom: 16px; }
    .grow { flex: 1; min-width: 180px; }
    .inline { display: flex; gap: 6px; align-items: center; font-weight: 400; margin: 0; }
    .adjust { display: flex; gap: 6px; }
    .adjust input { width: 80px; }
  `,
})
export class ProductsPage {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  protected readonly products = signal<Product[]>([]);
  protected readonly showForm = signal(false);
  protected readonly error = signal('');
  protected readonly gstRates = [0, 5, 12, 18, 28];
  protected search = '';
  protected lowOnly = false;

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', Validators.required],
    sku: ['', Validators.required],
    hsn_code: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    gst_rate: [18],
    stock_qty: [0, Validators.min(0)],
    reorder_level: [5, Validators.min(0)],
  });

  constructor() {
    this.load();
  }

  load() {
    this.api
      .products({ search: this.search, low_stock: this.lowOnly ? 1 : undefined, per_page: 100 })
      .subscribe((page) => this.products.set(page.data));
  }

  save() {
    this.error.set('');
    this.api.saveProduct(this.form.getRawValue() as unknown as Partial<Product>).subscribe({
      next: () => {
        this.form.reset();
        this.showForm.set(false);
        this.load();
      },
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err)),
    });
  }

  /** Positive quantity = goods received; negative = correction. */
  adjust(product: Product, quantity: number) {
    if (!quantity) return;
    this.error.set('');
    this.api
      .adjustStock(product.id, { type: quantity > 0 ? 'in' : 'adjust', quantity, note: quantity > 0 ? 'Goods received' : 'Stock correction' })
      .subscribe({ next: () => this.load(), error: (err: HttpErrorResponse) => this.error.set(errorMessage(err)) });
  }
}
