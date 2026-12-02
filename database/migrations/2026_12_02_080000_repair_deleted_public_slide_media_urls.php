<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('slides')
            ->select(['id', 'desktop_media', 'mobile_media'])
            ->orderBy('id')
            ->chunkById(100, function ($slides): void {
                foreach ($slides as $slide) {
                    $updates = [];
                    foreach (['desktop_media', 'mobile_media'] as $field) {
                        $url = $slide->{$field};
                        if (! is_string($url)
                            || preg_match('~^/api/v1/media/(\d+)/(?:preview|download|thumbnail)(?:[?#].*)?$~', $url, $matches) !== 1) {
                            continue;
                        }

                        $media = DB::table('media_files')->where('id', (int) $matches[1])->first();
                        if (! $media?->deleted_at
                            || $media->requires_auth
                            || ! $media->storage_path
                            || ! Storage::disk('public')->exists($media->storage_path)) {
                            continue;
                        }

                        $replacementUrl = $media->url;
                        $fragment = parse_url($url, PHP_URL_FRAGMENT);
                        if (strtolower((string) $fragment) === 'video' && ! preg_match('/\.(mp4|webm|ogg|mov)$/i', (string) parse_url($replacementUrl, PHP_URL_PATH))) {
                            $replacementUrl .= '#video';
                        }
                        $updates[$field] = $replacementUrl;
                    }

                    if ($updates !== []) {
                        DB::table('slides')->where('id', $slide->id)->update($updates);
                    }
                }
            });
    }

    public function down(): void
    {
        // Repaired URLs cannot be safely restored to potentially expired media-library links.
    }
};
