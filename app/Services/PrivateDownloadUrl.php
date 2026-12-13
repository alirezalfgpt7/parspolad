<?php

namespace App\Services;

use App\Models\MediaFile;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\URL;

class PrivateDownloadUrl
{
    public function resolve(
        ?string $storedUrl,
        bool $requiresAuth,
        Request $request,
        ?MediaFile $resolvedMedia = null,
    ): ?string
    {
        if (! $requiresAuth) {
            return $storedUrl;
        }

        $user = $request->user('sanctum');
        if (! $user?->is_active || ! $storedUrl || preg_match('~^/api/v1/media/(\d+)/download$~', $storedUrl, $matches) !== 1) {
            return null;
        }

        $mediaId = (int) $matches[1];
        $media = $resolvedMedia !== null && (int) $resolvedMedia->getKey() === $mediaId
            ? $resolvedMedia
            : MediaFile::query()->find($mediaId);
        if (! $media?->requires_auth) {
            return null;
        }

        return $this->signedDownloadUrl((int) $media->getKey(), $request);
    }

    /**
     * @param iterable<array{url: ?string, requires_auth: bool}> $documents
     * @return array<array-key, ?string>
     */
    public function resolveMany(iterable $documents, Request $request): array
    {
        $resolvedUrls = [];
        $mediaIds = [];
        $userCanAccessPrivateFiles = (bool) $request->user('sanctum')?->is_active;

        foreach ($documents as $key => $document) {
            $storedUrl = $document['url'] ?? null;
            if (! ($document['requires_auth'] ?? false)) {
                $resolvedUrls[$key] = $storedUrl;

                continue;
            }

            if (
                ! $userCanAccessPrivateFiles
                || ! is_string($storedUrl)
                || preg_match('~^/api/v1/media/(\d+)/download$~', $storedUrl, $matches) !== 1
            ) {
                $resolvedUrls[$key] = null;

                continue;
            }

            $mediaIds[$key] = (int) $matches[1];
        }

        if ($mediaIds === []) {
            return $resolvedUrls;
        }

        $validMediaIds = MediaFile::query()
            ->whereIn('id', array_values($mediaIds))
            ->where('requires_auth', true)
            ->pluck('id')
            ->map(static fn ($id): int => (int) $id)
            ->all();
        $validMediaIds = array_fill_keys($validMediaIds, true);

        foreach ($mediaIds as $key => $mediaId) {
            $resolvedUrls[$key] = isset($validMediaIds[$mediaId])
                ? $this->signedDownloadUrl($mediaId, $request)
                : null;
        }

        return $resolvedUrls;
    }

    public function preview(MediaFile $media, Request $request): ?string
    {
        if ($media->requires_auth) {
            if (! $request->user('sanctum')?->is_active) {
                return null;
            }

            $params = ['media' => $media->id];
            if ($media->remove_white_background) {
                $params['remove_white_background'] = 1;
            }

            return URL::temporarySignedRoute(
                'media.preview',
                $this->previewExpiration($request),
                $params,
            );
        }

        $params = ['media' => $media->id];
        if ($media->remove_white_background) {
            $params['remove_white_background'] = 1;
        }

        return route('media.preview', $params, false);
    }

    public function resolvePreloaderMediaSettings(array $settings): array
    {
        foreach (['initial', 'internal'] as $mode) {
            if (! is_array($settings[$mode] ?? null)) {
                continue;
            }

            foreach (['logo_url', 'background_image'] as $field) {
                $storedUrl = $settings[$mode][$field] ?? null;
                if (! is_string($storedUrl) || ! str_starts_with($storedUrl, '/storage/')) {
                    continue;
                }

                $media = MediaFile::query()
                    ->where('url', $storedUrl)
                    ->where('requires_auth', false)
                    ->first();

                if (! $media) {
                    continue;
                }

                $isVideo = str_starts_with($media->mime_type, 'video/');
                $previewParams = ['media' => $media->id];
                if ($media->remove_white_background) {
                    $previewParams['remove_white_background'] = 1;
                }
                $previewUrl = route('media.preview', $previewParams, false);

                $settings[$mode][$field] = $isVideo ? "{$previewUrl}#video" : $previewUrl;
            }
        }

        return $settings;
    }

    public function thumbnail(MediaFile $media, Request $request): ?string
    {
        if ($media->requires_auth) {
            if (! $request->user('sanctum')?->is_active) {
                return null;
            }

            $params = ['media' => $media->id];
            if ($media->remove_white_background) {
                $params['remove_white_background'] = 1;
            }

            return URL::temporarySignedRoute(
                'media.thumbnail',
                $this->previewExpiration($request),
                $params,
            );
        }

        $params = ['media' => $media->id];
        if ($media->remove_white_background) {
            $params['remove_white_background'] = 1;
        }

        return route('media.thumbnail', $params, false);
    }

    private function previewExpiration(Request $request): Carbon
    {
        return now()->startOfHour()->addHours($request->is('api/v1/admin/*') ? 2 : 1);
    }

    private function signedDownloadUrl(int $mediaId, Request $request): string
    {
        return URL::temporarySignedRoute(
            'media.download',
            now()->addMinutes($request->is('api/v1/admin/*') ? 60 : 5),
            ['media' => $mediaId],
        );
    }
}
