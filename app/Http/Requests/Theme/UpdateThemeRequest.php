<?php

namespace App\Http\Requests\Theme;

use Illuminate\Foundation\Http\FormRequest;

class UpdateThemeRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $settings = $this->input('public_page_title_settings');
        if ($settings instanceof \stdClass) {
            $settings = (array) $settings;
        }

        if (is_string($settings)) {
            $decoded = json_decode($settings, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $settings = $decoded;
            }
        }

        if (is_array($settings)) {
            if (! array_key_exists('header_decoration', $settings)) {
                if (in_array($settings['about_header_decoration'] ?? null, ['icon', 'cube', 'none'], true)) {
                    $settings['header_decoration'] = $settings['about_header_decoration'];
                } elseif (is_bool($settings['about_show_decorative_cube'] ?? null)) {
                    $settings['header_decoration'] = $settings['about_show_decorative_cube'] ? 'cube' : 'icon';
                }
            }
            unset(
                $settings['about_header_decoration'],
                $settings['about_show_decorative_cube'],
            );
            $this->merge(['public_page_title_settings' => $settings]);
        }
    }

    public function authorize(): bool
    {
        return $this->user()?->can('theme.manage') || $this->user()?->hasRole(['super_admin', 'admin']);
    }

    public function rules(): array
    {
        $paletteKeys = [
            'primary',
            'secondary',
            'accent',
            'background',
            'surface',
            'text',
            'headerBg',
            'headerText',
            'footerBg',
            'footerText',
            'buttonBg',
            'buttonText',
            'link',
        ];
        $paletteKeyList = implode(',', $paletteKeys);
        $rules = [
            'active_preset_slug' => ['required', 'string', 'max:80'],
            'default_mode' => ['required', 'in:light,dark'],
            'active_palette' => ['required', 'array:'.$paletteKeyList],
            'design_style' => ['sometimes', 'required', 'in:industrial,modern,glass'],
            'button_shape' => ['sometimes', 'required', 'in:rounded,pill,square'],
            'button_effect' => ['sometimes', 'required', 'in:shimmer,liquid,glow,plain'],
            'landing_theme_enabled' => ['required', 'boolean'],
            'landing_palette' => ['required', 'array:'.$paletteKeyList],
            'landing_design_style' => ['sometimes', 'required', 'in:industrial,modern,glass'],
            'landing_button_shape' => ['sometimes', 'required', 'in:rounded,pill,square'],
            'landing_button_effect' => ['sometimes', 'required', 'in:shimmer,liquid,glow,plain'],
            'landing_header_settings' => [
                'sometimes',
                'required',
                'array:border_color,mode,color_source,info_bar_background_color,info_bar_text_color,menu_bar_background_color,menu_bar_text_color,radius,blur,wave_colors,wave_bottom_color',
            ],
            'landing_header_settings.border_color' => ['required_with:landing_header_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.mode' => ['required_with:landing_header_settings', 'in:glass,solid'],
            'landing_header_settings.color_source' => ['sometimes', 'in:theme,custom'],
            'landing_header_settings.info_bar_background_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.info_bar_text_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.menu_bar_background_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.menu_bar_text_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.radius' => ['required_with:landing_header_settings', 'integer', 'between:0,36'],
            'landing_header_settings.blur' => ['required_with:landing_header_settings', 'integer', 'between:0,32'],
            'landing_header_settings.wave_colors' => ['sometimes', 'array', 'size:3'],
            'landing_header_settings.wave_colors.0' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.wave_colors.1' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.wave_colors.2' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'landing_header_settings.wave_bottom_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings' => [
                'sometimes',
                'required',
                'array:background_color,title_color,subtitle_color,border_color,wave_color,wave_colors,icon_name,icon_color,icon_background_color,radius,min_height,title_font_size,subtitle_font_size,badge_font_size,title_font_family,subtitle_font_family,brand_box_size,icon_box_size,icon_size,padding_top,padding_bottom,content_alignment,show_brand_logo,show_title,show_subtitle,show_badge,show_icon,header_decoration,wave_enabled',
            ],
            'public_page_title_settings.background_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.title_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.subtitle_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.border_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.wave_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.wave_colors' => ['sometimes', 'array', 'size:3'],
            'public_page_title_settings.wave_colors.0' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.wave_colors.1' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.wave_colors.2' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.icon_name' => ['required_with:public_page_title_settings', 'string', 'max:80'],
            'public_page_title_settings.icon_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.icon_background_color' => ['required_with:public_page_title_settings', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'public_page_title_settings.radius' => ['required_with:public_page_title_settings', 'integer', 'between:0,48'],
            'public_page_title_settings.min_height' => ['sometimes', 'integer', 'between:0,360'],
            'public_page_title_settings.title_font_size' => ['sometimes', 'integer', 'between:18,56'],
            'public_page_title_settings.subtitle_font_size' => ['sometimes', 'integer', 'between:12,28'],
            'public_page_title_settings.badge_font_size' => ['sometimes', 'integer', 'between:10,20'],
            'public_page_title_settings.title_font_family' => ['sometimes', 'in:inherit,vazirmatn,ibm-plex-arabic,noto-naskh,lalezar,plus-jakarta,jetbrains-mono'],
            'public_page_title_settings.subtitle_font_family' => ['sometimes', 'in:inherit,vazirmatn,ibm-plex-arabic,noto-naskh,lalezar,plus-jakarta,jetbrains-mono'],
            'public_page_title_settings.brand_box_size' => ['sometimes', 'integer', 'between:44,112'],
            'public_page_title_settings.icon_box_size' => ['sometimes', 'integer', 'between:44,112'],
            'public_page_title_settings.icon_size' => ['sometimes', 'integer', 'between:16,72'],
            'public_page_title_settings.padding_top' => ['sometimes', 'integer', 'between:0,120'],
            'public_page_title_settings.padding_bottom' => ['sometimes', 'integer', 'between:0,240'],
            'public_page_title_settings.content_alignment' => ['sometimes', 'in:top,center,bottom'],
            'public_page_title_settings.show_brand_logo' => ['sometimes', 'boolean'],
            'public_page_title_settings.show_title' => ['sometimes', 'boolean'],
            'public_page_title_settings.show_subtitle' => ['sometimes', 'boolean'],
            'public_page_title_settings.show_badge' => ['sometimes', 'boolean'],
            'public_page_title_settings.show_icon' => ['sometimes', 'boolean'],
            'public_page_title_settings.header_decoration' => ['sometimes', 'in:icon,cube,none'],
            'public_page_title_settings.wave_enabled' => ['required_with:public_page_title_settings', 'boolean'],
            'admin_palette' => ['sometimes', 'required', 'array:'.$paletteKeyList],
            'admin_design_style' => ['sometimes', 'required', 'in:industrial,modern,glass'],
            'admin_button_shape' => ['sometimes', 'required', 'in:rounded,pill,square'],
            'admin_button_effect' => ['sometimes', 'required', 'in:shimmer,liquid,glow,plain'],
        ];

        foreach ($paletteKeys as $key) {
            $requiredColor = in_array($key, ['primary', 'secondary', 'accent'], true);
            $rules["active_palette.{$key}"] = [$requiredColor ? 'required' : 'sometimes', 'string', 'max:20'];
            $rules["landing_palette.{$key}"] = [$requiredColor ? 'required' : 'sometimes', 'string', 'max:20'];
            $rules["admin_palette.{$key}"] = [
                $requiredColor ? 'required_with:admin_palette' : 'sometimes',
                'string',
                'max:20',
            ];
        }

        return $rules;
    }
}
