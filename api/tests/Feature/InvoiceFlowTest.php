<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InvoiceFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_creating_an_invoice_reduces_stock_and_numbers_by_financial_year(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $product = Product::factory()->create(['price' => 100, 'gst_rate' => 18, 'stock_qty' => 10]);
        $customer = Customer::factory()->create();

        $response = $this->postJson('/api/invoices', [
            'customer_id' => $customer->id,
            'invoice_date' => '2026-12-01',
            'items' => [['product_id' => $product->id, 'quantity' => 3]],
        ]);

        $response->assertCreated()
            ->assertJsonPath('number', 'INV/2026-27/0001')
            ->assertJsonPath('subtotal', '300.00')
            ->assertJsonPath('cgst', '27.00')
            ->assertJsonPath('sgst', '27.00')
            ->assertJsonPath('total', '354.00');

        $this->assertSame(7, $product->fresh()->stock_qty);
        $this->assertDatabaseHas('stock_movements', ['product_id' => $product->id, 'type' => 'out', 'quantity' => -3, 'balance_after' => 7]);
    }

    public function test_out_of_state_customer_is_charged_igst(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $product = Product::factory()->create(['price' => 1000, 'gst_rate' => 12]);

        $this->postJson('/api/invoices', [
            'customer_id' => Customer::factory()->outOfState()->create()->id,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->assertCreated()
            ->assertJsonPath('inter_state', true)
            ->assertJsonPath('igst', '120.00')
            ->assertJsonPath('cgst', '0.00');
    }

    public function test_invoice_is_rejected_when_stock_is_short_and_nothing_is_saved(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $inStock = Product::factory()->create(['stock_qty' => 10]);
        $short = Product::factory()->create(['stock_qty' => 1]);

        $this->postJson('/api/invoices', [
            'customer_id' => Customer::factory()->create()->id,
            'items' => [
                ['product_id' => $inStock->id, 'quantity' => 5],
                ['product_id' => $short->id, 'quantity' => 2],
            ],
        ])->assertUnprocessable()->assertJsonValidationErrors('stock');

        $this->assertSame(10, $inStock->fresh()->stock_qty);
        $this->assertDatabaseCount('invoices', 0);
    }

    public function test_admin_can_cancel_an_invoice_and_stock_is_returned(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);
        $product = Product::factory()->create(['stock_qty' => 10]);

        $invoice = $this->postJson('/api/invoices', [
            'customer_id' => Customer::factory()->create()->id,
            'items' => [['product_id' => $product->id, 'quantity' => 4]],
        ])->json();

        $this->postJson("/api/invoices/{$invoice['id']}/cancel")->assertOk()->assertJsonPath('status', 'cancelled');
        $this->assertSame(10, $product->fresh()->stock_qty);
        $this->postJson("/api/invoices/{$invoice['id']}/cancel")->assertUnprocessable();
    }

    public function test_gst_report_excludes_cancelled_invoices(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $product = Product::factory()->create(['price' => 100, 'gst_rate' => 18, 'stock_qty' => 50]);
        $customer = Customer::factory()->create();
        $make = fn () => $this->postJson('/api/invoices', [
            'customer_id' => $customer->id,
            'invoice_date' => '2026-12-10',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->json('id');

        $make();
        $this->postJson('/api/invoices/'.$make().'/cancel')->assertOk();

        $this->getJson('/api/reports/gst?from=2026-12-01&to=2026-12-31')
            ->assertOk()
            ->assertJsonPath('invoices', 1)
            ->assertJsonPath('taxable', 100)
            ->assertJsonPath('by_rate.0.tax', 18);
    }
}
