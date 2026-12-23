<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccessControlTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_returns_a_token_that_works(): void
    {
        User::factory()->create(['email' => 'staff@test.dev', 'password' => 'Password@123']);

        $token = $this->postJson('/api/login', ['email' => 'staff@test.dev', 'password' => 'Password@123'])
            ->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('email', 'staff@test.dev');
    }

    public function test_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'staff@test.dev']);
        $this->postJson('/api/login', ['email' => 'staff@test.dev', 'password' => 'nope'])->assertUnprocessable();
    }

    public function test_guests_cannot_reach_the_api(): void
    {
        $this->getJson('/api/products')->assertUnauthorized();
    }

    public function test_staff_can_read_products_but_not_change_them(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $product = Product::factory()->create();

        $this->getJson('/api/products')->assertOk()->assertJsonPath('total', 1);
        $this->putJson("/api/products/{$product->id}", ['price' => 1])->assertForbidden();
        $this->postJson("/api/products/{$product->id}/stock", ['type' => 'in', 'quantity' => 5])->assertForbidden();
        $this->getJson('/api/reports/gst?from=2026-01-01&to=2026-12-31')->assertForbidden();
    }

    public function test_admin_creates_product_with_opening_stock_movement(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $id = $this->postJson('/api/products', [
            'name' => 'LED Bulb', 'sku' => 'LED-9W', 'price' => 120, 'gst_rate' => 12, 'stock_qty' => 30,
        ])->assertCreated()->assertJsonPath('stock_qty', 30)->json('id');

        $this->assertDatabaseHas('stock_movements', ['product_id' => $id, 'type' => 'in', 'quantity' => 30, 'note' => 'Opening stock']);
        $this->postJson('/api/products', ['name' => 'Dup', 'sku' => 'LED-9W', 'price' => 1])->assertUnprocessable();
    }

    public function test_low_stock_filter(): void
    {
        Sanctum::actingAs(User::factory()->create());
        Product::factory()->create(['stock_qty' => 2, 'reorder_level' => 5]);
        Product::factory()->create(['stock_qty' => 50, 'reorder_level' => 5]);

        $this->getJson('/api/products?low_stock=1')->assertOk()->assertJsonPath('total', 1);
    }
}
