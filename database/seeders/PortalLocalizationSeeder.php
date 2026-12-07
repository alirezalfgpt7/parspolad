<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;
use RuntimeException;

class PortalLocalizationSeeder extends Seeder
{
    public function run(): void
    {
        $path = resource_path('js/data/portal-localization.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read localization seed data at [{$path}].");
        }

        $defaults = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($defaults as $key => $value) {
            $setting = Setting::query()->firstOrNew(['key' => $key]);
            $current = json_decode((string) $setting->value, true);
            $current = is_array($current) ? $current : [];
            $setting->group = 'site';
            $setting->value = json_encode($this->fillMissing($value, $current), JSON_THROW_ON_ERROR);
            $setting->is_encrypted = false;
            $setting->save();
        }
    }

    private function fillMissing(array $defaults, array $current): array
    {
        foreach ($defaults as $key => $value) {
            if (!array_key_exists($key, $current) || $current[$key] === '' || $current[$key] === null) {
                $current[$key] = $value;
            } elseif (is_array($value) && is_array($current[$key])) {
                $current[$key] = $this->fillMissing($value, $current[$key]);
            }
        }

        return $current;
    }
}
