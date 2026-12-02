<?php

namespace App\Support;

use App\Models\MediaFile;
use Illuminate\Support\Facades\Storage;

final class SlideMediaType
{
    public static function infer(?string $url): string
    {
        if (! $url) {
            return 'image';
        }

        $normalized = trim($url);
        $fragment = parse_url($normalized, PHP_URL_FRAGMENT);
        $path = parse_url($normalized, PHP_URL_PATH);

        return strtolower((string) $fragment) === 'video'
            || preg_match('/\.(mp4|webm|ogg|mov)$/i', (string) $path) === 1
            ? 'video'
            : 'image';
    }

    public static function matches(?string $url, ?string $type): bool
    {
        return $type === self::infer($url);
    }

    public static function resolvePublicUrl(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $normalizedUrl = trim($url);
        $path = parse_url($normalizedUrl, PHP_URL_PATH);
        if (! is_string($path)) {
            return $normalizedUrl;
        }

        $media = null;
        if (preg_match('~^/api/v1/media/(\d+)/(?:preview|download|thumbnail)$~', $path, $matches) === 1) {
            $media = MediaFile::withTrashed()->find((int) $matches[1]);
            if (! $media) {
                return null;
            }
        } else {
            $media = MediaFile::withTrashed()->where('url', $path)->first();
            if (! $media) {
                return $normalizedUrl;
            }

            if ($media->requires_auth || ($media->storage_path && ! Storage::disk('public')->exists($media->storage_path))) {
                return null;
            }

            return $normalizedUrl;
        }

        if ($media->requires_auth || ! $media->storage_path || ! Storage::disk('public')->exists($media->storage_path)) {
            return null;
        }

        if ($media->trashed()) {
            return $media->url;
        }

        return $normalizedUrl;
    }
}
