<?php

use App\Models\Contract;
use App\Models\License;
use App\Models\MachineryAsset;
use App\Models\MachineryCategory;
use App\Models\MediaFile;
use App\Models\Page;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProjectCategory;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\SourceCatalogSeeder;
use Database\Seeders\SourceDocumentsSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

it('migrates the database cache and safely seeds portal content more than once', function (): void {
    expect(Schema::hasTable('cache'))->toBeTrue()
        ->and(Schema::hasTable('cache_locks'))->toBeTrue()
        ->and(Schema::hasTable('sessions'))->toBeTrue()
        ->and(Schema::hasTable('jobs'))->toBeTrue()
        ->and(Schema::hasTable('failed_jobs'))->toBeTrue();

    config(['cache.default' => 'database']);
    app('cache')->forgetDriver('database');
    Cache::store('database')->put('seeder-cache-check', 'ready', 60);
    expect(Cache::store('database')->get('seeder-cache-check'))->toBe('ready');

    $this->seed(DatabaseSeeder::class);
    $this->seed(DatabaseSeeder::class);

    expect(ProjectCategory::query()->count())->toBe(4);
    expect(ProductCategory::query()->count())->toBeGreaterThan(0);
    $this->assertDatabaseCount('projects', 6);
    $this->assertDatabaseCount('products', 37);
    expect(Product::query()->whereNotNull('category_id')->count())->toBeGreaterThan(0);
    $this->assertDatabaseCount('contracts', 140);
    $this->assertDatabaseCount('licenses', 24);
    $this->assertDatabaseCount('machinery_assets', 40);
    expect(MachineryCategory::query()->count())->toBe(10)
        ->and(MachineryAsset::query()->whereNull('category_id')->count())->toBe(0);
    $this->assertDatabaseCount('partners', 10);
    $this->assertDatabaseCount('slides', 3);
    $this->assertDatabaseHas('projects', ['slug' => 'nisoc-wellhead-150-liner-hanger']);
    $this->assertDatabaseHas('products', ['slug' => 'ppa-lh001', 'model_code' => 'PPA/LH001']);
    $this->assertDatabaseHas('products', ['slug' => 'ppa-p003', 'model_code' => 'PPA/P003']);
    $this->assertDatabaseHas('contracts', ['contract_number' => '792667', 'start_year' => 1400]);
    $this->assertDatabaseHas('contracts', ['contract_number' => '9831082', 'start_year' => 1398]);
    $this->assertDatabaseHas('contracts', ['contract_number' => '0305014', 'start_year' => null]);
    $this->assertDatabaseHas('contracts', ['contract_number' => 'PECO-03-PO-SJ-464']);
    $this->assertDatabaseHas('project_documents', [
        'file_url' => '/storage/documents/qc-equipment-list.pdf',
        'requires_auth' => false,
    ]);
    $this->assertDatabaseHas('contracts', [
        'contract_number' => 'BA-PO-011-PPA-L00',
        'document_url' => '/storage/documents/downhole-completed-projects.pdf',
        'requires_auth' => false,
    ]);
    $this->assertDatabaseHas('machinery_assets', [
        'source_key' => 'site-machinery-01',
        'asset_code' => 'PPA-R-1',
        'serial_number' => '9945',
        'category_id' => MachineryCategory::query()->where('slug', 'milling-boring-machines')->value('id'),
    ]);
    $this->assertDatabaseHas('machinery_assets', [
        'source_key' => 'site-machinery-36',
        'asset_code' => null,
        'serial_number' => null,
    ]);
    $aboutContent = Page::query()->where('slug', 'about')->value('content_fa');
    $this->assertStringContainsString('اهداف کیفی ثبت‌شده در سند سال ۱۴۰۰', $aboutContent);
    $aboutMetadata = Page::query()->where('slug', 'about')->firstOrFail()->metadata;
    $this->assertArrayNotHasKey('image_url', $aboutMetadata);
    $this->assertDatabaseHas('media_files', [
        'url' => '/storage/documents/qc-equipment-list.pdf',
        'requires_auth' => false,
    ]);
    $certificate = License::query()->where('code', 'API-6FA-5000')->firstOrFail();
    $this->assertDatabaseHas('media_files', [
        'url' => $certificate->image_url,
        'folder' => 'certificates',
        'mime_type' => 'image/jpeg',
    ]);
    $this->assertDatabaseHas('media_files', [
        'url' => $certificate->document_url,
        'folder' => 'certificates',
        'mime_type' => 'application/pdf',
    ]);
    expect(Storage::disk('public')->exists('certificates/api-6fa-5000-image.jpg'))->toBeTrue()
        ->and(Storage::disk('public')->exists('certificates/api-6fa-5000-document.pdf'))->toBeTrue()
        ->and(is_file(public_path('storage/certificates/api-6fa-5000-image.jpg')))->toBeTrue()
        ->and(MediaFile::query()->where('folder', 'certificates')->count())->toBe(28);
});

it('does not overwrite existing records when adding source catalog data', function (): void {
    $this->seed(DatabaseSeeder::class);

    Product::query()->where('slug', 'ppa-lh001')->update(['name_fa' => 'عنوان ویرایش‌شده']);
    Contract::query()->where('contract_number', '792667')->update(['title_fa' => 'عنوان قرارداد ویرایش‌شده']);

    $this->seed(SourceCatalogSeeder::class);

    $this->assertDatabaseHas('products', [
        'slug' => 'ppa-lh001',
        'name_fa' => 'عنوان ویرایش‌شده',
    ]);
    $this->assertDatabaseHas('contracts', [
        'contract_number' => '792667',
        'title_fa' => 'عنوان قرارداد ویرایش‌شده',
    ]);
});

