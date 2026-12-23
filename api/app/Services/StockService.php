<?php

namespace App\Services;

use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Validation\ValidationException;

class StockService
{
    /**
     * Change a product's stock and record the movement.
     * Call inside a DB transaction; the product row is locked for the update.
     */
    public function move(Product $product, string $type, int $change, ?int $userId = null, ?int $invoiceId = null, ?string $note = null): StockMovement
    {
        $product = Product::query()->lockForUpdate()->findOrFail($product->id);
        $newQty = $product->stock_qty + $change;

        if ($newQty < 0) {
            throw ValidationException::withMessages([
                'stock' => ["Not enough stock for {$product->name}: {$product->stock_qty} {$product->unit} available."],
            ]);
        }

        $product->update(['stock_qty' => $newQty]);

        return StockMovement::create([
            'product_id' => $product->id,
            'user_id' => $userId,
            'invoice_id' => $invoiceId,
            'type' => $type,
            'quantity' => $change,
            'balance_after' => $newQty,
            'note' => $note,
        ]);
    }
}
