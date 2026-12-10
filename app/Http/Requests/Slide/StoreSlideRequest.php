<?php

namespace App\Http\Requests\Slide;

use App\Enums\SlideEffectEnum;
use App\Enums\SlideTextAnimationEnum;
use App\Support\SlideMediaType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Validation\Validator;

class StoreSlideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('slider.manage') || $this->user()?->hasRole(['super_admin', 'admin', 'editor']);
    }

    public function rules(): array
    {
        return [
            'slider_id' => ['required', 'integer', 'exists:sliders,id'],
            'title_fa' => ['required', 'string', 'max:255'],
            'title_en' => ['required', 'string', 'max:255'],
            'subtitle_fa' => ['nullable', 'string', 'max:500'],
            'subtitle_en' => ['nullable', 'string', 'max:500'],
            'cta_text_fa' => ['nullable', 'string', 'max:120'],
            'cta_text_en' => ['nullable', 'string', 'max:120'],
            'cta_link' => ['nullable', 'string', 'max:255'],
            'media_type' => ['required', 'in:image,video'],
            'desktop_media' => ['required', 'string', 'max:255'],
            'mobile_media' => ['nullable', 'string', 'max:255'],
            'mobile_media_type' => ['sometimes', 'nullable', 'required_with:mobile_media', 'in:image,video'],
            'media_fit' => ['sometimes', 'in:cover,contain,fill'],
            'media_position' => ['sometimes', 'in:center,top,bottom,left,right'],
            'mobile_media_fit' => ['sometimes', 'in:cover,contain,fill'],
            'mobile_media_position' => ['sometimes', 'in:center,top,bottom,left,right'],
            'text_position' => ['required', 'in:right,center,left'],
            'text_color' => ['required', 'string', 'max:20'],
            'subtitle_color' => ['nullable', 'string', 'max:20'],
            'text_border_enabled' => ['sometimes', 'boolean'],
            'text_border_color' => ['sometimes', 'string', 'max:20'],
            'text_border_width' => ['sometimes', 'integer', 'min:1', 'max:12'],
            'button_color' => ['required', 'string', 'max:20'],
            'button_text_color' => ['nullable', 'string', 'max:20'],
            'overlay_gradient' => ['nullable', 'string', 'max:255'],
            'duration_ms' => ['required', 'integer', 'min:3000', 'max:30000'],
            'media_loop' => ['sometimes', 'boolean'],
            'transition_duration_ms' => ['sometimes', 'integer', 'min:500', 'max:5000'],
            'effect' => ['required', new Enum(SlideEffectEnum::class)],
            'text_animation' => ['required', new Enum(SlideTextAnimationEnum::class)],
            'particles_enabled' => ['boolean'],
            'particles_position' => ['sometimes', 'in:over,under'],
            'sort_order' => ['integer', 'min:0'],
            'is_active' => ['boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $normalized = [];
        foreach (['desktop_media', 'mobile_media'] as $field) {
            $url = $this->input($field);
            if (is_string($url) && filled($url)) {
                $resolvedUrl = SlideMediaType::resolvePublicUrl($url);
                if ($resolvedUrl !== null) {
                    $normalized[$field] = $resolvedUrl;
                }
            }
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }

        if (! $this->filled('mobile_media_type')) {
            $this->merge([
                'mobile_media_type' => $this->filled('mobile_media')
                    ? SlideMediaType::infer($this->input('mobile_media'))
                    : 'image',
            ]);
        }

        if ($this->input('cta_link') === null && $this->exists('cta_link')) {
            $this->merge(['cta_link' => '']);
        }
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $desktopMedia = $this->input('desktop_media');
            $desktopType = $this->input('media_type');
            if (is_string($desktopMedia) && is_string($desktopType) && ! SlideMediaType::matches($desktopMedia, $desktopType)) {
                $validator->errors()->add('desktop_media', 'نوع رسانه دسکتاپ با فایل انتخاب‌شده مطابقت ندارد.');
            }
            if (is_string($desktopMedia) && SlideMediaType::resolvePublicUrl($desktopMedia) === null) {
                $validator->errors()->add('desktop_media', 'رسانه دسکتاپ عمومی یا در دسترس نیست؛ فایل دیگری انتخاب کنید.');
            }

            $mobileMedia = $this->input('mobile_media');
            $mobileType = $this->input('mobile_media_type');
            if (filled($mobileMedia) && is_string($mobileType) && ! SlideMediaType::matches($mobileMedia, $mobileType)) {
                $validator->errors()->add('mobile_media', 'نوع رسانه موبایل با فایل انتخاب‌شده مطابقت ندارد.');
            }
            if (filled($mobileMedia) && is_string($mobileMedia) && SlideMediaType::resolvePublicUrl($mobileMedia) === null) {
                $validator->errors()->add('mobile_media', 'رسانه موبایل عمومی یا در دسترس نیست؛ فایل دیگری انتخاب کنید.');
            }
        });
    }
}
