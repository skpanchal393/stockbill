<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => ucfirst(fake()->words(2, true)),
            'sku' => strtoupper(fake()->unique()->bothify('SKU-####??')),
            'hsn_code' => fake()->numerify('####'),
            'unit' => 'pcs',
            'price' => fake()->randomFloat(2, 50, 5000),
            'gst_rate' => 18,
            'stock_qty' => 50,
            'reorder_level' => 5,
            'active' => true,
        ];
    }
}
