<?php

namespace Database\Seeders;

use App\Models\ThemePreset;
use App\Models\ThemeSetting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class PortalThemeSeeder extends Seeder
{
    public function run(): void
    {
        $data = SeederData::databaseJson('portal-theme.json');

        foreach ($data['theme_presets'] as $preset) {
            SeederData::upsert(ThemePreset::class, 'slug', $preset);
        }

        $settings = ThemeSetting::query()->first() ?? new ThemeSetting;
        $settings->fill(Arr::only($data['theme_settings'], $settings->getFillable()));
        $settings->save();
    }
}
