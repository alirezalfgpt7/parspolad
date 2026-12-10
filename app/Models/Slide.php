<?php

namespace App\Models;

use App\Enums\SlideEffectEnum;
use App\Enums\SlideMediaTypeEnum;
use App\Enums\SlideTextAnimationEnum;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Slide extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'slider_id',
        'title_fa',
        'title_en',
        'subtitle_fa',
        'subtitle_en',
        'cta_text_fa',
        'cta_text_en',
        'cta_link',
        'media_type',
        'desktop_media',
        'mobile_media',
        'media_fit',
        'media_position',
        'mobile_media_type',
        'mobile_media_fit',
        'mobile_media_position',
        'text_position',
        'text_color',
        'subtitle_color',
        'text_border_enabled',
        'text_border_color',
        'text_border_width',
        'button_color',
        'button_text_color',
        'overlay_gradient',
        'duration_ms',
        'media_loop',
        'transition_duration_ms',
        'effect',
        'text_animation',
        'particles_enabled',
        'particles_position',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'media_type' => SlideMediaTypeEnum::class,
            'mobile_media_type' => SlideMediaTypeEnum::class,
            'effect' => SlideEffectEnum::class,
            'text_animation' => SlideTextAnimationEnum::class,
            'duration_ms' => 'integer',
            'media_loop' => 'boolean',
            'transition_duration_ms' => 'integer',
            'particles_enabled' => 'boolean',
            'text_border_enabled' => 'boolean',
            'text_border_width' => 'integer',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function slider(): BelongsTo
    {
        return $this->belongsTo(Slider::class);
    }
}
