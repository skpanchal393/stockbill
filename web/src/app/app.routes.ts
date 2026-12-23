import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginPage) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage) },
      { path: 'products', loadComponent: () => import('./pages/products').then((m) => m.ProductsPage) },
      { path: 'customers', loadComponent: () => import('./pages/customers').then((m) => m.CustomersPage) },
      { path: 'invoices', loadComponent: () => import('./pages/invoices').then((m) => m.InvoicesPage) },
      { path: 'invoices/new', loadComponent: () => import('./pages/invoice-new').then((m) => m.InvoiceNewPage) },
      { path: 'invoices/:id', loadComponent: () => import('./pages/invoice-view').then((m) => m.InvoiceViewPage) },
      {
        path: 'reports',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/reports').then((m) => m.ReportsPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
