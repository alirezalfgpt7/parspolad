<?php

use App\Models\Contract;
use App\Models\MediaFile;
use App\Models\ProjectCategory;
use App\Models\Product;
use App\Models\ProductDocument;
use App\Models\ProductImage;
use App\Models\Project;
use App\Models\User;
use App\Http\Resources\ContractResource;
use App\Http\Resources\LicenseResource;
use App\Models\License;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;
use Spatie\Permission\Models\Permission;
use Illuminate\Support\Facades\Storage;

function dataFlowUserWithPermissions(array $permissions): User
{
    $user = User::factory()->create();

    foreach ($permissions as $permission) {
        $user->givePermissionTo(Permission::query()->create([
            'name' => $permission,
            'guard_name' => 'web',
        ]));
    }

    return $user;
}

it('keeps auto-generated project and product slugs within their database limits', function (): void {
    $user = dataFlowUserWithPermissions(['projects.manage', 'pages.manage']);
    $this->actingAs($user, 'sanctum');

    $category = ProjectCategory::query()->create([
        'slug' => 'integrity-category',
        'name_fa' => 'دسته آزمایشی',
        'name_en' => 'Integrity category',
    ]);

    $projectResponse = $this->postJson('/api/v1/admin/projects', [
        'title_fa' => 'پروژه آزمایشی',
        'title_en' => str_repeat('LongProject ', 20),
        'category_id' => $category->id,
        'client_name_fa' => 'کارفرمای آزمایشی',
        'client_name_en' => 'Integrity client',
        'contract_number' => 'INTEGRITY-001',
        'year' => 1404,
        'status' => 'completed',
        'summary_fa' => 'خلاصه پروژه',
        'cover_image' => '/storage/project.jpg',
    ])->assertCreated();

    $productResponse = $this->postJson('/api/v1/admin/products', [
        'name_fa' => 'محصول آزمایشی',
        'name_en' => str_repeat('LongProduct ', 20),
        'category_fa' => 'دسته آزمایشی',
        'category_en' => 'Integrity category',
        'model_code' => 'INTEGRITY-PRODUCT',
        'standard' => 'API',
        'summary_fa' => 'خلاصه محصول',
        'image_url' => '/storage/product.jpg',
        'images' => ['/storage/product-gallery.jpg'],
    ])->assertCreated();

    $project = Project::query()->sole();
    $product = Product::query()->sole();
    $image = ProductImage::query()->sole();

    expect($projectResponse->json('slug'))->toBe($project->slug)
        ->and(strlen($project->slug))->toBeLessThanOrEqual(160)
        ->and($productResponse->json('data.slug'))->toBe($product->slug)
        ->and(strlen($product->slug))->toBeLessThanOrEqual(120)
        ->and(Activity::query()->where('subject_type', Product::class)->where('subject_id', $product->id)->exists())->toBeTrue();

    $this->putJson("/api/v1/admin/products/{$product->id}", ['images' => []])->assertOk();

    expect(ProductImage::query()->count())->toBe(0)
        ->and(Activity::query()
            ->where('subject_type', ProductImage::class)
            ->where('subject_id', $image->id)
            ->where('description', 'like', 'deleted ProductImage:%')
            ->exists())->toBeTrue();
});

it('rejects contracts whose end year precedes their start year', function (): void {
    $user = dataFlowUserWithPermissions(['contracts.manage']);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/admin/contracts', [
            'contract_number' => 'INTEGRITY-CONTRACT-001',
            'title_fa' => 'قرارداد آزمایشی',
            'title_en' => 'Integrity contract',
            'client_fa' => 'کارفرمای آزمایشی',
            'client_en' => 'Integrity client',
            'amount_billion_irr' => 1,
            'start_year' => 1405,
            'end_year' => 1404,
            'status' => 'active',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('end_year');

    expect(Contract::query()->count())->toBe(0);
});

