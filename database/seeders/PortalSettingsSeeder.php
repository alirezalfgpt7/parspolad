<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class PortalSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $data = SeederData::databaseJson('portal-settings.json');

        foreach ($data['settings'] as $group => $values) {
            foreach ($values as $key => $value) {
                Setting::query()->updateOrCreate(
                    ['key' => $key],
                    [
                        'group' => $group,
                        'value' => is_bool($value)
                            ? ($value ? 'true' : 'false')
                            : (is_scalar($value) ? (string) $value : json_encode($value, JSON_THROW_ON_ERROR)),
                        'is_encrypted' => false,
                    ],
                );
            }
        }
    }
}
