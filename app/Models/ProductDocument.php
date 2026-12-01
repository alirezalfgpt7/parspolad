<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductDocument extends Model
{
    protected $fillable = [
        'product_id',
        'title_fa',
        'title_en',
        'file_url',
        'file_type',
        'requires_auth',
        'sort_order',
    ];

    protected function casts(): array
    {
        return ['requires_auth' => 'boolean'];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