it('protects product and project documents when editors mark them private', function (): void {
    Storage::fake('public');
    Storage::fake('local');

    $user = dataFlowUserWithPermissions(['projects.manage', 'pages.manage']);
    $this->actingAs($user, 'sanctum');

    $createPublicDocument = function (string $path): MediaFile {
        Storage::disk('public')->put($path, 'test document');

        return MediaFile::query()->create([
            'name' => basename($path),
            'url' => '/storage/'.$path,
            'storage_path' => $path,
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'size_bytes' => strlen('test document'),
            'folder' => 'documents',
            'requires_auth' => false,
        ]);
    };

    $projectMedia = $createPublicDocument('documents/project.pdf');
    $productMedia = $createPublicDocument('documents/product.pdf');

    $category = ProjectCategory::query()->create([
        'slug' => 'private-documents',
        'name_fa' => 'اسناد خصوصی',
        'name_en' => 'Private documents',
    ]);

    $project = $this->postJson('/api/v1/admin/projects', [
        'title_fa' => 'پروژه اسناد خصوصی',
        'title_en' => 'Private documents project',
        'category_id' => $category->id,
        'client_name_fa' => 'کارفرما',
        'client_name_en' => 'Client',
        'contract_number' => 'PRIVATE-DOCUMENT-001',
        'year' => 1404,
        'status' => 'completed',
        'summary_fa' => 'پروژه آزمایشی',
        'cover_image' => '/storage/project.jpg',
        'documents' => [[
            'title_fa' => 'سند پروژه',
            'title_en' => 'Project document',
            'file_url' => $projectMedia->url,
            'file_type' => 'pdf',
            'requires_auth' => true,
        ]],
    ])->assertCreated();

    $product = $this->postJson('/api/v1/admin/products', [
        'name_fa' => 'محصول اسناد خصوصی',
        'name_en' => 'Private documents product',
        'category_fa' => 'دسته آزمایشی',
        'category_en' => 'Test category',
        'model_code' => 'PRIVATE-DOCUMENT-PRODUCT',
        'standard' => 'API',
        'summary_fa' => 'محصول آزمایشی',
        'image_url' => '/storage/product.jpg',
        'documents' => [[
            'title_fa' => 'سند محصول',
            'title_en' => 'Product document',
            'file_url' => $productMedia->url,
            'file_type' => 'pdf',
            'requires_auth' => true,
        ]],
    ])->assertCreated();

    $projectDocumentUrl = '/api/v1/media/'.$projectMedia->id.'/download';
    $productDocumentUrl = '/api/v1/media/'.$productMedia->id.'/download';

    expect($project->json('documents.0.file_url'))->toBe($projectDocumentUrl)
        ->and($product->json('data.documents.0.file_url'))->toBe($productDocumentUrl)
        ->and(Storage::disk('public')->exists('documents/project.pdf'))->toBeFalse()
        ->and(Storage::disk('public')->exists('documents/product.pdf'))->toBeFalse()
        ->and(Storage::disk('local')->exists('documents/project.pdf'))->toBeTrue()
        ->and(Storage::disk('local')->exists('documents/product.pdf'))->toBeTrue()
        ->and(ProductDocument::query()->sole()->file_url)->toBe($productDocumentUrl);
});

it('returns canonical private document URLs to contract and license editors', function (): void {
    $documentUrl = '/api/v1/media/42/download';
    $adminRequest = Request::create('/api/v1/admin/contracts/1', 'GET');

    $contract = new Contract();
    $contract->setAttribute('document_url', $documentUrl);
    $contract->setAttribute('requires_auth', true);

    $license = new License();
    $license->setAttribute('document_url', $documentUrl);
    $license->setAttribute('requires_auth', true);

    expect((new ContractResource($contract))->toArray($adminRequest)['document_url'])->toBe($documentUrl)
        ->and((new LicenseResource($license))->toArray($adminRequest)['document_url'])->toBe($documentUrl);
});
