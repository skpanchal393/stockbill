<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    /** Numbers for the dashboard. */
    public function dashboard(): array
    {
        $valid = fn () => Invoice::query()->where('status', '!=', Invoice::STATUS_CANCELLED);

        return [
            'sales_today' => (float) $valid()->whereDate('invoice_date', today())->sum('total'),
            'sales_this_month' => (float) $valid()->whereBetween('invoice_date', [now()->startOfMonth()->toDateString(), today()->toDateString()])->sum('total'),
            'invoices_this_month' => $valid()->whereBetween('invoice_date', [now()->startOfMonth()->toDateString(), today()->toDateString()])->count(),
            'unpaid_total' => (float) Invoice::where('status', Invoice::STATUS_ISSUED)->sum('total'),
            'low_stock' => Product::lowStock()->orderBy('stock_qty')->limit(10)->get(['id', 'name', 'sku', 'stock_qty', 'reorder_level', 'unit']),
            'stock_value' => (float) Product::where('active', true)->sum(DB::raw('price * stock_qty')),
        ];
    }

    /** GST summary for a period, grouped by tax rate (useful for GSTR-1 / 3B prep). */
    public function gst(Request $request): array
    {
        $data = $request->validate([
            'from' => ['required', 'date'],
            'to' => ['required', 'date', 'after_or_equal:from'],
        ]);

        $invoices = Invoice::query()
            ->where('status', '!=', Invoice::STATUS_CANCELLED)
            ->whereBetween('invoice_date', [$data['from'], $data['to']]);

        $byRate = InvoiceItem::query()
            ->whereIn('invoice_id', (clone $invoices)->select('id'))
            ->groupBy('gst_rate')
            ->orderBy('gst_rate')
            ->get([
                'gst_rate',
                DB::raw('SUM(taxable_amount) as taxable'),
                DB::raw('SUM(tax_amount) as tax'),
            ])
            ->map(fn ($row) => [
                'gst_rate' => (float) $row->gst_rate,
                'taxable' => round((float) $row->taxable, 2),
                'tax' => round((float) $row->tax, 2),
            ]);

        return [
            'from' => $data['from'],
            'to' => $data['to'],
            'invoices' => (clone $invoices)->count(),
            'taxable' => round((float) (clone $invoices)->sum('subtotal'), 2),
            'cgst' => round((float) (clone $invoices)->sum('cgst'), 2),
            'sgst' => round((float) (clone $invoices)->sum('sgst'), 2),
            'igst' => round((float) (clone $invoices)->sum('igst'), 2),
            'total' => round((float) (clone $invoices)->sum('total'), 2),
            'by_rate' => $byRate,
        ];
    }

    /** Best-selling products in a period. */
    public function topProducts(Request $request)
    {
        $from = $request->date('from') ?? now()->startOfMonth();
        $to = $request->date('to') ?? now();

        return InvoiceItem::query()
            ->join('invoices', 'invoices.id', '=', 'invoice_items.invoice_id')
            ->where('invoices.status', '!=', Invoice::STATUS_CANCELLED)
            ->whereBetween('invoices.invoice_date', [$from->toDateString(), $to->toDateString()])
            ->groupBy('invoice_items.product_id', 'invoice_items.description')
            ->orderByDesc('revenue')
            ->limit(10)
            ->get([
                'invoice_items.product_id',
                'invoice_items.description as name',
                DB::raw('SUM(invoice_items.quantity) as quantity'),
                DB::raw('SUM(invoice_items.line_total) as revenue'),
            ]);
    }
}
