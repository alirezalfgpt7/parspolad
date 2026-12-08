<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProjectCategory extends ContentCategory
{
    use HasFactory;

    protected const CATEGORY_TYPE = 'projects';

    protected $fillable = [
        'slug',
        'name_fa',
        'name_en',
        'icon',
        'color',
        'description_fa',
        'description_en',
        'sort_order',
        'is_active',
    ];

    public function projects(): HasMany
    {
        return $this->hasMany(Project::class, 'category_id');
    }
}
