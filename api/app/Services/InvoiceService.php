<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InvoiceService
{
    public function __construct(private readonly StockService $stock) {}

    /**
     * Work out line amounts and GST split for a set of items.
     * Intra-state sales get CGST + SGST (half each); inter-state sales get IGST.
     *
     * @param  array<int, array{product: Product, quantity: int, rate?: float}>  $lines
     */
    public function calculate(array $lines, bool $interState): array
    {
        $items = [];
        $subtotal = 0.0;
        $tax = 0.0;

        foreach ($lines as $line) {
            $product = $line['product'];
            $rate = round((float) ($line['rate'] ?? $product->price), 2);
            $taxable = round($rate * $line['quantity'], 2);
            $lineTax = round($taxable * (float) $product->gst_rate / 100, 2);

            $items[] = [
                'product_id' => $product->id,
                'description' => $product->name,
                'quantity' => $line['quantity'],
                'rate' => $rate,
                'gst_rate' => (float) $product->gst_rate,
                'taxable_amount' => $taxable,
                'tax_amount' => $lineTax,
                'line_total' => round($taxable + $lineTax, 2),
            ];
            $subtotal += $taxable;
            $tax += $lineTax;
        }

        $tax = round($tax, 2);
        $cgst = $interState ? 0.0 : round($tax / 2, 2);
        $sgst = $interState ? 0.0 : round($tax - $cgst, 2);

        return [
            'items' => $items,
            'subtotal' => round($subtotal, 2),
            'cgst' => $cgst,
            'sgst' => $sgst,
            'igst' => $interState ? $tax : 0.0,
            'total' => round($subtotal + $tax, 2),
        ];
    }

    /**
     * @param  array<int, array{product_id: int, quantity: int, rate?: float}>  $lines
     */
    public function create(Customer $customer, array $lines, User $user, ?string $date = null, ?string $notes = null): Invoice
    {
        return DB::transaction(function () use ($customer, $lines, $user, $date, $notes) {
            $products = Product::query()->whereIn('id', array_column($lines, 'product_id'))->get()->keyBy('id');

            $resolved = array_map(function (array $line) use ($products) {
                $product = $products->get($line['product_id']);
                if (! $product || ! $product->active) {
                    throw ValidationException::withMessages(['items' => ['One of the products is not available.']]);
                }

                return ['product' => $product] + $line;
            }, $lines);

            $interState = $customer->state_code !== config('billing.business_state_code');
            $totals = $this->calculate($resolved, $interState);
            $invoiceDate = $date ? Carbon::parse($date) : now();

            $invoice = Invoice::create([
                'number' => $this->nextNumber($invoiceDate),
                'customer_id' => $customer->id,
                'user_id' => $user->id,
                'invoice_date' => $invoiceDate->toDateString(),
                'inter_state' => $interState,
                'subtotal' => $totals['subtotal'],
                'cgst' => $totals['cgst'],
                'sgst' => $totals['sgst'],
                'igst' => $totals['igst'],
                'total' => $totals['total'],
                'status' => Invoice::STATUS_ISSUED,
                'notes' => $notes,
            ]);
            $invoice->items()->createMany($totals['items']);

            foreach ($resolved as $line) {
                $this->stock->move($line['product'], StockMovement::TYPE_OUT, -$line['quantity'], $user->id, $invoice->id, "Sold on {$invoice->number}");
            }

            return $invoice->load('items', 'customer');
        });
    }

    public function cancel(Invoice $invoice, User $user): Invoice
    {
        if ($invoice->status === Invoice::STATUS_CANCELLED) {
            throw ValidationException::withMessages(['status' => ['This invoice is already cancelled.']]);
        }

        return DB::transaction(function () use ($invoice, $user) {
            foreach ($invoice->items as $item) {
                $this->stock->move($item->product, StockMovement::TYPE_IN, $item->quantity, $user->id, $invoice->id, "Returned: {$invoice->number} cancelled");
            }
            $invoice->update(['status' => Invoice::STATUS_CANCELLED]);

            return $invoice->fresh(['items', 'customer']);
        });
    }

    /** Invoice numbers run per financial year (April to March), e.g. INV/2026-27/0001. */
    public function nextNumber(Carbon $date): string
    {
        $startYear = $date->month >= 4 ? $date->year : $date->year - 1;
        $fy = sprintf('%d-%02d', $startYear, ($startYear + 1) % 100);
        $prefix = config('billing.invoice_prefix')."/{$fy}/";

        $last = Invoice::query()->where('number', 'like', $prefix.'%')->lockForUpdate()->orderByDesc('number')->value('number');
        $next = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix.str_pad((string) $next, 4, '0', STR_PAD_LEFT);
    }
}
