<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

abstract class ContentCategory extends Model
{
    use SoftDeletes;

    protected $table = 'categories';

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function categoryType(): string
    {
        return static::CATEGORY_TYPE;
    }

    protected static function booted(): void
    {
        static::addGlobalScope('category_type', fn (Builder $query) => $query
            ->where($query->getModel()->qualifyColumn('category_type'), static::CATEGORY_TYPE));

        static::creating(function (ContentCategory $category): void {
            $category->category_type = static::CATEGORY_TYPE;
        });
    }
}
