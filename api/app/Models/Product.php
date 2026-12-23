<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'sku', 'hsn_code', 'unit', 'price', 'gst_rate', 'stock_qty', 'reorder_level', 'active',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'gst_rate' => 'decimal:2',
            'stock_qty' => 'integer',
            'reorder_level' => 'integer',
            'active' => 'boolean',
        ];
    }

    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class)->latest('id');
    }

    public function scopeLowStock(Builder $query): Builder
    {
        return $query->where('active', true)->whereColumn('stock_qty', '<=', 'reorder_level');
    }
}
