<?php

use App\Models\Kpi;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Routing\Middleware\ThrottleRequests;

beforeEach(function (): void {
    $this->withoutMiddleware(ThrottleRequests::class);
    $this->seed(DatabaseSeeder::class);
});

it('serves the frontend shell with server-rendered SEO on the root URL', function (): void {
    config(['app.frontend_url' => 'http://localhost:3000']);

    $this->get('/')
        ->assertOk()
        ->assertHeader('Content-Type', 'text/html; charset=UTF-8')
        ->assertSee('rel="canonical"', false)
        ->assertSee('property="og:title"', false)
        ->assertSee('property="og:description"', false)
        ->assertSee('property="og:image" content="'.url('/storage/logos/logo-main.png').'"', false)
        ->assertSee('name="twitter:image" content="'.url('/storage/logos/logo-main.png').'"', false)
        ->assertSee('rel="canonical" href="'.url('/').'"', false)
        ->assertSee('application/ld+json');
});

it('provides complete product sharing metadata and a public 404 response for unknown paths', function (): void {
    $product = Product::factory()->create([
        'slug' => 'social-sharing-product',
        'name_fa' => 'محصول آزمایشی برای اشتراک‌گذاری',
        'summary_fa' => 'توضیحات محصول برای کارت شبکه‌های اجتماعی.',
        'image_url' => '/storage/uploads/social-sharing-product.jpg',
    ]);

    $this->get("/products/{$product->slug}")
        ->assertOk()
        ->assertSee('<title>محصول آزمایشی برای اشتراک‌گذاری | شرکت پارس پولاد آقایی</title>', false)
        ->assertSee('name="description" content="توضیحات محصول برای کارت شبکه‌های اجتماعی."', false)
        ->assertSee('property="og:title" content="محصول آزمایشی برای اشتراک‌گذاری | شرکت پارس پولاد آقایی"', false)
        ->assertSee('property="og:image" content="'.url('/storage/uploads/social-sharing-product.jpg').'"', false)
        ->assertSee('name="twitter:image" content="'.url('/storage/uploads/social-sharing-product.jpg').'"', false)
        ->assertSee('rel="canonical" href="'.url("/products/{$product->slug}").'"', false);

    $this->get('/route-that-does-not-exist')
        ->assertNotFound()
        ->assertSee('<title>صفحه پیدا نشد | شرکت پارس پولاد آقایی</title>', false)
        ->assertSee('name="robots" content="noindex,follow"', false);

    $this->get('/products/nonexistent-product-slug')->assertNotFound();
    $this->get('/admin/route-that-does-not-exist')->assertNotFound();
});

it('provides the legacy frontend bootstrap fields from Laravel data', function (): void {
    $this->getJson('/api/v1/bootstrap')
        ->assertOk()
        ->assertJsonStructure([
            'theme',
            'presets',
            'menus',
            'sliders',
            'categories',
            'company',
            'map',
            'seo',
            'site',
            'is_authenticated',
        ]);

    $this->getJson('/api/v1/products')->assertOk()->assertJsonCount(9, 'data');
    $this->getJson('/api/v1/articles')->assertOk()->assertJsonCount(3, 'data');
});

it('supports protected admin content and requires explicit opt-in for public account registration', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()->json('token');

    $this->withToken($token)
        ->getJson('/api/v1/admin/pages')
        ->assertOk()
        ->assertJsonCount(18, 'data')
        ->assertJsonFragment(['slug' => 'org-team']);
    $this->withToken($token)->getJson('/api/v1/admin/contracts')->assertOk()->assertJsonCount(10, 'data');
    $this->withToken($token)->getJson('/api/v1/admin/licenses')->assertOk()->assertJsonCount(10, 'data');
    $this->withToken($token)->getJson('/api/v1/admin/settings')
        ->assertOk()
        ->assertJsonPath('data.company.name_fa', 'شرکت پارس پولاد آقایی');
    $this->withToken($token)->getJson('/api/v1/admin/users')
        ->assertOk()
        ->assertJsonPath('users.0.role', 'super-admin');

    $kpi = Kpi::query()->firstOrFail();
    $this->withToken($token)
        ->putJson('/api/v1/admin/kpis/'.$kpi->id, ['value' => 999])
        ->assertOk()
        ->assertJsonPath('data.value', 999);

    $registrationPayload = [
        'name' => 'Registered Client',
        'email' => 'registered-client@example.test',
        'password' => 'StrongPassword123!',
    ] + captchaChallengePayload();

    $this->postJson('/api/v1/auth/register', $registrationPayload)->assertForbidden();

    Setting::query()->updateOrCreate(
        ['key' => 'allow_registration'],
        ['group' => 'site', 'value' => 'true'],
    );

    $this->postJson('/api/v1/auth/register', $registrationPayload)->assertCreated()
        ->assertJsonPath('user.role', 'user');
});

it('denies administrator endpoints to users without the required permissions', function (): void {
    $user = User::query()->create([
        'name' => 'Regular client',
        'email' => 'regular-client@example.test',
        'password' => 'StrongPassword123!',
        'is_active' => true,
    ]);
    $user->assignRole('client');
    $token = $user->createToken('test')->plainTextToken;

    $this->withToken($token)->getJson('/api/v1/admin/users')->assertForbidden();
    $this->withToken($token)->getJson('/api/v1/admin/settings')->assertForbidden();
});

it('persists company branding and prevents registration when disabled', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()
        ->json('token');

    $this->withToken($token)
        ->putJson('/api/v1/admin/settings', [
            'company' => [
                'name_fa' => 'شرکت آزمایشی',
                'logo_url' => '/storage/logos/test-logo.png',
            ],
            'site' => ['allow_registration' => false],
        ])
        ->assertOk();

    $this->withToken($token)
        ->getJson('/api/v1/admin/settings')
        ->assertOk()
        ->assertJsonPath('data.company.name_fa', 'شرکت آزمایشی')
        ->assertJsonPath('data.company.logo_url', '/storage/logos/test-logo.png')
        ->assertJsonPath('data.site.allow_registration', false);

    $this->postJson('/api/v1/auth/register', [])->assertForbidden();
});
