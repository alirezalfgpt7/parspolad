<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Banner extends Model
{
    use HasFactory, SoftDeletes;

    public const HOMEPAGE_PLACEMENTS = [
        'landing_mid',
        'home',
        'home_before_performance',
        'home_after_performance',
        'home_after_capabilities',
        'home_after_products',
        'home_after_spotlight',
        'home_after_projects',
        'home_after_partners',
        'home_after_news',
    ];

    protected $fillable = [
        'title_fa',
        'title_en',
        'subtitle_fa',
        'subtitle_en',
        'cta_text_fa',
        'cta_text_en',
        'cta_link',
        'image_url',
        'placement',
        'height_preset',
        'margin_top_preset',
        'margin_bottom_preset',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }
}
