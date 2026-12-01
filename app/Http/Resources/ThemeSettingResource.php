<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ThemeSettingResource extends JsonResource
{
    private const DEFAULT_LANDING_HEADER_SETTINGS = [
        'border_color' => '#E2E8F0',
        'mode' => 'glass',
        'color_source' => 'theme',
        'info_bar_background_color' => '#FFFFFF',
        'info_bar_text_color' => '#0F172A',
        'menu_bar_background_color' => '#FFFFFF',
        'menu_bar_text_color' => '#0F172A',
        'radius' => 18,
        'blur' => 20,
        'wave_colors' => ['#DC2626', '#DC2626', '#DC2626'],
        'wave_bottom_color' => '#EF4444',
    ];

    private const DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS = [
        'background_color' => '#0F172A',
        'title_color' => '#FFFFFF',
        'subtitle_color' => '#CBD5E1',
        'border_color' => '#334155',
        'wave_color' => '#DC2626',
        'wave_colors' => ['#DC2626', '#DC2626', '#DC2626'],
        'icon_name' => 'Globe',
        'icon_color' => '#F8FAFC',
        'icon_background_color' => '#1E293B',
        'radius' => 24,
        'min_height' => 176,
        'title_font_size' => 30,
        'subtitle_font_size' => 14,
        'badge_font_size' => 12,
        'title_font_family' => 'inherit',
        'subtitle_font_family' => 'inherit',
        'brand_box_size' => 80,
        'icon_box_size' => 80,
        'icon_size' => 36,
        'padding_top' => 32,
        'padding_bottom' => 64,
        'content_alignment' => 'center',
        'show_brand_logo' => true,
        'show_title' => true,
        'show_subtitle' => true,
        'show_badge' => true,
        'show_icon' => true,
        'header_decoration' => 'icon',
        'wave_enabled' => true,
    ];

    private const DEFAULT_PALETTE = [
        'primary' => '#B91C1C',
        'secondary' => '#1E293B',
        'accent' => '#D97706',
        'background' => '#F8FAFC',
        'surface' => '#FFFFFF',
        'text' => '#0F172A',
        'headerBg' => '#FFFFFF',
        'headerText' => '#0F172A',
        'footerBg' => '#0F172A',
        'footerText' => '#F8FAFC',
        'buttonBg' => '#B91C1C',
        'buttonText' => '#FFFFFF',
        'link' => '#B91C1C',
    ];

    public function toArray(Request $request): array
    {
        $landingPalette = $this->normalizePalette($this->landing_palette);
        $activePalette = $this->normalizePalette($this->active_palette, $landingPalette);
        $adminPalette = $this->normalizePalette($this->admin_palette, $activePalette);
        $landingHeaderSettings = array_replace(
            self::DEFAULT_LANDING_HEADER_SETTINGS,
            $this->landing_header_settings ?? [],
        );
        if (! in_array($landingHeaderSettings['color_source'], ['theme', 'custom'], true)) {
            $landingHeaderSettings['color_source'] = 'theme';
        }
        foreach ([
            'info_bar_background_color',
            'info_bar_text_color',
            'menu_bar_background_color',
            'menu_bar_text_color',
        ] as $colorKey) {
            if (! is_string($landingHeaderSettings[$colorKey])
                || preg_match('/^#[0-9A-Fa-f]{6}$/', $landingHeaderSettings[$colorKey]) !== 1) {
                $landingHeaderSettings[$colorKey] = self::DEFAULT_LANDING_HEADER_SETTINGS[$colorKey];
            }
        }
        $landingWaveColors = $landingHeaderSettings['wave_colors'] ?? null;
        $landingHeaderSettings['wave_colors'] = $this->normalizeWaveColors(
            is_array($landingWaveColors) ? $landingWaveColors : null,
            '#DC2626',
        );
        if (! is_string($landingHeaderSettings['wave_bottom_color'])
            || preg_match('/^#[0-9A-Fa-f]{6}$/', $landingHeaderSettings['wave_bottom_color']) !== 1) {
            $landingHeaderSettings['wave_bottom_color'] = '#EF4444';
        }
        $storedPublicPageTitleSettings = $this->public_page_title_settings ?? [];
        $publicPageTitleSettings = array_replace(
            self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
            $storedPublicPageTitleSettings,
        );
        if (! array_key_exists('brand_box_size', $storedPublicPageTitleSettings)
            && is_numeric($storedPublicPageTitleSettings['icon_box_size'] ?? null)) {
            $publicPageTitleSettings['brand_box_size'] = $storedPublicPageTitleSettings['icon_box_size'];
        }
        if (! array_key_exists('padding_top', $storedPublicPageTitleSettings)
            || ! array_key_exists('padding_bottom', $storedPublicPageTitleSettings)) {
            $legacyHeight = is_numeric($storedPublicPageTitleSettings['min_height'] ?? null)
                ? (float) $storedPublicPageTitleSettings['min_height']
                : self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS['min_height'];
            $legacyIconBoxSize = is_numeric($storedPublicPageTitleSettings['icon_box_size'] ?? null)
                ? (float) $storedPublicPageTitleSettings['icon_box_size']
                : self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS['icon_box_size'];
            $legacyVerticalPadding = max(8, (int) round(($legacyHeight - $legacyIconBoxSize) / 3));
            $publicPageTitleSettings['padding_top'] ??= $legacyVerticalPadding;
            $publicPageTitleSettings['padding_bottom'] ??= $legacyVerticalPadding * 2;
        }
        $legacyWaveColor = $publicPageTitleSettings['wave_color'] ?? '#DC2626';
        if (! is_string($legacyWaveColor) || preg_match('/^#[0-9A-Fa-f]{6}$/', $legacyWaveColor) !== 1) {
            $legacyWaveColor = '#DC2626';
        }
        $publicWaveColors = $publicPageTitleSettings['wave_colors'] ?? null;
        $publicPageTitleSettings['wave_colors'] = $this->normalizeWaveColors(
            is_array($publicWaveColors) ? $publicWaveColors : null,
            $legacyWaveColor,
        );
        $publicPageTitleSettings['wave_color'] = $publicPageTitleSettings['wave_colors'][0];
        foreach ([
            'min_height' => [0, 360],
            'title_font_size' => [18, 56],
            'subtitle_font_size' => [12, 28],
            'badge_font_size' => [10, 20],
            'brand_box_size' => [44, 112],
            'icon_box_size' => [44, 112],
            'icon_size' => [16, 72],
            'padding_top' => [0, 120],
            'padding_bottom' => [0, 240],
        ] as $key => [$min, $max]) {
            $value = $publicPageTitleSettings[$key] ?? null;
            $publicPageTitleSettings[$key] = is_numeric($value)
                ? (int) min($max, max($min, (float) $value))
                : self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS[$key];
        }
        if (! in_array($publicPageTitleSettings['content_alignment'], ['top', 'center', 'bottom'], true)) {
            $publicPageTitleSettings['content_alignment'] = self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS['content_alignment'];
        }
        if (! array_key_exists('header_decoration', $storedPublicPageTitleSettings)) {
            if (in_array($storedPublicPageTitleSettings['about_header_decoration'] ?? null, ['icon', 'cube', 'none'], true)) {
                $publicPageTitleSettings['header_decoration'] = $storedPublicPageTitleSettings['about_header_decoration'];
            } elseif (is_bool($storedPublicPageTitleSettings['about_show_decorative_cube'] ?? null)) {
                $publicPageTitleSettings['header_decoration'] = $storedPublicPageTitleSettings['about_show_decorative_cube']
                    ? 'cube'
                    : 'icon';
            }
        }
        unset(
            $publicPageTitleSettings['about_header_decoration'],
            $publicPageTitleSettings['about_show_decorative_cube'],
        );
        if (! in_array($publicPageTitleSettings['header_decoration'], ['icon', 'cube', 'none'], true)) {
            $publicPageTitleSettings['header_decoration'] = self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS['header_decoration'];
        }
        foreach ([
            'show_brand_logo',
            'show_title',
            'show_subtitle',
            'show_badge',
            'show_icon',
            'wave_enabled',
        ] as $key) {
            if (! is_bool($publicPageTitleSettings[$key])) {
                $publicPageTitleSettings[$key] = self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS[$key];
            }
        }
        $allowedFonts = ['inherit', 'vazirmatn', 'ibm-plex-arabic', 'noto-naskh', 'lalezar', 'plus-jakarta', 'jetbrains-mono'];
        foreach (['title_font_family', 'subtitle_font_family'] as $key) {
            if (! in_array($publicPageTitleSettings[$key] ?? null, $allowedFonts, true)) {
                $publicPageTitleSettings[$key] = self::DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS[$key];
            }
        }

        return [
            'active_preset_slug' => $this->active_preset_slug,
            'default_mode' => $this->default_mode,
            'active_palette' => $activePalette,
            'design_style' => $this->design_style,
            'button_shape' => $this->button_shape,
            'button_effect' => $this->button_effect ?? 'shimmer',
            'landing_theme_enabled' => (bool) $this->landing_theme_enabled,
            'landing_palette' => $landingPalette,
            'landing_design_style' => $this->landing_design_style ?? $this->design_style,
            'landing_button_shape' => $this->landing_button_shape ?? $this->button_shape,
            'landing_button_effect' => $this->landing_button_effect ?? $this->button_effect ?? 'shimmer',
            'landing_header_settings' => $landingHeaderSettings,
            'public_page_title_settings' => $publicPageTitleSettings,
            'admin_palette' => $adminPalette,
            'admin_design_style' => $this->admin_design_style ?? $this->design_style,
            'admin_button_shape' => $this->admin_button_shape ?? $this->button_shape,
            'admin_button_effect' => $this->admin_button_effect ?? $this->button_effect ?? 'shimmer',
        ];
    }

    private function normalizePalette(?array $palette, ?array $fallback = null): array
    {
        $palette = array_intersect_key($palette ?? [], self::DEFAULT_PALETTE);
        $palette = array_filter(
            $palette,
            static fn ($value): bool => is_string($value)
                && trim($value) !== ''
                && strtolower(trim($value)) !== 'undefined',
        );

        return array_replace(self::DEFAULT_PALETTE, $fallback ?? [], $palette);
    }

    private function normalizeWaveColors(?array $colors, string $fallback): array
    {
        $colors = array_values(array_filter(
            $colors ?? [],
            static fn ($color): bool => is_string($color)
                && preg_match('/^#[0-9A-Fa-f]{6}$/', $color) === 1,
        ));
        $colors = array_slice($colors, 0, 3);

        while (count($colors) < 3) {
            $colors[] = $fallback;
        }

        return $colors;
    }
}
