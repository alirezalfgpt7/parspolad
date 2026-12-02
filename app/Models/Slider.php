<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Slider extends Model
{
    protected $fillable = ['key', 'title_fa', 'title_en', 'page_slug', 'is_active', 'pause_on_hover'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'pause_on_hover' => 'boolean',
        ];
    }

    public function slides(): HasMany
    {
        return $this->hasMany(Slide::class)->orderBy('sort_order');
    }
}
