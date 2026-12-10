<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SlideResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slider_id' => $this->slider_id,
            'title_fa' => $this->title_fa,
            'title_en' => $this->title_en,
            'subtitle_fa' => $this->subtitle_fa,
            'subtitle_en' => $this->subtitle_en,
            'cta_text_fa' => $this->cta_text_fa,
            'cta_text_en' => $this->cta_text_en,
            'cta_link' => $this->cta_link,
            'media_type' => $this->media_type?->value ?? $this->media_type,
            'desktop_media' => $this->desktop_media,
            'mobile_media' => $this->mobile_media,
            'media_fit' => $this->media_fit,
            'media_position' => $this->media_position,
            'mobile_media_type' => $this->mobile_media_type?->value ?? $this->mobile_media_type,
            'mobile_media_fit' => $this->mobile_media_fit,
            'mobile_media_position' => $this->mobile_media_position,
            'text_position' => $this->text_position,
            'text_color' => $this->text_color,
            'subtitle_color' => $this->subtitle_color,
            'text_border_enabled' => (bool) $this->text_border_enabled,
            'text_border_color' => $this->text_border_color,
            'text_border_width' => (int) $this->text_border_width,
            'button_color' => $this->button_color,
            'button_text_color' => $this->button_text_color,
            'overlay_gradient' => $this->overlay_gradient,
            'duration_ms' => $this->duration_ms,
            'media_loop' => (bool) $this->media_loop,
            'transition_duration_ms' => $this->transition_duration_ms,
            'effect' => $this->effect?->value ?? $this->effect,
            'text_animation' => $this->text_animation?->value ?? $this->text_animation,
            'particles_enabled' => (bool) $this->particles_enabled,
            'particles_position' => $this->particles_position ?? 'over',
            'sort_order' => $this->sort_order,
            'is_active' => (bool) $this->is_active,
        ];
    }
}
