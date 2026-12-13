<?php

use App\Models\Article;
use App\Models\Contract;
use App\Models\Department;
use App\Models\License;
use App\Models\MachineryAsset;
use App\Models\MachineryCategory;
use App\Models\MediaFile;
use App\Models\Page;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Project;
use App\Models\ProjectCategory;
use App\Models\TeamMember;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MachinerySeeder;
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
    $projectCatalog = json_decode(
        file_get_contents(database_path('seeders/data/project-catalog.json')),
        true,
        flags: JSON_THROW_ON_ERROR,
    );
    $this->assertDatabaseCount('projects', count($projectCatalog['projects']));
    $this->assertDatabaseCount('products', 44);
    expect(Product::query()->whereNotNull('category_id')->count())->toBeGreaterThan(0);
    $this->assertDatabaseCount('contracts', 140);
    $this->assertDatabaseCount('licenses', 24);
    $this->assertDatabaseCount('article_categories', 3);
    $this->assertDatabaseCount('notification_recipients', 50);
    $this->assertDatabaseCount('custom_notification_histories', 50);
    $this->assertDatabaseCount('contact_messages', 54);
    $this->assertDatabaseCount('machinery_assets', 40);
    expect(MachineryCategory::query()->count())->toBe(10)
        ->and(MachineryAsset::query()->whereNull('category_id')->count())->toBe(0);
    $this->assertDatabaseCount('partners', 10);
    expect(Department::query()->count())->toBe(10)
        ->and(TeamMember::query()->count())->toBe(31)
        ->and(TeamMember::query()->where('source_key', 'like', 'source-chart-%')->count())->toBe(26)
        ->and(TeamMember::query()->where('source_key', 'like', 'prior-key-person-%')->count())->toBe(5);
    $this->assertDatabaseCount('slides', 3);
    $this->assertDatabaseHas('projects', ['slug' => 'nisoc-wellhead-150-liner-hanger']);
    $this->assertDatabaseHas('products', ['slug' => 'ppa-lh001', 'model_code' => 'PPA/LH001']);
    $this->assertDatabaseHas('products', ['slug' => 'ppa-p003', 'model_code' => 'PPA/P003']);
    $this->assertDatabaseHas('products', ['slug' => 'check-valve-6000psi']);
    expect(Product::query()->where('slug', 'ppa-lh001')->firstOrFail()->specs_en)
        ->toHaveKeys(['catalog_model', 'advantages_en', 'disadvantages_en']);
    $this->assertDatabaseHas('articles', [
        'slug' => 'downhole-packers-types-performance',
        'author_fa' => 'علیرضا لباف',
    ]);
    expect(Article::query()->where('slug', 'rotary-liner-hanger-cementing-efficiency')
        ->firstOrFail()->content_en)->toContain('<h2>');
    expect(Article::query()->where('slug', 'production-packers-well-integrity')
        ->firstOrFail()->content_fa)->toContain('<h2>');
    expect(Project::query()->where('slug', 'source-007b80b8e91d')
        ->firstOrFail()->title_en)->toStartWith('Source project record');
    expect(is_file(public_path('storage/documents/packer-article.docx')))->toBeTrue()
        ->and(is_file(public_path('storage/articles/packer-figure-1.png')))->toBeTrue();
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
    $ceoDepartmentId = Department::query()
        ->where('source_key', 'source-chart-ceo')
        ->value('id');
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-board',
        'name_fa' => 'هیئت مدیره',
        'head_title_fa' => 'هیئت مدیره',
        'parent_id' => null,
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-wellhead-operations',
        'parent_id' => $ceoDepartmentId,
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-liner-operations',
        'name_fa' => 'عملیات رانش لاینر هنگر',
        'head_title_fa' => 'مدیر عملیات رانش لاینر هنگر',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-ceo',
        'head_name_fa' => 'مهندس پرویز آقایی',
        'head_title_fa' => 'مدیر عامل',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-production',
        'head_name_fa' => 'مهندس حمید موسوی',
        'head_title_fa' => 'مدیر تولید',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-engineering',
        'head_name_fa' => 'دکتر رضا کریمی',
        'head_title_fa' => 'مدیر خدمات مهندسی',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-quality',
        'head_name_fa' => 'مهندس مریم حسینی',
        'head_title_fa' => 'مدیر کیفیت',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-commercial',
        'head_name_fa' => 'سیده نجمه صالحپور',
    ]);
    $this->assertDatabaseHas('team_members', [
        'source_key' => 'source-chart-wellhead-transport',
        'department_id' => Department::query()->where('source_key', 'source-chart-wellhead-operations')->value('id'),
        'name_fa' => 'کارمند ترابری ادوات سرچاهی',
        'role_fa' => 'گروه حمل و نقل',
    ]);
    $this->assertDatabaseHas('team_members', [
        'source_key' => 'prior-key-person-ceo',
        'department_id' => $ceoDepartmentId,
        'name_fa' => 'پرویز آقایی',
        'role_fa' => 'مدیرعامل',
    ]);
    $aboutContent = Page::query()->where('slug', 'about')->value('content_fa');
    $this->assertStringContainsString('اهداف کیفی ثبت‌شده در سند سال ۱۴۰۰', $aboutContent);
    $this->assertStringContainsString('پایبندی به مجموعهٔ مقررات حفاری و الزامات قانونی', $aboutContent);
    $this->assertStringContainsString('بیش از ۱۰۰۰ پروژهٔ موفق', $aboutContent);
    $this->assertStringContainsString('حمایت از توقف کار مغایر با اصول HSE', $aboutContent);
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

    Department::query()->where('source_key', 'source-chart-finance')
        ->update(['head_name_fa' => 'رئیس امور مالی تکمیل‌شده']);
    TeamMember::query()->where('source_key', 'source-chart-wellhead-transport')
        ->update(['name_fa' => 'کارمند ترابری به‌روزشده']);
    $this->seed(DatabaseSeeder::class);

    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-finance',
        'head_name_fa' => 'رئیس امور مالی تکمیل‌شده',
    ]);
    $this->assertDatabaseHas('team_members', [
        'source_key' => 'source-chart-wellhead-transport',
        'name_fa' => 'کارمند ترابری به‌روزشده',
    ]);
});

