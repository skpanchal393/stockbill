<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        return Product::query()
            ->when($request->string('search')->toString(), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$s}%")->orWhere('sku', 'like', "%{$s}%")))
            ->when($request->boolean('low_stock'), fn ($q) => $q->lowStock())
            ->when(! $request->boolean('include_inactive'), fn ($q) => $q->where('active', true))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 20));
    }

    public function show(Product $product): Product
    {
        return $product->load(['movements' => fn ($q) => $q->with('user:id,name')->limit(20)]);
    }

    public function store(Request $request, StockService $stock): JsonResponse
    {
        $data = $this->validated($request);
        $opening = (int) ($data['stock_qty'] ?? 0);
        unset($data['stock_qty']);

        $product = DB::transaction(function () use ($data, $opening, $stock, $request) {
            $product = Product::create($data + ['stock_qty' => 0]);
            if ($opening > 0) {
                $stock->move($product, StockMovement::TYPE_IN, $opening, $request->user()->id, null, 'Opening stock');
            }

            return $product->fresh();
        });

        return response()->json($product, 201);
    }

    public function update(Request $request, Product $product): Product
    {
        $data = $this->validated($request, $product);
        unset($data['stock_qty']); // stock only changes through movements
        $product->update($data);

        return $product;
    }

    public function destroy(Product $product): JsonResponse
    {
        // Products that appear on invoices are kept for history and only deactivated.
        if ($product->movements()->whereNotNull('invoice_id')->exists()) {
            $product->update(['active' => false]);

            return response()->json(['message' => 'Product has sales history, so it was deactivated']);
        }
        $product->delete();

        return response()->json(['message' => 'Product deleted']);
    }

    /** Manual stock change: purchase received (in) or correction (adjust). */
    public function adjustStock(Request $request, Product $product, StockService $stock): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', Rule::in([StockMovement::TYPE_IN, StockMovement::TYPE_ADJUST])],
            'quantity' => ['required', 'integer', 'not_in:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);
        if ($data['type'] === StockMovement::TYPE_IN && $data['quantity'] < 0) {
            return response()->json(['message' => 'Use an adjustment to reduce stock.'], 422);
        }

        $movement = DB::transaction(fn () => $stock->move(
            $product, $data['type'], $data['quantity'], $request->user()->id, null, $data['note'] ?? null,
        ));

        return response()->json(['movement' => $movement, 'product' => $product->fresh()], 201);
    }

    private function validated(Request $request, ?Product $product = null): array
    {
        $required = $product ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:255'],
            'sku' => [$required, 'string', 'max:40', Rule::unique('products')->ignore($product)],
            'hsn_code' => ['nullable', 'string', 'max:10'],
            'unit' => ['sometimes', 'string', 'max:10'],
            'price' => [$required, 'numeric', 'min:0'],
            'gst_rate' => ['sometimes', 'numeric', Rule::in([0, 5, 12, 18, 28])],
            'stock_qty' => ['sometimes', 'integer', 'min:0'],
            'reorder_level' => ['sometimes', 'integer', 'min:0'],
            'active' => ['sometimes', 'boolean'],
        ]);
    }
}
