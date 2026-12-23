# StockBill

Inventory and **GST billing** for small Indian shops and distributors, built with **Laravel 13**, **MySQL** and **Angular 20**.
It keeps stock in sync with every sale, works out CGST/SGST or IGST from the customer's state, numbers invoices
by financial year and gives a GST summary for return filing.

[![CI](https://github.com/skpanchal393/stockbill/actions/workflows/ci.yml/badge.svg)](https://github.com/skpanchal393/stockbill/actions/workflows/ci.yml)
![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-20-DD0031?logo=angular&logoColor=white)

| Dashboard | New invoice | Invoice |
|-----------|-------------|---------|
| ![Dashboard](docs/dashboard.jpg) | ![New invoice](docs/new-invoice.jpg) | ![Invoice](docs/invoice.jpg) |

## Features

- **Products and stock**: SKU, HSN code, unit, price and GST rate (0/5/12/18/28%). Every stock change (opening stock,
  goods received, corrections, sales, returns) is written to a stock ledger with the running balance
- **GST invoices**: intra-state sales get CGST + SGST, inter-state sales get IGST, decided from the customer's state code.
  Amounts are rounded per line and the tax split never loses a paisa
- **Safe stock updates**: an invoice is created in one database transaction with row locks; if any item is short,
  nothing is saved
- **Financial-year numbering**: `INV/2026-27/0001`, restarting every April
- **Cancel with stock return** (admin), mark as paid, printable invoice layout
- **Customers** with GSTIN validation (format check) and place of supply
- **Reports**: dashboard (today, this month, unpaid, stock value, low stock), GST summary by rate for a date range,
  top-selling products
- **Roles**: admin and staff, using Laravel Sanctum API tokens. Staff can bill and add customers;
  only admins can change products, adjust stock, cancel invoices or see GST reports
- 15 PHPUnit tests (unit + feature) run on SQLite and MySQL in GitHub Actions

## Tech stack

| Layer    | Tools |
|----------|-------|
| Backend  | Laravel 13, PHP 8.3, Eloquent, Sanctum, form validation, DB transactions with row locks |
| Database | MySQL 8 (SQLite for quick local runs and tests) |
| Frontend | Angular 20 standalone components, signals, reactive and template forms, functional guards and interceptor, `en-IN` currency formatting |
| Testing  | PHPUnit, Karma/Jasmine |
| DevOps   | Docker Compose, GitHub Actions, Laravel Pint |

## Getting started

### With Docker

```bash
docker compose up --build
docker compose exec api php artisan db:seed   # demo data
```

Frontend: http://localhost:4200 · API: http://localhost:8000/api

### Without Docker

Needs PHP 8.3, Composer, Node.js 20+ and MySQL (or SQLite).

```bash
cd api
cp .env.example .env          # set DB_* (or DB_CONNECTION=sqlite)
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve             # http://localhost:8000

cd ../web
npm install
npm start                     # http://localhost:4200
```

Demo logins after seeding (password `Password@123`): `admin@stockbill.dev` (admin) and `staff@stockbill.dev` (staff).

Business details used on invoices are set in `.env`: `BUSINESS_NAME`, `BUSINESS_STATE_CODE` (24 = Gujarat) and `INVOICE_PREFIX`.

## API overview

All routes are under `/api` and need a Sanctum token (`Authorization: Bearer …`) except login.

| Method | Route | Access |
|--------|-------|--------|
| POST | `/login`, `/logout` · GET `/me` | public / signed in |
| GET | `/products?search=&low_stock=1` · `/products/{id}` (with stock ledger) | staff, admin |
| POST / PUT / DELETE | `/products` | admin |
| POST | `/products/{id}/stock` (`type: in \| adjust`) | admin |
| GET / POST / PUT | `/customers` | staff, admin |
| GET / POST | `/invoices?from=&to=&status=` | staff, admin |
| POST | `/invoices/{id}/paid` | staff, admin |
| POST | `/invoices/{id}/cancel` | admin |
| GET | `/reports/dashboard` | staff, admin |
| GET | `/reports/gst?from=&to=` · `/reports/top-products` | admin |

Example: create an invoice

```http
POST /api/invoices
{
  "customer_id": 2,
  "invoice_date": "2026-12-20",
  "items": [
    { "product_id": 8, "quantity": 4 },
    { "product_id": 3, "quantity": 6, "rate": 1850 }
  ]
}
```

## Project structure

```
stockbill/
├── api/                         Laravel API
│   ├── app/Services/            InvoiceService (GST maths, numbering, cancel), StockService (ledger)
│   ├── app/Http/Controllers/Api products, customers, invoices, reports, users, auth
│   ├── database/migrations      products, customers, invoices, invoice_items, stock_movements
│   └── tests/                   Unit (GST calculation) and Feature (invoice flow, access control)
├── web/                         Angular app (pages: dashboard, invoices, new invoice, products, customers, GST report)
└── docker-compose.yml
```

## Tests

```bash
cd api && php artisan test
cd web && npx ng test --watch=false
```

## License

MIT