it('replaces only the previous source appendix and preserves surrounding About page content', function (): void {
    Page::query()->create([
        'slug' => 'about',
        'title_fa' => 'درباره شرکت',
        'title_en' => 'About us',
        'content_fa' => '<p>محتوای ویرایش‌شدهٔ مدیر</p>'
            .'<h2>دستاوردها و توانمندی‌های تکمیلی بر اساس اسناد منبع</h2>'
            .'<p>متن قدیمی منبع</p>'
            .'<p>سند «اهداف آرمانی» همچنین بر رضایت مشتری، رفاه کارکنان، رعایت مقررات و الزامات قانونی، مسئولیت اجتماعی، توسعه پایدار و بهبود مستمر تأکید دارد.</p>'
            .'<p>ادامهٔ محتوای مدیر</p>',
        'content_en' => '<p>Admin-edited content</p>'
            .'<h2>Additional capabilities documented in source files</h2>'
            .'<p>Old source text</p>'
            .'<p>The source document on corporate aspirations also emphasizes customer satisfaction, employee welfare, legal compliance, social responsibility, sustainable development and continual improvement.</p>'
            .'<p>The source machinery register states that the listed equipment belongs to the company and is not leased.</p>'
            .'<p>Further admin content</p>',
    ]);

    $this->seed(SourceDocumentsSeeder::class);

    $page = Page::query()->where('slug', 'about')->firstOrFail();
    $this->assertStringContainsString('محتوای ویرایش‌شدهٔ مدیر', $page->content_fa);
    $this->assertStringContainsString('ادامهٔ محتوای مدیر', $page->content_fa);
    $this->assertStringNotContainsString('متن قدیمی منبع', $page->content_fa);
    $this->assertStringContainsString('متن کامل سند منبع', $page->content_fa);
    $this->assertStringContainsString('Admin-edited content', $page->content_en);
    $this->assertStringContainsString('Further admin content', $page->content_en);
    $this->assertStringNotContainsString('Old source text', $page->content_en);
    $this->assertStringContainsString('complete source document', $page->content_en);
});

it('updates prior role placeholders with known names while preserving manually edited leads', function (): void {
    $this->seed(DatabaseSeeder::class);
    Department::query()->where('source_key', 'source-chart-production')->update([
        'head_name_fa' => 'مدیر تولید',
        'head_name_en' => 'Production Manager',
        'head_title_fa' => 'سمت مدیریتی؛ نام شخص در سند منبع درج نشده',
        'head_title_en' => 'Management role; no individual name in the source',
    ]);
    Department::query()->where('source_key', 'source-chart-finance')->update([
        'head_name_fa' => 'مدیر مالی تکمیل‌شده',
        'head_title_fa' => 'عنوان اصلاح‌شده توسط مدیر',
    ]);

    $this->seed(SourceDocumentsSeeder::class);

    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-production',
        'head_name_fa' => 'مهندس حمید موسوی',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-finance',
        'head_name_fa' => 'مدیر مالی تکمیل‌شده',
        'head_title_fa' => 'عنوان اصلاح‌شده توسط مدیر',
    ]);
});

it('updates only unchanged organization chart titles to the official source titles', function (): void {
    $this->seed(DatabaseSeeder::class);

    Department::query()->where('source_key', 'source-chart-production')->update([
        'head_title_fa' => 'مدیر کارخانه شهرک صنعتی ۳',
        'head_title_en' => 'Plant Director, Industrial Zone 3',
    ]);
    Department::query()->where('source_key', 'source-chart-quality')->update([
        'head_title_fa' => 'عنوان بازنویسی‌شده توسط مدیر',
        'head_title_en' => 'Admin-edited title',
    ]);

    $this->seed(SourceDocumentsSeeder::class);

    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-production',
        'head_title_fa' => 'مدیر تولید',
        'head_title_en' => 'Production Manager',
    ]);
    $this->assertDatabaseHas('departments', [
        'source_key' => 'source-chart-quality',
        'head_title_fa' => 'عنوان بازنویسی‌شده توسط مدیر',
        'head_title_en' => 'Admin-edited title',
    ]);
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

it('seeds the verified About metadata without the unverified factory image', function (): void {
    $this->seed(DatabaseSeeder::class);

    $metadata = Page::query()->where('slug', 'about')->firstOrFail()->metadata;

    expect($metadata)
        ->not->toHaveKey('image_url')
        ->and($metadata)->toMatchArray([
            'path' => '/about',
            'download_1_url' => '/storage/documents/machinery-list.pdf',
            'download_2_url' => '/storage/documents/qc-equipment-list.pdf',
        ]);
});

it('seeds separate public contracts and licenses CMS pages', function (): void {
    $this->seed(DatabaseSeeder::class);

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
    $this->seed(MachinerySeeder::class);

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
