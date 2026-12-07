<?php

use App\Models\MediaFile;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

it('stores a browser-generated thumbnail without changing its original image', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    Storage::fake('local');

    $sourceContents = file_get_contents(base_path('public/storage/logos/logo-main.png'));
    $thumbnailContents = file_get_contents(base_path('public/storage/products/liner-hanger.webp'));
    expect($sourceContents)->toBeString()
        ->and($thumbnailContents)->toBeString();
    Storage::disk('public')->put('uploads/source.png', $sourceContents);
    $source = MediaFile::query()->create([
        'name' => 'source.png',
        'url' => '/storage/uploads/source.png',
        'storage_path' => 'uploads/source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => strlen($sourceContents),
        'folder' => 'uploads',
    ]);

    $response = $this->actingAs($admin, 'sanctum')
        ->post("/api/v1/admin/media/{$source->id}/thumbnail", [
            'variant' => 'thumbnail',
            'file' => UploadedFile::fake()->createWithContent('thumbnail.webp', $thumbnailContents),
        ])
        ->assertOk()
        ->assertJsonPath('data.variant', 'thumbnail')
        ->assertJsonPath('data.mime_type', 'image/webp')
        ->assertJsonPath('data.extension', 'webp');

    $thumbnail = MediaFile::query()->findOrFail($response->json('data.id'));
    expect($thumbnail->source_media_id)->toBe($source->id)
        ->and($source->fresh()->storage_path)->toBe('uploads/source.png')
        ->and(Storage::disk('public')->get('uploads/source.png'))->toBe($sourceContents);
    Storage::disk('public')->assertExists($thumbnail->storage_path);

    $this->actingAs($admin, 'sanctum')
        ->post("/api/v1/admin/media/{$source->id}/thumbnail", [
            'variant' => 'thumbnail',
            'file' => UploadedFile::fake()->createWithContent('thumbnail.webp', $thumbnailContents),
        ])
        ->assertOk()
        ->assertJsonPath('data.id', $thumbnail->id);
    expect(MediaFile::query()
        ->where('source_media_id', $source->id)
        ->where('variant', 'thumbnail')
        ->count())->toBe(1);
});

it('reports missing thumbnail files and reuses their record during repair', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    Storage::fake('local');

    $sourceContents = file_get_contents(base_path('public/storage/logos/logo-main.png'));
    $thumbnailContents = file_get_contents(base_path('public/storage/products/liner-hanger.webp'));
    expect($sourceContents)->toBeString()
        ->and($thumbnailContents)->toBeString();
    Storage::disk('public')->put('uploads/source.png', $sourceContents);
    $source = MediaFile::query()->create([
        'name' => 'source.png',
        'url' => '/storage/uploads/source.png',
        'storage_path' => 'uploads/source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => strlen($sourceContents),
        'folder' => 'uploads',
    ]);

    $scan = fn () => $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/media?type=images&source_only=1&thumbnail_scan=1')
        ->assertOk();
    $scan()->assertJsonPath('data.0.thumbnail_available', false)
        ->assertJsonPath('data.0.source_available', true);

    $response = $this->actingAs($admin, 'sanctum')
        ->post("/api/v1/admin/media/{$source->id}/thumbnail", [
            'variant' => 'thumbnail',
            'file' => UploadedFile::fake()->createWithContent('thumbnail.webp', $thumbnailContents),
        ])
        ->assertOk();
    $thumbnailId = $response->json('data.id');
    $thumbnail = MediaFile::query()->findOrFail($thumbnailId);

    $scan()->assertJsonPath('data.0.thumbnail_available', true);
    Storage::disk('public')->delete($thumbnail->storage_path);
    $scan()->assertJsonPath('data.0.thumbnail_available', false);

    $this->actingAs($admin, 'sanctum')
        ->post("/api/v1/admin/media/{$source->id}/thumbnail", [
            'variant' => 'thumbnail',
            'file' => UploadedFile::fake()->createWithContent('thumbnail.webp', $thumbnailContents),
        ])
        ->assertOk()
        ->assertJsonPath('data.id', $thumbnailId);
    expect(MediaFile::query()
        ->where('source_media_id', $source->id)
        ->where('variant', 'thumbnail')
        ->count())->toBe(1);
});

it('stores video posters privately when their original video is private', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    Storage::fake('local');
    $source = MediaFile::query()->create([
        'name' => 'private.webm',
        'url' => '',
        'mime_type' => 'video/webm',
        'extension' => 'webm',
        'size_bytes' => 128,
        'folder' => 'uploads',
        'requires_auth' => true,
    ]);

    $posterContents = file_get_contents(base_path('public/storage/certificates/iso-9001.jpg'));
    expect($posterContents)->toBeString();

    $response = $this->actingAs($admin, 'sanctum')
        ->post("/api/v1/admin/media/{$source->id}/thumbnail", [
            'variant' => 'poster',
            'file' => UploadedFile::fake()->createWithContent('poster.jpg', $posterContents),
        ])
        ->assertOk()
        ->assertJsonPath('data.variant', 'poster')
        ->assertJsonPath('data.mime_type', 'image/jpeg');

    $poster = MediaFile::query()->findOrFail($response->json('data.id'));
    expect($poster->source_media_id)->toBe($source->id)
        ->and($poster->requires_auth)->toBeTrue();
    Storage::disk('local')->assertExists($poster->storage_path);
    Storage::disk('public')->assertMissing($poster->storage_path);
});

