<?php

use App\Models\MediaCategory;
use App\Models\MediaFile;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;

it('allows media managers to configure groups, assign files and filter the library by group', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::role('super_admin')->firstOrFail();
    $category = MediaCategory::query()->where('name_fa', 'محصولات')->firstOrFail();
    $media = MediaFile::query()->create([
        'name' => 'product-image.jpg',
        'url' => '/storage/uploads/product-image.jpg',
        'mime_type' => 'image/jpeg',
        'extension' => 'jpg',
        'size_bytes' => 128,
        'folder' => 'uploads',
    ]);

    $this->actingAs($admin, 'sanctum')
        ->putJson("/api/v1/admin/media/{$media->id}", ['category_id' => $category->id])
        ->assertOk()
        ->assertJsonPath('data.category_id', $category->id);

    $this->actingAs($admin, 'sanctum')
        ->getJson("/api/v1/admin/media?category_id={$category->id}")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.category.name_fa', 'محصولات');

    $this->actingAs($admin, 'sanctum')
        ->deleteJson("/api/v1/admin/media/categories/{$category->id}")
        ->assertUnprocessable()
        ->assertJsonPath('message', 'ابتدا گروه این فایل‌ها را تغییر دهید؛ گروه دارای فایل قابل حذف نیست.');

    $this->actingAs($admin, 'sanctum')
        ->putJson("/api/v1/admin/media/{$media->id}", ['category_id' => null])
        ->assertOk();

    $this->actingAs($admin, 'sanctum')
        ->putJson("/api/v1/admin/media/categories/{$category->id}", ['name_fa' => 'محصولات کاتالوگ'])
        ->assertOk()
        ->assertJsonPath('data.name_fa', 'محصولات کاتالوگ');

    $this->actingAs($admin, 'sanctum')
        ->deleteJson("/api/v1/admin/media/categories/{$category->id}")
        ->assertOk();
});
