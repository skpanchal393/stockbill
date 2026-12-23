import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Customer, STATES } from '../core/models';

@Component({
  selector: 'app-customers',
  imports: [FormsModule, ReactiveFormsModule],
  template: `
    <div class="toolbar">
      <h1>Customers</h1>
      <input placeholder="Search name, phone or GSTIN" [(ngModel)]="search" (ngModelChange)="load()" />
      <button class="btn" (click)="showForm.set(!showForm())">{{ showForm() ? 'Close' : 'Add customer' }}</button>
    </div>
    @if (showForm()) {
      <form class="card row form" [formGroup]="form" (ngSubmit)="save()">
        <div class="grow"><label for="name">Name</label><input id="name" formControlName="name" /></div>
        <div><label for="phone">Phone</label><input id="phone" formControlName="phone" /></div>
        <div><label for="gstin">GSTIN (optional)</label><input id="gstin" formControlName="gstin" /></div>
        <div>
          <label for="state">State</label>
          <select id="state" formControlName="state_code">
            @for (s of states; track s[0]) {
              <option [value]="s[0]">{{ s[0] }} - {{ s[1] }}</option>
            }
          </select>
        </div>
        <button class="btn" type="submit" [disabled]="form.invalid">Save</button>
      </form>
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    <div class="card">
      <table>
        <thead><tr><th>Name</th><th>Phone</th><th>GSTIN</th><th>State</th><th class="num-cell">Invoices</th></tr></thead>
        <tbody>
          @for (c of customers(); track c.id) {
            <tr>
              <td>{{ c.name }}</td>
              <td>{{ c.phone }}</td>
              <td class="muted">{{ c.gstin || '—' }}</td>
              <td>{{ stateNames[c.state_code] ?? c.state_code }}</td>
              <td class="num-cell">{{ c.invoices_count }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .form { margin-bottom: 16px; }
    .grow { flex: 1; min-width: 180px; }
  `,
})
export class CustomersPage {
  private readonly api = inject(ApiService);
  protected readonly customers = signal<Customer[]>([]);
  protected readonly showForm = signal(false);
  protected readonly error = signal('');
  protected readonly stateNames = STATES;
  protected readonly states = Object.entries(STATES);
  protected search = '';

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', Validators.required],
    phone: [''],
    gstin: ['', Validators.pattern(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/)],
    state_code: ['24', Validators.required],
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.customers({ search: this.search, per_page: 100 }).subscribe((p) => this.customers.set(p.data));
  }

  save() {
    const value = this.form.getRawValue();
    this.api.saveCustomer({ ...value, gstin: value.gstin || null }).subscribe({
      next: () => {
        this.form.reset({ name: '', phone: '', gstin: '', state_code: '24' });
        this.showForm.set(false);
        this.load();
      },
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err)),
    });
  }
}
