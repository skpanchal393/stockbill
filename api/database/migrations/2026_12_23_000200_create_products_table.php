<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('sku', 40)->unique();
            $table->string('hsn_code', 10)->nullable();
            $table->string('unit', 10)->default('pcs');
            $table->decimal('price', 12, 2);
            $table->decimal('gst_rate', 5, 2)->default(18);
            $table->integer('stock_qty')->default(0);
            $table->integer('reorder_level')->default(5);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
