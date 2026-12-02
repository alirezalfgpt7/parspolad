<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('slides', function (Blueprint $table): void {
            $table->string('mobile_media_type', 16)->default('image');
            $table->string('mobile_media_fit', 16)->default('cover');
            $table->string('mobile_media_position', 16)->default('center');
        });

        DB::table('slides')
            ->select(['id', 'mobile_media', 'media_fit', 'media_position'])
            ->orderBy('id')
            ->chunkById(100, function ($slides): void {
                foreach ($slides as $slide) {
                    $url = trim((string) $slide->mobile_media);
                    $fragment = parse_url($url, PHP_URL_FRAGMENT);
                    $path = parse_url($url, PHP_URL_PATH);
                    $mobileMediaType = strtolower((string) $fragment) === 'video'
                        || preg_match('/\.(mp4|webm|ogg|mov)$/i', (string) $path) === 1
                        ? 'video'
                        : 'image';

                    DB::table('slides')->where('id', $slide->id)->update([
                        'mobile_media_type' => $mobileMediaType,
                        'mobile_media_fit' => $slide->media_fit,
                        'mobile_media_position' => $slide->media_position,
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('slides', function (Blueprint $table): void {
            $table->dropColumn([
                'mobile_media_type',
                'mobile_media_fit',
                'mobile_media_position',
            ]);
        });
    }
};
