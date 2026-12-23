export type Role = 'admin' | 'staff';
export type InvoiceStatus = 'issued' | 'paid' | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Page<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  hsn_code: string | null;
  unit: string;
  price: string;
  gst_rate: string;
  stock_qty: number;
  reorder_level: number;
  active: boolean;
}

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  state_code: string;
  address: string | null;
  invoices_count?: number;
}

export interface InvoiceItem {
  id: number;
  product_id: number;
  description: string;
  quantity: number;
  rate: string;
  gst_rate: string;
  taxable_amount: string;
  tax_amount: string;
  line_total: string;
}

export interface Invoice {
  id: number;
  number: string;
  invoice_date: string;
  inter_state: boolean;
  subtotal: string;
  cgst: string;
  sgst: string;
  igst: string;
  total: string;
  status: InvoiceStatus;
  notes: string | null;
  customer: Customer;
  items?: InvoiceItem[];
}

export interface Dashboard {
  sales_today: number;
  sales_this_month: number;
  invoices_this_month: number;
  unpaid_total: number;
  stock_value: number;
  low_stock: Pick<Product, 'id' | 'name' | 'sku' | 'stock_qty' | 'reorder_level' | 'unit'>[];
}

/** GST state codes used in the customer form. */
export const STATES: Partial<Record<string, string>> = {
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '19': 'West Bengal',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '36': 'Telangana',
};
