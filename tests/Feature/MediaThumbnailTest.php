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
