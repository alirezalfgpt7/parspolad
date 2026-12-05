<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $page = DB::table('pages')
            ->where('slug', 'about')
            ->first(['id', 'metadata']);

        if ($page === null) {
            return;
        }

        $metadata = json_decode((string) $page->metadata, true);
        if (
            ! is_array($metadata)
            || ($metadata['image_url'] ?? null) !== '/images/factory_ahvaz_exterior_1794834721582.jpg'
        ) {
            return;
        }

        unset($metadata['image_url']);

        DB::table('pages')
            ->where('id', $page->id)
            ->update([
                'metadata' => json_encode($metadata, JSON_THROW_ON_ERROR),
                'updated_at' => now(),
            ]);
    }

    public function down(): void
    {
        // The image was not verified as a company asset and should not be restored.
    }
};
