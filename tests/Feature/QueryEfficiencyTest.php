<?php

use App\Models\Contract;
use App\Models\MediaFile;
use App\Models\Menu;
use App\Models\MenuItem;
use App\Models\Product;
use App\Models\ProductDocument;
use App\Models\Slide;
use App\Models\Slider;
use App\Models\User;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;

it('loads recent activity actors and subjects in a fixed number of queries', function (): void {
    $user = User::factory()->create();
    $user->givePermissionTo(Permission::query()->create([
        'name' => 'dashboard.view',
        'guard_name' => 'web',
    ]));

    for ($index = 0; $index < 10; $index++) {
        \Spatie\Activitylog\Models\Activity::query()->forceCreate([
            'log_name' => 'test',
            'description' => "Activity {$index}",
            'subject_type' => User::class,
            'subject_id' => $user->id,
            'causer_type' => User::class,
            'causer_id' => $user->id,
            'properties' => [],
        ]);
    }

    $userRelationQueries = [];
    DB::listen(function (QueryExecuted $query) use (&$userRelationQueries): void {
        $sql = strtolower($query->sql);
        if (str_contains($sql, 'users') && str_contains($sql, ' in (')) {
            $userRelationQueries[] = $sql;
        }
    });

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/admin/dashboard')
        ->assertOk()
        ->assertJsonCount(8, 'recent_logs');

    expect(count($userRelationQueries))->toBeLessThanOrEqual(2);
});

it('resolves private contract document urls with one media query per page', function (): void {
    $user = User::factory()->create();
    $mediaIds = [];

    for ($index = 1; $index <= 4; $index++) {
        $media = MediaFile::query()->create([
            'name' => "contract-{$index}.pdf",
            'url' => '/api/v1/media/0/download',
            'storage_path' => "contracts/{$index}.pdf",
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'size_bytes' => 100,
            'folder' => 'contracts',
            'requires_auth' => true,
        ]);
        $media->update(['url' => "/api/v1/media/{$media->id}/download"]);
        $mediaIds[] = $media->id;

        Contract::query()->create([
            'contract_number' => "QUERY-{$index}",
            'title_fa' => "قرارداد {$index}",
            'title_en' => "Contract {$index}",
            'client_fa' => 'کارفرما',
            'client_en' => 'Client',
            'document_url' => $media->url,
            'requires_auth' => true,
        ]);
    }

    $mediaBatchQueries = [];
    DB::listen(function (QueryExecuted $query) use (&$mediaBatchQueries): void {
        $sql = strtolower($query->sql);
        if (str_contains($sql, 'media_files') && str_contains($sql, ' in (')) {
            $mediaBatchQueries[] = $sql;
        }
    });

    $response = $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/contracts?per_page=10')
        ->assertOk();

    $mediaIds = array_reverse($mediaIds);
    expect($response->json('data'))->toHaveCount(4)
        ->and($mediaBatchQueries)->toHaveCount(1);

    foreach ($response->json('data') as $index => $contract) {
        expect($contract['document_url'])
            ->toContain("/api/v1/media/{$mediaIds[$index]}/download?expires=");
    }
});

it('resolves all private product documents in one media query', function (): void {
    $user = User::factory()->create();
    $product = Product::query()->create([
        'slug' => 'query-test-product',
        'name_fa' => 'محصول آزمایشی',
        'name_en' => 'Query test product',
        'category_fa' => 'دسته آزمایشی',
        'category_en' => 'Test category',
        'model_code' => 'QUERY-TEST',
        'standard' => 'API',
        'summary_fa' => 'خلاصه محصول',
        'image_url' => '/storage/product.jpg',
    ]);

    for ($index = 1; $index <= 3; $index++) {
        $media = MediaFile::query()->create([
            'name' => "product-{$index}.pdf",
            'url' => '/api/v1/media/0/download',
            'storage_path' => "products/{$index}.pdf",
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'size_bytes' => 100,
            'folder' => 'products',
            'requires_auth' => true,
        ]);
        $media->update(['url' => "/api/v1/media/{$media->id}/download"]);
        ProductDocument::query()->create([
            'product_id' => $product->id,
            'title_fa' => "سند {$index}",
            'title_en' => "Document {$index}",
            'file_url' => $media->url,
            'file_type' => 'pdf',
            'requires_auth' => true,
            'sort_order' => $index,
        ]);
    }

    $mediaBatchQueries = [];
    DB::listen(function (QueryExecuted $query) use (&$mediaBatchQueries): void {
        $sql = strtolower($query->sql);
        if (str_contains($sql, 'media_files') && str_contains($sql, ' in (')) {
            $mediaBatchQueries[] = $sql;
        }
    });

    $response = $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/products/'.$product->slug)
        ->assertOk()
        ->assertJsonCount(3, 'data.documents');

    expect($mediaBatchQueries)->toHaveCount(1);
    foreach ($response->json('data.documents') as $document) {
        expect($document['file_url'])->toContain('/api/v1/media/')->toContain('?expires=');
    }
});

it('uses already loaded media records when signing private media list urls', function (): void {
    $user = User::factory()->create();
    $user->givePermissionTo(Permission::query()->create([
        'name' => 'media.manage',
        'guard_name' => 'web',
    ]));

    for ($index = 1; $index <= 4; $index++) {
        MediaFile::query()->create([
            'name' => "private-{$index}.pdf",
            'url' => "/api/v1/media/{$index}/download",
            'storage_path' => "private/{$index}.pdf",
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'size_bytes' => 100,
            'folder' => 'private',
            'requires_auth' => true,
        ]);
    }

    $mediaLookupQueries = [];
    DB::listen(function (QueryExecuted $query) use (&$mediaLookupQueries): void {
        $sql = strtolower($query->sql);
        if (str_contains($sql, 'media_files') && str_contains($sql, ' where ') && str_contains($sql, 'id" = ?')) {
            $mediaLookupQueries[] = $sql;
        }
    });

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/admin/media?per_page=10')
        ->assertOk()
        ->assertJsonCount(4, 'data');

    expect($mediaLookupQueries)->toBeEmpty();
});

