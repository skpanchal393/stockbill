import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Customer, Dashboard, Invoice, Page, Product } from './models';

type Query = Record<string, string | number | boolean | undefined | null>;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private params(q: Query = {}) {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v));
    return p;
  }

  dashboard() {
    return this.http.get<Dashboard>(`${this.base}/reports/dashboard`);
  }

  gstReport(from: string, to: string) {
    return this.http.get<Record<string, unknown>>(`${this.base}/reports/gst`, { params: this.params({ from, to }) });
  }

  products(q: Query = {}) {
    return this.http.get<Page<Product>>(`${this.base}/products`, { params: this.params(q) });
  }

  saveProduct(body: Partial<Product>, id?: number) {
    return id
      ? this.http.put<Product>(`${this.base}/products/${id}`, body)
      : this.http.post<Product>(`${this.base}/products`, body);
  }

  adjustStock(id: number, body: { type: 'in' | 'adjust'; quantity: number; note?: string }) {
    return this.http.post(`${this.base}/products/${id}/stock`, body);
  }

  customers(q: Query = {}) {
    return this.http.get<Page<Customer>>(`${this.base}/customers`, { params: this.params(q) });
  }

  saveCustomer(body: Partial<Customer>) {
    return this.http.post<Customer>(`${this.base}/customers`, body);
  }

  invoices(q: Query = {}) {
    return this.http.get<Page<Invoice>>(`${this.base}/invoices`, { params: this.params(q) });
  }

  invoice(id: number) {
    return this.http.get<Invoice>(`${this.base}/invoices/${id}`);
  }

  createInvoice(body: { customer_id: number; invoice_date?: string; notes?: string; items: { product_id: number; quantity: number; rate?: number }[] }) {
    return this.http.post<Invoice>(`${this.base}/invoices`, body);
  }

  markPaid(id: number) {
    return this.http.post<Invoice>(`${this.base}/invoices/${id}/paid`, {});
  }

  cancelInvoice(id: number) {
    return this.http.post<Invoice>(`${this.base}/invoices/${id}/cancel`, {});
  }
}
