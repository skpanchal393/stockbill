<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Product;
use App\Models\User;
use App\Services\InvoiceService;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(InvoiceService $invoices): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Store Admin', 'email' => 'admin@stockbill.dev', 'password' => 'Password@123']);
        User::factory()->create(['name' => 'Counter Staff', 'email' => 'staff@stockbill.dev', 'password' => 'Password@123']);

        $catalogue = [
            ['LED Bulb 9W', 'ELEC-001', '8539', 'pcs', 120, 12, 200, 20],
            ['Ceiling Fan 1200mm', 'ELEC-002', '8414', 'pcs', 2450, 18, 25, 5],
            ['Copper Wire 1.5mm (90m)', 'ELEC-003', '8544', 'roll', 1890, 18, 40, 8],
            ['Modular Switch 6A', 'ELEC-004', '8536', 'pcs', 65, 18, 300, 50],
            ['MCB 32A Double Pole', 'ELEC-005', '8536', 'pcs', 540, 18, 4, 10],
            ['PVC Conduit Pipe 20mm', 'ELEC-006', '3917', 'pcs', 85, 18, 150, 30],
            ['Extension Board 4-way', 'ELEC-007', '8536', 'pcs', 399, 18, 3, 5],
            ['Solar Panel 335W', 'SOL-001', '8541', 'pcs', 9800, 12, 12, 2],
        ];
        $products = collect($catalogue)->map(fn ($p) => Product::create(array_combine(
            ['name', 'sku', 'hsn_code', 'unit', 'price', 'gst_rate', 'stock_qty', 'reorder_level'], $p,
        )));

        $local = Customer::create(['name' => 'Shree Electricals', 'phone' => '9876543210', 'gstin' => '24ABCDE1234F1Z5', 'state_code' => '24', 'address' => 'Navrangpura, Ahmedabad']);
        $outside = Customer::create(['name' => 'Pune Power Solutions', 'phone' => '9822012345', 'gstin' => '27PQRSX6789K1Z3', 'state_code' => '27', 'address' => 'Hinjewadi, Pune']);
        $walkIn = Customer::create(['name' => 'Walk-in Customer', 'state_code' => '24']);

        $invoices->create($local, [
            ['product_id' => $products[0]->id, 'quantity' => 40],
            ['product_id' => $products[3]->id, 'quantity' => 60],
        ], $admin, now()->subDays(3)->toDateString());
        $invoices->create($outside, [
            ['product_id' => $products[7]->id, 'quantity' => 4],
            ['product_id' => $products[2]->id, 'quantity' => 6],
        ], $admin, now()->subDay()->toDateString());
        $invoices->create($walkIn, [['product_id' => $products[1]->id, 'quantity' => 1]], $admin);
    }
}
