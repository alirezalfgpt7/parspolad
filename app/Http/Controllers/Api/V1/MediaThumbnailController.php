<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MediaFile;
use App\Services\MediaContentValidator;
use App\Services\MediaThumbnailService;
use App\Services\PrivateMediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class MediaThumbnailController extends Controller
{
    public function __invoke(
        Request $request,
        MediaFile $media,
        MediaThumbnailService $thumbnails,
        PrivateMediaStorageService $storage,
    ): Response {
        if ($media->requires_auth) {
            abort_unless($request->hasValidSignature(), 403);
        }

        $contents = $thumbnails->thumbnail($media, $storage);
        return response($contents, 200, [
            'Content-Type' => str_starts_with($media->mime_type, 'video/') || $media->variant === 'poster'
                ? 'image/jpeg'
                : 'image/webp',
            'Cache-Control' => $media->requires_auth ? 'private, max-age=3600' : 'public, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function store(
        Request $request,
        MediaFile $media,
        MediaContentValidator $contentValidator,
        MediaThumbnailService $thumbnails,
    ): JsonResponse {
        abort_unless($request->user()?->can('media.manage'), 403);
        $isVideo = str_starts_with($media->mime_type, 'video/');
        $data = $request->validate([
            'variant' => ['required', 'string', Rule::in([$isVideo ? 'poster' : 'thumbnail'])],
            'file' => ['required', 'file', 'max:25600'],
        ]);

        $extension = $isVideo ? 'jpg' : 'webp';
        $contents = $request->file('file')->get();
        abort_unless(is_string($contents), 422, 'خواندن تصویر بندانگشتی ناموفق بود.');
        $mimeType = $contentValidator->validate($data['variant'].'.'.$extension, $contents);
        $thumbnail = $thumbnails->storeBrowserThumbnail($media, $data['variant'], $contents, $mimeType);

        return response()->json(['data' => $thumbnail]);
    }
}
