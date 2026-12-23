<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Invoice;
use App\Services\InvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function __construct(private readonly InvoiceService $invoices) {}

    public function index(Request $request)
    {
        $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'status' => ['nullable', Rule::in([Invoice::STATUS_ISSUED, Invoice::STATUS_PAID, Invoice::STATUS_CANCELLED])],
        ]);

        return Invoice::query()
            ->with('customer:id,name,gstin')
            ->when($request->input('from'), fn ($q, $d) => $q->whereDate('invoice_date', '>=', $d))
            ->when($request->input('to'), fn ($q, $d) => $q->whereDate('invoice_date', '<=', $d))
            ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->input('customer_id'), fn ($q, $c) => $q->where('customer_id', $c))
            ->latest('invoice_date')->latest('id')
            ->paginate($request->integer('per_page', 20));
    }

    public function show(Invoice $invoice): Invoice
    {
        return $invoice->load('items', 'customer', 'user:id,name');
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'invoice_date' => ['nullable', 'date', 'before_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'distinct', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.rate' => ['nullable', 'numeric', 'min:0'],
        ]);

        $invoice = $this->invoices->create(
            Customer::findOrFail($data['customer_id']),
            $data['items'],
            $request->user(),
            $data['invoice_date'] ?? null,
            $data['notes'] ?? null,
        );

        return response()->json($invoice, 201);
    }

    public function markPaid(Invoice $invoice): Invoice
    {
        abort_if($invoice->status === Invoice::STATUS_CANCELLED, 422, 'A cancelled invoice cannot be paid.');
        $invoice->update(['status' => Invoice::STATUS_PAID]);

        return $invoice;
    }

    public function cancel(Request $request, Invoice $invoice): Invoice
    {
        return $this->invoices->cancel($invoice->load('items.product'), $request->user());
    }
}
