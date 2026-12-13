<?php

namespace App\Services;

use App\Http\Resources\ThemeSettingResource;
use App\Models\Banner;
use App\Models\Contract;
use App\Models\Department;
use App\Models\Kpi;
use App\Models\License;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Partner;
use App\Models\Product;
use App\Models\ProjectCategory;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Slider;
use App\Models\TeamMember;
use App\Models\ThemePreset;
use App\Models\ThemeSetting;
use Illuminate\Http\Request;

class BootstrapService
{
    public function getPublicBootstrap(Request $request, PrivateDownloadUrl $downloadUrls): array
    {
        ThemePreset::ensureBuiltInPresets();
        $themeSettings = ThemeSetting::query()->first();
        $clientProfile = $request->query('profile') === 'client';
        $contracts = collect();
        $licenses = collect();

        if (! $clientProfile) {
            $contracts = Contract::query()->orderByDesc('start_year')->get();
            $contractUrls = $downloadUrls->resolveMany(
                $contracts->map(fn (Contract $contract): array => [
                    'url' => $contract->document_url,
                    'requires_auth' => (bool) $contract->requires_auth,
                ]),
                $request,
            );
            $contracts = $contracts->map(fn (Contract $contract, int $index): array => [
                ...$contract->toArray(),
                'document_url' => $contractUrls[$index] ?? null,
            ]);

            $licenses = License::query()->orderBy('id')->get();
            $licenseUrls = $downloadUrls->resolveMany(
                $licenses->map(fn (License $license): array => [
                    'url' => $license->document_url,
                    'requires_auth' => (bool) $license->requires_auth,
                ]),
                $request,
            );
            $licenses = $licenses->map(fn (License $license, int $index): array => [
                ...$license->toArray(),
                'document_url' => $licenseUrls[$index] ?? null,
            ]);
        }

        return [
            'theme_presets' => ThemePreset::query()->orderBy('id')->get(),
            'theme_settings' => $themeSettings
                ? (new ThemeSettingResource($themeSettings))->toArray($request)
                : null,
            'sliders' => Slider::query()->with(['slides' => fn ($q) => $q->where('is_active', true)])->where('is_active', true)->get(),
            'menus' => Menu::query()->with('items')->get(),
            'kpis' => $clientProfile ? [] : Kpi::query()->orderBy('sort_order')->get(),
            'project_categories' => ProjectCategory::query()->orderBy('id')->get(),
            'contracts' => $contracts,
            'licenses' => $licenses,
            'services' => Service::query()->orderBy('sort_order')->get(),
            'products' => $clientProfile ? [] : Product::query()->orderBy('id')->get(),
            'departments' => $clientProfile ? [] : Department::query()->orderBy('sort_order')->orderBy('id')->get(),
            'team_members' => $clientProfile ? [] : TeamMember::query()->with('department')->orderBy('sort_order')->orderBy('id')->get(),
            'partners' => $clientProfile ? [] : Partner::query()->where('is_active', true)->orderBy('id')->get(),
            'pages' => Page::query()->orderBy('id')->get(),
            'banners' => Banner::query()->where('is_active', true)->orderBy('id')->get(),
            'settings' => $this->groupedPublicSettings(),
        ];
    }

    private function groupedPublicSettings(): array
    {
        $rows = Setting::query()->whereIn('group', [
            'company',
            'map',
            'seo',
            'site',
            'login',
            'appearance',
            'logos',
            'pages_config',
            'preloader',
            'media',
        ])->get();
        $result = [];
        foreach ($rows as $row) {
            $decoded = json_decode((string) $row->value, true);
            $result[$row->group][$row->key] = json_last_error() === JSON_ERROR_NONE ? $decoded : $row->value;
        }
        $result['site']['allow_registration'] ??= false;
        $defaultMobileQuickNav = [
            ['id' => 'home', 'label_fa' => 'خانه', 'label_en' => 'Home', 'icon' => 'Home', 'href' => '/', 'is_active' => true, 'sort_order' => 0],
            ['id' => 'projects', 'label_fa' => 'پروژه‌ها', 'label_en' => 'Projects', 'icon' => 'FolderKanban', 'href' => '/projects', 'is_active' => true, 'sort_order' => 1],
            ['id' => 'products', 'label_fa' => 'تجهیزات', 'label_en' => 'Equipment', 'icon' => 'Boxes', 'href' => '/machinery', 'is_active' => true, 'sort_order' => 2],
            ['id' => 'organization', 'label_fa' => 'ساختار', 'label_en' => 'Organization', 'icon' => 'Building2', 'href' => '/org-chart', 'is_active' => true, 'sort_order' => 3],
            ['id' => 'contact', 'label_fa' => 'تماس', 'label_en' => 'Contact', 'icon' => 'Phone', 'href' => '/contact', 'is_active' => true, 'sort_order' => 4],
            ['id' => 'about', 'label_fa' => 'درباره ما', 'label_en' => 'About', 'icon' => 'Eye', 'href' => '/about', 'is_active' => true, 'sort_order' => 5],
            ['id' => 'services', 'label_fa' => 'خدمات', 'label_en' => 'Services', 'icon' => 'Wrench', 'href' => '/services', 'is_active' => true, 'sort_order' => 6],
            ['id' => 'news', 'label_fa' => 'اخبار', 'label_en' => 'News', 'icon' => 'FileCheck2', 'href' => '/news', 'is_active' => true, 'sort_order' => 7],
        ];
        $mobileQuickNav = $result['site']['mobile_quick_nav'] ?? null;
        if (! is_array($mobileQuickNav) || ! array_filter(
            $mobileQuickNav,
            static fn ($item): bool => is_array($item) && (bool) ($item['is_active'] ?? false),
        )) {
            $mobileQuickNav = $defaultMobileQuickNav;
        } else {
            $legacyIds = ['home', 'projects', 'products', 'organization', 'contact'];
            $storedIds = array_column($mobileQuickNav, 'id');
            sort($legacyIds);
            sort($storedIds);
            if ($storedIds === $legacyIds) {
                $mobileQuickNav = array_merge($mobileQuickNav, array_slice($defaultMobileQuickNav, 5));
            }
        }
        $result['site']['mobile_quick_nav'] = $mobileQuickNav;
        $result['preloader'] = app(PrivateDownloadUrl::class)->resolvePreloaderMediaSettings($result['preloader'] ?? []);

        return $result;
    }
}
