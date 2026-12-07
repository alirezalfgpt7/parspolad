<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration {
    public function up(): void
    {
        $path = resource_path('js/data/portal-localization.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read localization data at [{$path}].");
        }

        $defaults = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($defaults as $key => $value) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                [
                    'group' => 'site',
                    'value' => json_encode($value, JSON_THROW_ON_ERROR),
                    'is_encrypted' => false,
                ],
            );
        }
    }

    public function down(): void
    {
        $path = resource_path('js/data/portal-localization.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read localization data at [{$path}].");
        }

        $defaults = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($defaults as $key => $value) {
            Setting::query()
                ->where('group', 'site')
                ->where('key', $key)
                ->where('value', json_encode($value, JSON_THROW_ON_ERROR))
                ->delete();
        }
    }
};
