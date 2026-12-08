<?php

namespace App\Services;

use App\Models\MediaFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Encoders\WebpEncoder;
use Intervention\Image\ImageManager;
use Symfony\Component\Process\Exception\ProcessStartFailedException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\ExecutableFinder;
use Symfony\Component\Process\Process;
use Throwable;

class MediaThumbnailService
{
    public function thumbnail(MediaFile $media, PrivateMediaStorageService $storage): string
    {
        $storage->setVisibility($media, (bool) $media->requires_auth, syncVariants: false);
        $media->refresh();
        $disk = $media->requires_auth ? 'local' : 'public';

        if ($media->source_media_id !== null) {
            if (in_array($media->variant, ['thumbnail', 'poster'], true)) {
                abort_unless(
                    filled($media->storage_path) && Storage::disk($disk)->exists($media->storage_path),
                    404,
                    'فایل بندانگشتی ذخیره‌شده پیدا نشد.',
                );
                $contents = Storage::disk($disk)->get($media->storage_path);
                abort_unless(is_string($contents), 500, 'خواندن تصویر بندانگشتی ذخیره‌شده ناموفق بود.');

                return $contents;
            }

            $source = $media->source;
            abort_unless($source !== null, 404, 'فایل اصلی این نسخه پیدا نشد.');

            return $this->thumbnail($source, $storage);
        }

        if (in_array($media->mime_type, ['video/mp4', 'video/webm'], true)) {
            $poster = $media->variants()->where('variant', 'poster')->first();
            if (
                $poster === null
                || ! filled($poster->storage_path)
                || ! Storage::disk($media->requires_auth ? 'local' : 'public')->exists($poster->storage_path)
            ) {
                $poster = $this->generateVideoPoster($media);
            }

            $contents = Storage::disk($poster->requires_auth ? 'local' : 'public')->get($poster->storage_path);
            abort_unless(is_string($contents), 500, 'خواندن تصویر بندانگشتی ویدئو ناموفق بود.');

            return $contents;
        }

        abort_unless(
            in_array($media->mime_type, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true),
            422,
            'برای این نوع فایل پیش‌نمایش تصویری وجود ندارد.',
        );

        $thumbnail = $media->variants()->where('variant', 'thumbnail')->first();
        if ($thumbnail !== null && filled($thumbnail->storage_path) && Storage::disk($disk)->exists($thumbnail->storage_path)) {
            $contents = Storage::disk($disk)->get($thumbnail->storage_path);
            abort_unless(is_string($contents), 500, 'خواندن تصویر بندانگشتی ناموفق بود.');

            return $contents;
        }

        abort_unless(extension_loaded('gd') && function_exists('imagewebp'), 503, 'ساخت بندانگشتی به GD با پشتیبانی WebP نیاز دارد.');
        $source = $this->readSource($media);
        $dimensions = getimagesizefromstring($source);
        abort_unless($dimensions !== false, 422, 'ساختار تصویر معتبر نیست.');
        abort_if($dimensions[0] * $dimensions[1] > 25_000_000, 422, 'تصویر بزرگ‌تر از حد امن پردازش است.');

        $contents = (new ImageManager(new Driver))
            ->decodeBinary($source)
            ->orient()
            ->scaleDown(width: 320)
            ->encode(new WebpEncoder(quality: 82, strip: true))
            ->toString();
        $stored = $this->persistVariant($media, 'thumbnail', $contents, 'webp', 'image/webp');
        $contents = Storage::disk($disk)->get($stored->storage_path);
        abort_unless(is_string($contents), 500, 'خواندن تصویر بندانگشتی ذخیره‌شده ناموفق بود.');

        return $contents;
    }

    public function storeBrowserThumbnail(MediaFile $source, string $variant, string $contents, string $mimeType): MediaFile
    {
        abort_if($source->source_media_id !== null, 422, 'تصویر بندانگشتی باید به فایل اصلی متصل باشد.');
        $isVideo = in_array($source->mime_type, ['video/mp4', 'video/webm'], true);
        $isImage = in_array($source->mime_type, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true);
        abort_unless($isVideo || $isImage, 422, 'این نوع رسانه تصویر بندانگشتی ندارد.');
        abort_unless(
            ($isVideo && $variant === 'poster' && $mimeType === 'image/jpeg')
                || ($isImage && $variant === 'thumbnail' && $mimeType === 'image/webp'),
            422,
            'نوع و فرمت تصویر بندانگشتی با فایل اصلی مطابقت ندارد.',
        );

        $dimensions = getimagesizefromstring($contents);
        abort_unless($dimensions !== false, 422, 'ساختار تصویر بندانگشتی معتبر نیست.');
        abort_if($dimensions[0] * $dimensions[1] > 25_000_000, 422, 'تصویر بندانگشتی بزرگ‌تر از حد امن پردازش است.');

        return $this->persistVariant(
            $source,
            $variant,
            $contents,
            $isVideo ? 'jpg' : 'webp',
            $mimeType,
        );
    }