it('removes only the unverified factory image from existing About page metadata', function (): void {
    $page = Page::query()->create([
        'slug' => 'about',
        'title_fa' => 'درباره شرکت',
        'title_en' => 'About us',
        'content_fa' => '',
        'metadata' => [
            'path' => '/about',
            'image_url' => '/images/factory_ahvaz_exterior_1794834721582.jpg',
            'download_1_url' => '/storage/documents/machinery-list.pdf',
        ],
    ]);

    $migration = require database_path('migrations/2026_12_01_010000_remove_unverified_about_factory_image.php');
    $migration->up();

    expect($page->fresh()->metadata)
        ->toBe([
            'path' => '/about',
            'download_1_url' => '/storage/documents/machinery-list.pdf',
        ]);
});

it('splits the existing public contracts and licenses CMS page', function (): void {
    Page::query()->create([
        'slug' => 'contracts-licenses',
        'title_fa' => 'قراردادها و گواهینامه‌ها',
        'title_en' => 'Contracts and Certifications',
        'content_fa' => '',
        'metadata' => ['path' => '/contracts-licenses'],
    ]);

    $migration = require database_path('migrations/2026_12_01_030000_split_public_contracts_and_licenses.php');
    $migration->up();

    $this->assertDatabaseMissing('pages', ['slug' => 'contracts-licenses']);
    $this->assertDatabaseHas('pages', [
        'slug' => 'contracts',
        'title_fa' => 'قراردادها',
        'metadata' => json_encode(['path' => '/contracts']),
    ]);
    $this->assertDatabaseHas('pages', [
        'slug' => 'licenses',
        'title_fa' => 'گواهینامه‌ها',
        'metadata' => json_encode(['path' => '/licenses']),
    ]);
});

it('keeps optional machinery records editable without requiring source-missing fields', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::query()->firstOrFail();

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/content-schema/machinery')
        ->assertOk()
        ->assertJsonFragment(['name' => 'serial_number', 'required' => false])
        ->assertJsonFragment(['name' => 'asset_code', 'required' => false])
        ->assertJsonFragment(['name' => 'image_url', 'required' => false]);

    $createdMachinery = $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/admin/machinery', [
            'image_url' => '/storage/machinery/new-machine.jpg',
        ])
        ->assertCreated()
        ->assertJsonPath('data.image_url', '/storage/machinery/new-machine.jpg')
        ->json('data.id');

    $this->actingAs($admin, 'sanctum')
        ->putJson("/api/v1/admin/machinery/{$createdMachinery}", [
            'name_fa' => 'fixture-sort-a',
            'serial_number' => 'TEST-UNIQUE-9945',
            'image_url' => '/storage/machinery/updated-machine.jpg',
        ])
        ->assertOk()
        ->assertJsonPath('data.name_fa', 'fixture-sort-a')
        ->assertJsonPath('data.image_url', '/storage/machinery/updated-machine.jpg');
    $this->getJson('/api/v1/machinery?search=TEST-UNIQUE-9945')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.image_url', '/storage/machinery/updated-machine.jpg')
        ->assertJsonFragment(['name_fa' => 'fixture-sort-a']);

    $secondMachinery = $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/admin/machinery', ['name_fa' => 'fixture-sort-z'])
        ->assertCreated()
        ->json('data.id');
    $this->getJson('/api/v1/machinery?search=fixture-sort&sort_by=name_fa&sort_order=desc')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.name_fa', 'fixture-sort-z')
        ->assertJsonPath('data.1.name_fa', 'fixture-sort-a');
    $this->getJson('/api/v1/machinery?sort_by=invalid_column')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('sort_by');

    $this->actingAs($admin, 'sanctum')
        ->deleteJson("/api/v1/admin/machinery/{$createdMachinery}")
        ->assertOk();
    $this->actingAs($admin, 'sanctum')
        ->deleteJson("/api/v1/admin/machinery/{$secondMachinery}")
        ->assertOk();

    $this->getJson('/api/v1/machinery?per_page=20&page=2')
        ->assertOk()
        ->assertJsonCount(20, 'data')
        ->assertJsonPath('meta.current_page', 2)
        ->assertJsonPath('meta.total', 40);

    MachineryAsset::query()->where('source_key', 'site-machinery-01')->update(['serial_number' => 'MANUALLY-UPDATED']);
    $this->seed(SourceDocumentsSeeder::class);

    $this->assertDatabaseHas('machinery_assets', [
        'source_key' => 'site-machinery-01',
        'serial_number' => 'MANUALLY-UPDATED',
    ]);
});

it('allows contract records to keep an unknown start year blank', function (): void {
    $this->seed(DatabaseSeeder::class);
    $admin = User::query()->firstOrFail();

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/admin/contracts', [
            'contract_number' => 'SOURCE-YEAR-UNKNOWN',
            'title_fa' => 'قرارداد با سال نامشخص',
            'title_en' => 'Contract with Unknown Year',
            'client_fa' => 'کارفرمای منبع',
            'client_en' => 'Source Client',
            'amount_billion_irr' => 0,
            'start_year' => null,
            'status' => 'archived',
        ])
        ->assertCreated();

    $this->assertDatabaseHas('contracts', [
        'contract_number' => 'SOURCE-YEAR-UNKNOWN',
        'start_year' => null,
    ]);
});
