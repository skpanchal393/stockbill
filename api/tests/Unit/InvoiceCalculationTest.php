<?php

namespace Tests\Unit;

use App\Models\Product;
use App\Services\InvoiceService;
use App\Services\StockService;
use PHPUnit\Framework\TestCase;

class InvoiceCalculationTest extends TestCase
{
    private function product(float $price, float $gst): Product
    {
        return (new Product)->forceFill(['id' => 1, 'name' => 'Item', 'price' => $price, 'gst_rate' => $gst]);
    }

    public function test_intra_state_sale_splits_gst_into_cgst_and_sgst(): void
    {
        $totals = (new InvoiceService(new StockService))->calculate([
            ['product' => $this->product(1000, 18), 'quantity' => 2],
        ], interState: false);

        $this->assertSame(2000.0, $totals['subtotal']);
        $this->assertSame(180.0, $totals['cgst']);
        $this->assertSame(180.0, $totals['sgst']);
        $this->assertSame(0.0, $totals['igst']);
        $this->assertSame(2360.0, $totals['total']);
    }

    public function test_inter_state_sale_uses_igst(): void
    {
        $totals = (new InvoiceService(new StockService))->calculate([
            ['product' => $this->product(500, 12), 'quantity' => 3],
            ['product' => $this->product(99.99, 5), 'quantity' => 1],
        ], interState: true);

        $this->assertSame(1599.99, $totals['subtotal']);
        $this->assertSame(185.0, $totals['igst']); // 180.00 + 5.00
        $this->assertSame(0.0, $totals['cgst']);
        $this->assertSame(1784.99, $totals['total']);
    }

    public function test_odd_paise_tax_is_split_without_losing_a_paisa(): void
    {
        $totals = (new InvoiceService(new StockService))->calculate([
            ['product' => $this->product(10.05, 5), 'quantity' => 1], // tax 0.50
            ['product' => $this->product(0.30, 5), 'quantity' => 1],  // tax 0.02
        ], interState: false);

        $this->assertSame(0.52, round($totals['cgst'] + $totals['sgst'], 2));
    }

    public function test_custom_rate_overrides_product_price(): void
    {
        $totals = (new InvoiceService(new StockService))->calculate([
            ['product' => $this->product(1000, 18), 'quantity' => 1, 'rate' => 900],
        ], interState: false);

        $this->assertSame(900.0, $totals['items'][0]['rate']);
        $this->assertSame(1062.0, $totals['total']);
    }
}