    private function generateVideoPoster(MediaFile $media): MediaFile
    {
        $binary = $this->ffmpegPath();
        abort_if(
            $binary === null,
            503,
            'برای ساخت پیش‌نمایش این ویدئو، فایل اصلی در مرورگر پشتیبانی نشد و FFmpeg نیز روی سرور در دسترس نیست.',
        );

        $source = $this->readSource($media);
        $workspace = sys_get_temp_dir().DIRECTORY_SEPARATOR.'ppa-poster-'.Str::uuid();
        abort_unless(mkdir($workspace, 0700), 500, 'ساخت فضای موقت پیش‌نمایش ویدئو ناموفق بود.');

        try {
            $extension = $media->mime_type === 'video/webm' ? 'webm' : 'mp4';
            $input = $workspace.DIRECTORY_SEPARATOR.'source.'.$extension;
            $poster = $workspace.DIRECTORY_SEPARATOR.'poster.jpg';
            abort_unless(file_put_contents($input, $source) !== false, 500, 'خواندن ویدئو برای ساخت پیش‌نمایش ناموفق بود.');

            $process = new Process([
                $binary,
                '-nostdin',
                '-hide_banner',
                '-loglevel',
                'error',
                '-y',
                '-i',
                $input,
                '-frames:v',
                '1',
                '-vf',
                "scale=w='min(640,iw)':h='min(360,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                '-q:v',
                '4',
                $poster,
            ]);
            $process->setTimeout(120);
            $process->run();
            if (! $process->isSuccessful() || ! is_file($poster)) {
                Log::notice('Video poster generation failed.', [
                    'media_id' => $media->id,
                    'exit_code' => $process->getExitCode(),
                    'error' => Str::limit($process->getErrorOutput(), 1000),
                ]);
                abort(422, 'ساخت پیش‌نمایش ناموفق بود؛ کدک داخلی ویدئو را بررسی کنید.');
            }

            $contents = file_get_contents($poster);
            abort_unless(is_string($contents), 500, 'خواندن تصویر پیش‌نمایش ویدئو ناموفق بود.');

            return $this->persistVariant($media, 'poster', $contents, 'jpg', 'image/jpeg');
        } finally {
            foreach (glob($workspace.DIRECTORY_SEPARATOR.'*') ?: [] as $path) {
                if (is_file($path) && ! unlink($path)) {
                    throw new \RuntimeException('پاک‌سازی فایل موقت پیش‌نمایش ویدئو ناموفق بود.');
                }
            }
            if (! rmdir($workspace)) {
                throw new \RuntimeException('پاک‌سازی فضای موقت پیش‌نمایش ویدئو ناموفق بود.');
            }
        }
    }

    private function persistVariant(
        MediaFile $source,
        string $variant,
        string $contents,
        string $extension,
        string $mimeType,
    ): MediaFile {
        $disk = $source->requires_auth ? 'local' : 'public';
        $newPath = null;

        try {
            return DB::transaction(function () use ($source, $variant, $contents, $extension, $mimeType, $disk, &$newPath): MediaFile {
                $record = MediaFile::withTrashed()
                    ->where('source_media_id', $source->id)
                    ->where('variant', $variant)
                    ->lockForUpdate()
                    ->first();
                $path = $record?->storage_path
                    ?: "media-thumbnails/{$source->id}/{$variant}/".Str::uuid().'.'.$extension;
                abort_unless(Storage::disk($disk)->put($path, $contents), 500, 'ذخیره تصویر بندانگشتی ناموفق بود.');
                if ($record === null) {
                    $newPath = $path;
                    $record = new MediaFile;
                    $record->source_media_id = $source->id;
                    $record->variant = $variant;
                } elseif ($record->trashed()) {
                    $record->restore();
                }

                $record->fill([
                    'name' => Str::limit($source->name.' - '.$variant, 255, ''),
                    'url' => '/storage/'.$path,
                    'storage_path' => $path,
                    'mime_type' => $mimeType,
                    'extension' => $extension,
                    'size_bytes' => strlen($contents),
                    'folder' => "media-thumbnails/{$source->id}",
                    'requires_auth' => $source->requires_auth,
                    'alt_text' => $source->alt_text,
                    'alt_text_en' => $source->alt_text_en,
                    'description' => $source->description,
                ]);
                $record->save();
                if ($source->requires_auth) {
                    $record->update(['url' => '/api/v1/media/'.$record->id.'/download']);
                }

                return $record->fresh();
            });
        } catch (Throwable $error) {
            if ($newPath !== null) {
                Storage::disk($disk)->delete($newPath);
            }
            throw $error;
        }
    }

    private function readSource(MediaFile $media): string
    {
        $disk = $media->requires_auth ? 'local' : 'public';
        abort_unless(filled($media->storage_path) && Storage::disk($disk)->exists($media->storage_path), 404, 'فایل اصلی برای ساخت بندانگشتی پیدا نشد.');
        $contents = Storage::disk($disk)->get($media->storage_path);
        abort_unless(is_string($contents), 500, 'خواندن فایل اصلی ناموفق بود.');

        return $contents;
    }

    private function ffmpegPath(): ?string
    {
        if (! function_exists('proc_open')) {
            return null;
        }

        $binary = (string) config('media.ffmpeg_binary', 'ffmpeg');
        $path = (new ExecutableFinder)->find($binary);
        if ($path === null) {
            return null;
        }

        $probe = new Process([$path, '-hide_banner', '-encoders']);
        $probe->setTimeout(5);
        try {
            $probe->run();
        } catch (ProcessStartFailedException|ProcessTimedOutException $error) {
            Log::notice('Configured FFmpeg binary cannot be used for video thumbnails.', [
                'error' => $error->getMessage(),
            ]);

            return null;
        }

        return $probe->isSuccessful() ? $path : null;
    }
}