it('eager loads direct permissions for the admin user list', function (): void {
    $admin = User::factory()->create();
    $admin->givePermissionTo(Permission::query()->create([
        'name' => 'users.view',
        'guard_name' => 'web',
    ]));
    $directPermission = Permission::query()->create([
        'name' => 'reports.view',
        'guard_name' => 'web',
    ]);

    for ($index = 0; $index < 3; $index++) {
        User::factory()->create()->givePermissionTo($directPermission);
    }

    $permissionQueries = [];
    DB::listen(function (QueryExecuted $query) use (&$permissionQueries): void {
        if (str_contains(strtolower($query->sql), 'model_has_permissions')) {
            $permissionQueries[] = $query->sql;
        }
    });

    $response = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/users?per_page=20')
        ->assertOk();

    expect(count($permissionQueries))->toBeLessThanOrEqual(2)
        ->and(collect($response->json('users'))->pluck('permissions')->flatten())
        ->toContain('reports.view');
});

it('batches slider ownership checks and updates for submitted ids', function (): void {
    $user = User::factory()->create();
    $user->givePermissionTo(Permission::query()->create([
        'name' => 'slider.manage',
        'guard_name' => 'web',
    ]));
    $slider = Slider::query()->create([
        'key' => 'query-test-slider',
        'title_fa' => 'اسلایدر آزمایشی',
        'title_en' => 'Query test slider',
    ]);
    $otherSlider = Slider::query()->create([
        'key' => 'query-test-other-slider',
        'title_fa' => 'اسلایدر دیگر',
        'title_en' => 'Other query test slider',
    ]);

    $createSlide = function (Slider $owner, int $index): Slide {
        return $owner->slides()->create([
            'title_fa' => "اسلاید {$index}",
            'title_en' => "Slide {$index}",
            'media_type' => 'image',
            'desktop_media' => '/storage/slide.jpg',
            'text_position' => 'right',
            'text_color' => '#FFFFFF',
            'button_color' => '#B91C1C',
            'duration_ms' => 6000,
            'effect' => 'fade',
            'text_animation' => 'fade-up',
            'particles_enabled' => true,
            'sort_order' => $index,
            'is_active' => true,
        ]);
    };
    $firstSlide = $createSlide($slider, 1);
    $secondSlide = $createSlide($slider, 2);
    $foreignSlide = $createSlide($otherSlider, 3);
    $payloadFor = fn (Slide $slide): array => [
        'id' => $slide->id,
        'title_fa' => $slide->title_fa,
        'title_en' => $slide->title_en,
        'media_type' => 'image',
        'desktop_media' => '/storage/slide.jpg',
        'text_position' => 'right',
        'text_color' => '#FFFFFF',
        'button_color' => '#B91C1C',
        'duration_ms' => 6000,
        'effect' => 'fade',
        'text_animation' => 'fade-up',
        'particles_enabled' => true,
        'sort_order' => $slide->sort_order,
        'is_active' => true,
    ];

    $slideQueries = [];
    DB::listen(function (QueryExecuted $query) use (&$slideQueries): void {
        $sql = strtolower($query->sql);
        if (str_starts_with(ltrim($sql), 'select') && str_contains($sql, 'slides') && str_contains($sql, ' in (')) {
            $slideQueries[] = $sql;
        }
    });

    $this->actingAs($user, 'sanctum')
        ->putJson("/api/v1/admin/sliders/{$slider->id}/slides", [
            'slides' => [$payloadFor($firstSlide), $payloadFor($secondSlide)],
        ])
        ->assertOk()
        ->assertJsonCount(2, 'data.slides');

    expect($slideQueries)->toHaveCount(3);

    $this->putJson("/api/v1/admin/sliders/{$slider->id}/slides", [
        'slides' => [$payloadFor($foreignSlide)],
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.id');
});

it('loads menu items once before synchronizing multiple menu rows', function (): void {
    $user = User::factory()->create();
    $user->givePermissionTo(Permission::query()->create([
        'name' => 'menus.manage',
        'guard_name' => 'web',
    ]));
    $menu = Menu::query()->create([
        'key' => 'query-test-menu',
        'title_fa' => 'منوی آزمایشی',
    ]);
    $items = collect(range(1, 3))->map(fn (int $index): MenuItem => $menu->items()->create([
        'title_fa' => "آیتم {$index}",
        'title_en' => "Item {$index}",
        'url' => "/item-{$index}",
    ]));

    $menuItemSelects = [];
    DB::listen(function (QueryExecuted $query) use (&$menuItemSelects): void {
        $sql = strtolower($query->sql);
        if (str_starts_with(ltrim($sql), 'select') && str_contains($sql, 'menu_items')) {
            $menuItemSelects[] = $sql;
        }
    });

    $this->actingAs($user, 'sanctum')
        ->putJson("/api/v1/admin/menus/{$menu->id}", [
            'items' => $items->map(fn (MenuItem $item): array => ['id' => $item->id])->all(),
        ])
        ->assertOk()
        ->assertJsonCount(3, 'data.items');

    expect($menuItemSelects)->toHaveCount(3);
});
