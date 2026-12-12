<?php

use App\Services\MediaContentValidator;
use App\Models\MediaFile;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpException;

it('accepts a PDF whose detected content matches its extension', function (): void {
    $pdf = "%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF";

    expect(app(MediaContentValidator::class)->validate('document.pdf', $pdf))
        ->toBe('application/pdf');
});

it('rejects file content that does not match the declared extension', function (): void {
    expect(fn () => app(MediaContentValidator::class)->validate('photo.jpg', '<script>alert(1)</script>'))
        ->toThrow(HttpException::class);
});

it('rejects SVG uploads rather than serving active content', function (): void {
    expect(fn () => app(MediaContentValidator::class)->validate('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"></svg>'))
        ->toThrow(HttpException::class);
});

it('accepts WebP images and WebM videos', function (): void {
    $webp = file_get_contents(base_path('public/storage/products/liner-hanger.webp'));
    $webm = "\x1A\x45\xDF\xA3".str_repeat("\0", 128);

    expect(app(MediaContentValidator::class)->validate('product.webp', $webp))
        ->toBe('image/webp')
        ->and(app(MediaContentValidator::class)->validate('clip.webm', $webm))
        ->toBe('video/webm');
});

it('rejects a spoofed media upload before it is stored', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    Storage::fake('local');
    $mediaCount = MediaFile::query()->count();

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/admin/media/upload', [
            'filename' => 'photo.jpg',
            'content_base64' => base64_encode('<script>alert(1)</script>'),
        ])
        ->assertUnprocessable();

    expect(MediaFile::query()->count())->toBe($mediaCount);
});

it('stores a valid PDF upload with its detected MIME type', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    Storage::fake('local');
    $pdf = "%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF";

    $response = $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/admin/media/upload', [
            'filename' => 'document.pdf',
            'content_base64' => base64_encode($pdf),
        ])
        ->assertCreated()
        ->assertJsonPath('data.mime_type', 'application/pdf');

    Storage::disk('public')->assertExists($response->json('data.storage_path'));
});

it('assembles chunked WebM uploads and keeps generated previews out of the media file list', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    Storage::fake('local');
    $totalBytes = 1024 * 1024 + 1;
    $contents = "\x1A\x45\xDF\xA3".str_repeat("\0", $totalBytes - 4);
    $uploadId = (string) Str::uuid();
    $manifest = [
        'upload_id' => $uploadId,
        'chunk_count' => 2,
        'filename' => 'large-video.webm',
        'folder' => 'uploads',
        'total_bytes' => $totalBytes,
    ];

    $this->actingAs($admin, 'sanctum')
        ->post('/api/v1/admin/media/upload-chunk', $manifest + [
            'chunk_index' => 0,
            'file' => UploadedFile::fake()->createWithContent('chunk.bin', substr($contents, 0, 1024 * 1024)),
        ])
        ->assertAccepted()
        ->assertJsonPath('data.received_chunks', 1);

    $uploadResponse = $this->post('/api/v1/admin/media/upload-chunk', $manifest + [
        'chunk_index' => 1,
        'file' => UploadedFile::fake()->createWithContent('chunk.bin', substr($contents, 1024 * 1024)),
    ]);
    $uploadResponse->assertCreated()
        ->assertJsonPath('data.name', 'large-video.webm')
        ->assertJsonPath('data.mime_type', 'video/webm');

    $media = MediaFile::query()->findOrFail($uploadResponse->json('data.id'));
    Storage::disk('public')->assertExists($media->storage_path);
    $poster = MediaFile::query()->create([
        'name' => 'large-video-poster.jpg',
        'url' => '/storage/uploads/large-video-poster.jpg',
        'mime_type' => 'image/jpeg',
        'extension' => 'jpg',
        'size_bytes' => 128,
        'folder' => 'uploads',
        'source_media_id' => $media->id,
        'variant' => 'poster',
    ]);

    $libraryRows = $this->getJson('/api/v1/admin/media?type=all&per_page=100')
        ->assertOk()
        ->json('data');
    $sourceRow = collect($libraryRows)->firstWhere('id', $media->id);

    expect(collect($libraryRows)->pluck('id'))->toContain($media->id)->not->toContain($poster->id)
        ->and(collect($sourceRow['derived_files'])->pluck('id'))->toContain($poster->id);
});

it('allows authorized administrators to edit media alt text and description', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    $media = MediaFile::query()->create([
        'name' => 'sample.jpg',
        'url' => '/storage/uploads/sample.jpg',
        'mime_type' => 'image/jpeg',
        'extension' => 'jpg',
        'size_bytes' => 128,
        'folder' => 'uploads',
    ]);

    $this->actingAs($admin, 'sanctum')
        ->putJson("/api/v1/admin/media/{$media->id}", [
            'alt_text' => 'نمای عکس نمونه',
            'description' => 'توضیحات تصویر نمونه برای کتابخانه رسانه.',
            'remove_white_background' => true,
        ])
        ->assertOk()
        ->assertJsonPath('data.alt_text', 'نمای عکس نمونه')
        ->assertJsonPath('data.description', 'توضیحات تصویر نمونه برای کتابخانه رسانه.')
        ->assertJsonPath('data.remove_white_background', true);

    expect($media->fresh()->remove_white_background)->toBeTrue();

    $library = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/media?source_only=1')
        ->assertOk()
        ->json('data');
    $row = collect($library)->firstWhere('id', $media->id);
    expect($row['preview_url'])->toContain('remove_white_background=1')
        ->and($row['thumbnail_url'])->toContain('remove_white_background=1');
});

it('keeps the original static image bytes and exposes browser-side filtering', function (): void {
    Storage::fake('public');
    $source = imagecreatetruecolor(2, 1);
    $white = imagecolorallocate($source, 255, 255, 255);
    $red = imagecolorallocate($source, 255, 0, 0);
    imagesetpixel($source, 0, 0, $white);
    imagesetpixel($source, 1, 0, $red);
    ob_start();
    imagepng($source);
    $contents = ob_get_clean();
    imagedestroy($source);

    Storage::disk('public')->put('uploads/transparent-source.png', $contents);
    $media = MediaFile::query()->create([
        'name' => 'transparent-source.png',
        'url' => '/storage/uploads/transparent-source.png',
        'storage_path' => 'uploads/transparent-source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => strlen($contents),
        'folder' => 'uploads',
        'remove_white_background' => true,
    ]);

    $response = $this->get("/api/v1/media/{$media->id}/preview?remove_white_background=1")
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png');

    expect(Storage::disk('public')->get('uploads/transparent-source.png'))->toBe($contents);
});

it('preserves GIF animation when white-background removal is enabled', function (): void {
    Storage::fake('public');
    $gif = base64_decode(
        'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    );
    Storage::disk('public')->put('uploads/animated.gif', $gif);

    $media = MediaFile::query()->create([
        'name' => 'animated.gif',
        'url' => '/storage/uploads/animated.gif',
        'storage_path' => 'uploads/animated.gif',
        'mime_type' => 'image/gif',
        'extension' => 'gif',
        'size_bytes' => strlen($gif),
        'folder' => 'uploads',
        'remove_white_background' => true,
    ]);

    $this->get("/api/v1/media/{$media->id}/preview?remove_white_background=1")
        ->assertOk()
        ->assertHeader('Content-Type', 'image/gif');

    $gifRow = app(\App\Services\PrivateDownloadUrl::class)->preview(
        $media,
        Request::create('/api/v1/admin/media', 'GET'),
    );
    expect($gifRow)->toContain('remove_white_background=1');
});
