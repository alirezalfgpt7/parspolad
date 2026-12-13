<?php

use App\Models\Article;
use App\Models\Contract;
use App\Models\License;
use App\Models\MachineryAsset;
use App\Models\Product;
use App\Models\Project;
use App\Models\User;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

function adminBulkOperationsUser(array $permissionNames): User
{
    $user = User::factory()->create();
    $permissions = collect($permissionNames)->map(
        fn (string $name) => Permission::query()->firstOrCreate(['name' => $name, 'guard_name' => 'web']),
    );
    $user->givePermissionTo($permissions);

    return $user;
}

it('soft-deletes selected products and certificates with their existing permissions', function (): void {
    $user = adminBulkOperationsUser(['pages.manage', 'licenses.manage']);
    $product = Product::factory()->create();
    $license = License::query()->create([
        'code' => 'BULK-ISO-9001',
        'title_fa' => 'گواهینامه آزمون عملیات گروهی',
        'title_en' => 'Bulk operations test certificate',
        'issuer_fa' => 'مرجع آزمون',
        'issuer_en' => 'Test authority',
        'category' => 'iso',
        'image_url' => '/certificates/test.jpg',
        'requires_auth' => false,
    ]);

    $this->actingAs($user, 'sanctum')
        ->deleteJson('/api/v1/admin/products/bulk', ['ids' => [$product->id]])
        ->assertOk()
        ->assertJsonPath('deleted', 1);

    $this->deleteJson('/api/v1/admin/licenses/bulk', ['ids' => [$license->id]])
        ->assertOk()
        ->assertJsonPath('deleted', 1);

    expect(Product::withTrashed()->findOrFail($product->id)->trashed())->toBeTrue()
        ->and(License::withTrashed()->findOrFail($license->id)->trashed())->toBeTrue();
});

it('bulk-updates contract statuses and restricts contract deletion to administrators', function (): void {
    $user = adminBulkOperationsUser(['contracts.manage']);
    $first = Contract::factory()->create(['status' => 'pending']);
    $second = Contract::factory()->create(['status' => 'active']);

    $this->actingAs($user, 'sanctum')
        ->patchJson('/api/v1/admin/contracts/bulk/status', [
            'ids' => [$first->id, $second->id],
            'status' => 'archived',
        ])
        ->assertOk()
        ->assertJsonPath('updated', 2);

    expect($first->fresh()->status->value)->toBe('archived')
        ->and($second->fresh()->status->value)->toBe('archived');

    Role::query()->firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
    $user->assignRole('admin');
    $this->deleteJson('/api/v1/admin/contracts/bulk', ['ids' => [$first->id, $second->id]])
        ->assertOk()
        ->assertJsonPath('deleted', 2);

    expect(Contract::withTrashed()->findOrFail($first->id)->trashed())
        ->toBeTrue()
        ->and(Contract::withTrashed()->findOrFail($second->id)->trashed())
        ->toBeTrue();
});

it('bulk-updates project statuses and preserves administrator-only project deletion', function (): void {
    $user = adminBulkOperationsUser(['projects.manage']);
    $first = Project::factory()->create(['status' => 'in_progress']);
    $second = Project::factory()->create(['status' => 'planned']);

    $this->actingAs($user, 'sanctum')
        ->patchJson('/api/v1/admin/projects/bulk/status', [
            'ids' => [$first->id, $second->id],
            'status' => 'completed',
        ])
        ->assertOk()
        ->assertJsonPath('updated', 2);

    expect($first->fresh()->status->value)->toBe('completed')
        ->and($second->fresh()->status->value)->toBe('completed');

    Role::query()->firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
    $user->assignRole('admin');
    $this->deleteJson('/api/v1/admin/projects/bulk', ['ids' => [$first->id, $second->id]])
        ->assertOk()
        ->assertJsonPath('deleted', 2);

    expect(Project::withTrashed()->findOrFail($first->id)->trashed())
        ->toBeTrue()
        ->and(Project::withTrashed()->findOrFail($second->id)->trashed())
        ->toBeTrue();
});

it('publishes articles and soft-deletes selected machinery records', function (): void {
    $user = adminBulkOperationsUser(['pages.manage']);
    $article = Article::factory()->create(['published_at' => null]);
    $machinery = MachineryAsset::query()->create([
        'name_fa' => 'دستگاه آزمون',
        'name_en' => 'Bulk test equipment',
        'asset_code' => 'BULK-TEST-001',
    ]);

    $this->actingAs($user, 'sanctum')
        ->patchJson('/api/v1/admin/articles/bulk', [
            'ids' => [$article->id],
            'published' => true,
        ])
        ->assertOk()
        ->assertJsonPath('updated', 1);
    $this->getJson('/api/v1/articles?per_page=100')
        ->assertOk()
        ->assertJsonFragment(['id' => $article->id]);

    $this->patchJson('/api/v1/admin/articles/bulk', [
        'ids' => [$article->id],
        'published' => false,
    ])->assertOk()->assertJsonPath('updated', 1);

    $this->deleteJson('/api/v1/admin/machinery/bulk', ['ids' => [$machinery->id]])
        ->assertOk()
        ->assertJsonPath('deleted', 1);
    $this->getJson('/api/v1/articles?per_page=100')
        ->assertOk()
        ->assertJsonMissing(['id' => $article->id]);

    expect($article->fresh()->published_at)->toBeNull()
        ->and(MachineryAsset::withTrashed()->findOrFail($machinery->id)->trashed())->toBeTrue();
});

it('rejects invalid bulk input without changing records', function (): void {
    $user = adminBulkOperationsUser(['pages.manage']);
    $product = Product::factory()->create();

    $this->actingAs($user, 'sanctum')
        ->deleteJson('/api/v1/admin/products/bulk', ['ids' => [$product->id, $product->id]])
        ->assertUnprocessable();

    expect($product->fresh()->trashed())->toBeFalse();
});