it('generates and serves a small thumbnail for originals that have no stored thumbnail', function (): void {
    if (! function_exists('imagepng') || ! function_exists('imagewebp')) {
        $this->markTestSkipped('The GD extension must support PNG and WebP.');
    }

    Storage::fake('public');
    Storage::fake('local');
    $sourceImage = imagecreatetruecolor(640, 480);
    ob_start();
    imagepng($sourceImage);
    $sourceContents = ob_get_clean();
    imagedestroy($sourceImage);
    Storage::disk('public')->put('uploads/source.png', $sourceContents);
    $source = MediaFile::query()->create([
        'name' => 'source.png',
        'url' => '/storage/uploads/source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => strlen($sourceContents),
        'folder' => 'uploads',
    ]);

    $response = $this->get(route('media.thumbnail', ['media' => $source->id], false))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/webp')
        ->assertHeader('Cache-Control', 'max-age=3600, public');

    $dimensions = getimagesizefromstring($response->getContent());
    expect($dimensions[0])->toBeLessThanOrEqual(320)
        ->and($source->fresh()->storage_path)->toBe('uploads/source.png')
        ->and(MediaFile::query()->where('source_media_id', $source->id)->where('variant', 'thumbnail')->exists())->toBeTrue();
});

it('serves an original preview when a stored thumbnail record points to a missing file', function (): void {
    Storage::fake('public');
    Storage::fake('local');
    $sourceContents = file_get_contents(base_path('public/storage/logos/logo-main.png'));
    expect($sourceContents)->toBeString();
    Storage::disk('public')->put('uploads/source.png', $sourceContents);
    $source = MediaFile::query()->create([
        'name' => 'source.png',
        'url' => '/storage/uploads/source.png',
        'storage_path' => 'uploads/source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => strlen($sourceContents),
        'folder' => 'uploads',
    ]);
    $staleThumbnail = MediaFile::query()->create([
        'name' => 'source-thumbnail.webp',
        'url' => '/storage/media-thumbnails/source.webp',
        'storage_path' => 'media-thumbnails/source.webp',
        'source_media_id' => $source->id,
        'variant' => 'thumbnail',
        'mime_type' => 'image/webp',
        'extension' => 'webp',
        'size_bytes' => 128,
        'folder' => 'media-thumbnails',
    ]);
    Storage::disk('public')->assertMissing($staleThumbnail->storage_path);

    $this->get(route('media.preview', ['media' => $source->id], false))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png')
        ->assertHeader('Content-Length', (string) strlen($sourceContents));
});

it('serves an available thumbnail when another derived file is missing', function (): void {
    Storage::fake('public');
    Storage::fake('local');
    $sourceContents = file_get_contents(base_path('public/storage/logos/logo-main.png'));
    $thumbnailContents = file_get_contents(base_path('public/storage/products/liner-hanger.webp'));
    expect($sourceContents)->toBeString()
        ->and($thumbnailContents)->toBeString();
    Storage::disk('public')->put('uploads/source.png', $sourceContents);
    Storage::disk('public')->put('media-thumbnails/source.webp', $thumbnailContents);
    $source = MediaFile::query()->create([
        'name' => 'source.png',
        'url' => '/storage/uploads/source.png',
        'storage_path' => 'uploads/source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => strlen($sourceContents),
        'folder' => 'uploads',
    ]);
    MediaFile::query()->create([
        'name' => 'source-thumbnail.webp',
        'url' => '/storage/media-thumbnails/source.webp',
        'storage_path' => 'media-thumbnails/source.webp',
        'source_media_id' => $source->id,
        'variant' => 'thumbnail',
        'mime_type' => 'image/webp',
        'extension' => 'webp',
        'size_bytes' => strlen($thumbnailContents),
        'folder' => 'media-thumbnails',
    ]);
    $missingVariant = MediaFile::query()->create([
        'name' => 'source-other.webp',
        'url' => '/storage/media-thumbnails/source-other.webp',
        'storage_path' => 'media-thumbnails/source-other.webp',
        'source_media_id' => $source->id,
        'variant' => 'other',
        'mime_type' => 'image/webp',
        'extension' => 'webp',
        'size_bytes' => 128,
        'folder' => 'media-thumbnails',
    ]);
    Storage::disk('public')->assertMissing($missingVariant->storage_path);

    $this->get(route('media.thumbnail', ['media' => $source->id], false))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/webp')
        ->assertContent($thumbnailContents);
});

it('rejects conversion requests and non-thumbnail variants', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    Storage::fake('public');
    $source = MediaFile::query()->create([
        'name' => 'source.png',
        'url' => '/storage/source.png',
        'mime_type' => 'image/png',
        'extension' => 'png',
        'size_bytes' => 128,
        'folder' => 'uploads',
    ]);

    $this->actingAs($admin, 'sanctum')
        ->postJson("/api/v1/admin/media/{$source->id}/optimize")
        ->assertNotFound();

    $this->actingAs($admin, 'sanctum')
        ->postJson("/api/v1/admin/media/{$source->id}/thumbnail", [
            'variant' => 'content',
            'file' => UploadedFile::fake()->create('content.webp', 1, 'image/webp'),
        ])
        ->assertUnprocessable();
});
