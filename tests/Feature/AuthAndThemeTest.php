<?php

use App\Models\ThemePreset;
use App\Models\ThemeSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use PragmaRX\Google2FA\Google2FA;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('returns public bootstrap payload with active industrial crimson theme', function (): void {
    ThemeSetting::query()->firstOrFail()->update([
        'active_palette' => [
            'primary' => '#B91C1C',
            'secondary' => '#1E293B',
            'accent' => '#D97706',
        ],
        'admin_palette' => [
            'primary' => '#B91C1C',
            'secondary' => '#1E293B',
            'accent' => '#D97706',
        ],
    ]);

    $response = $this->getJson('/api/v1/bootstrap');

    $response->assertOk()
        ->assertJsonPath('site.allow_registration', false)
        ->assertJsonPath('theme_settings.active_preset_slug', 'industrial-crimson')
        ->assertJsonPath('theme_settings.design_style', 'modern')
        ->assertJsonPath('theme_settings.button_shape', 'rounded')
        ->assertJsonPath('theme_settings.landing_design_style', 'glass')
        ->assertJsonPath('theme_settings.admin_design_style', 'industrial')
        ->assertJsonPath('theme_settings.landing_header_settings.mode', 'glass')
        ->assertJsonPath('theme_settings.landing_header_settings.color_source', 'theme')
        ->assertJsonPath('theme_settings.admin_palette.surface', '#FFFFFF')
        ->assertJsonPath('theme.admin_palette.headerBg', '#FFFFFF')
        ->assertJsonStructure([
            'theme_presets',
            'theme_settings',
            'kpis',
            'contracts',
            'licenses',
            'settings',
        ]);

    expect(ThemePreset::query()->whereIn('slug', [
        'midnight-violet',
        'rose-burgundy',
        'teal-sunset',
        'forest-mint',
        'deep-ocean',
    ])->count())->toBe(5);
});

it('returns a compact bootstrap profile for the app client while preserving shared content', function (): void {
    $this->getJson('/api/v1/bootstrap?profile=client')
        ->assertOk()
        ->assertJsonCount(0, 'kpis')
        ->assertJsonCount(0, 'contracts')
        ->assertJsonCount(0, 'licenses')
        ->assertJsonCount(0, 'products')
        ->assertJsonCount(0, 'departments')
        ->assertJsonCount(0, 'team_members')
        ->assertJsonCount(0, 'partners')
        ->assertJsonStructure([
            'theme',
            'menus',
            'sliders',
            'categories',
            'services',
            'pages',
            'settings',
            'is_authenticated',
        ]);
});

it('keeps admin APIs behind Sanctum and per-permission authorization', function (): void {
    $this->getJson('/api/v1/bootstrap')->assertOk();
    $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();

    $client = User::factory()->create();
    $client->assignRole('client');

    $this->actingAs($client, 'sanctum')
        ->getJson('/api/v1/admin/settings')
        ->assertForbidden();
});

it('authenticates seeded super admin with Sanctum token and updates theme', function (): void {
    $login = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this));

    $login->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'email', 'role']]);
    $token = $login->json('token');

    $updateTheme = $this->withToken($token)->putJson('/api/v1/admin/themes', [
        'active_preset_slug' => 'petro-navy',
        'default_mode' => 'dark',
        'design_style' => 'glass',
        'button_shape' => 'pill',
        'button_effect' => 'liquid',
        'active_palette' => [
            'primary' => '#0369A1',
            'secondary' => '#0F172A',
            'accent' => '#D97706',
        ],
        'landing_theme_enabled' => true,
        'landing_palette' => [
            'primary' => '#B91C1C',
            'secondary' => '#0F172A',
            'accent' => '#D97706',
        ],
        'landing_design_style' => 'industrial',
        'landing_button_shape' => 'square',
        'landing_button_effect' => 'glow',
        'landing_header_settings' => [
            'border_color' => '#CBD5E1',
            'mode' => 'solid',
            'color_source' => 'custom',
            'info_bar_background_color' => '#112233',
            'info_bar_text_color' => '#FFFFFF',
            'menu_bar_background_color' => '#334455',
            'menu_bar_text_color' => '#F8FAFC',
            'radius' => 24,
            'blur' => 12,
            'wave_colors' => ['#DC2626', '#EF4444', '#F87171'],
            'wave_bottom_color' => '#EF4444',
        ],
        'public_page_title_settings' => [
            'background_color' => '#0F172A',
            'title_color' => '#FFFFFF',
            'subtitle_color' => '#CBD5E1',
            'border_color' => '#334155',
            'wave_color' => '#DC2626',
            'wave_colors' => ['#DC2626', '#EF4444', '#F87171'],
            'icon_name' => 'Globe',
            'icon_color' => '#F8FAFC',
            'icon_background_color' => '#1E293B',
            'radius' => 32,
            'min_height' => 240,
            'title_font_size' => 40,
            'subtitle_font_size' => 18,
            'badge_font_size' => 14,
            'title_font_family' => 'lalezar',
            'subtitle_font_family' => 'ibm-plex-arabic',
            'brand_box_size' => 72,
            'icon_box_size' => 96,
            'icon_size' => 48,
            'padding_top' => 20,
            'padding_bottom' => 40,
            'content_alignment' => 'bottom',
            'show_brand_logo' => false,
            'show_title' => true,
            'show_subtitle' => false,
            'show_badge' => false,
            'show_icon' => true,
            'header_decoration' => 'none',
            'wave_enabled' => true,
        ],
        'admin_palette' => [
            'primary' => '#0F4C81',
            'secondary' => '#1E293B',
            'accent' => '#E11D48',
        ],
        'admin_design_style' => 'modern',
        'admin_button_shape' => 'rounded',
        'admin_button_effect' => 'shimmer',
    ]);

    $updateTheme->assertOk()
        ->assertJsonPath('active_preset_slug', 'petro-navy')
        ->assertJsonPath('design_style', 'glass')
        ->assertJsonPath('button_shape', 'pill')
        ->assertJsonPath('button_effect', 'liquid')
        ->assertJsonPath('landing_design_style', 'industrial')
        ->assertJsonPath('landing_button_shape', 'square')
        ->assertJsonPath('landing_header_settings.mode', 'solid')
        ->assertJsonPath('landing_header_settings.color_source', 'custom')
        ->assertJsonPath('landing_header_settings.info_bar_background_color', '#112233')
        ->assertJsonPath('landing_header_settings.menu_bar_text_color', '#F8FAFC')
        ->assertJsonPath('landing_header_settings.radius', 24)
        ->assertJsonPath('landing_header_settings.wave_colors.1', '#EF4444')
        ->assertJsonPath('landing_header_settings.wave_bottom_color', '#EF4444')
        ->assertJsonPath('public_page_title_settings.wave_color', '#DC2626')
        ->assertJsonPath('public_page_title_settings.wave_colors.2', '#F87171')
        ->assertJsonPath('public_page_title_settings.radius', 32)
        ->assertJsonPath('public_page_title_settings.min_height', 240)
        ->assertJsonPath('public_page_title_settings.title_font_size', 40)
        ->assertJsonPath('public_page_title_settings.title_font_family', 'lalezar')
        ->assertJsonPath('public_page_title_settings.brand_box_size', 72)
        ->assertJsonPath('public_page_title_settings.icon_box_size', 96)
        ->assertJsonPath('public_page_title_settings.icon_size', 48)
        ->assertJsonPath('public_page_title_settings.padding_top', 20)
        ->assertJsonPath('public_page_title_settings.padding_bottom', 40)
        ->assertJsonPath('public_page_title_settings.content_alignment', 'bottom')
        ->assertJsonPath('public_page_title_settings.show_brand_logo', false)
        ->assertJsonPath('public_page_title_settings.show_subtitle', false)
        ->assertJsonPath('public_page_title_settings.show_badge', false)
        ->assertJsonPath('public_page_title_settings.header_decoration', 'none')
        ->assertJsonPath('admin_design_style', 'modern')
        ->assertJsonPath('admin_palette.primary', '#0F4C81')
        ->assertJsonPath('admin_palette.surface', '#FFFFFF')
        ->assertJsonPath('active_palette.headerBg', '#FFFFFF');

    $compactTitleSettings = $updateTheme->json();
    $compactTitleSettings['public_page_title_settings']['min_height'] = 0;
    $this->withToken($token)->putJson('/api/v1/admin/themes', $compactTitleSettings)
        ->assertOk()
        ->assertJsonPath('public_page_title_settings.min_height', 0);

    $serializedTitleSettings = $updateTheme->json();
    $serializedTitleSettings['public_page_title_settings'] = json_encode(
        $serializedTitleSettings['public_page_title_settings'],
        JSON_THROW_ON_ERROR,
    );
    $this->withToken($token)->putJson('/api/v1/admin/themes', $serializedTitleSettings)
        ->assertOk()
        ->assertJsonPath('public_page_title_settings.header_decoration', 'none');

    $legacyTitleSettings = $updateTheme->json();
    $legacyTitleSettings['public_page_title_settings']['about_show_decorative_cube'] = false;
    $legacyTitleSettings['public_page_title_settings']['about_header_decoration'] = 'cube';
    $this->withToken($token)->putJson('/api/v1/admin/themes', $legacyTitleSettings)
        ->assertOk()
        ->assertJsonPath('public_page_title_settings.header_decoration', 'none')
        ->assertJsonMissingPath('public_page_title_settings.about_show_decorative_cube')
        ->assertJsonMissingPath('public_page_title_settings.about_header_decoration');

    $legacyOnlyTitleSettings = $updateTheme->json();
    unset($legacyOnlyTitleSettings['public_page_title_settings']['header_decoration']);
    $legacyOnlyTitleSettings['public_page_title_settings']['about_show_decorative_cube'] = true;
    $this->withToken($token)->putJson('/api/v1/admin/themes', $legacyOnlyTitleSettings)
        ->assertOk()
        ->assertJsonPath('public_page_title_settings.header_decoration', 'cube')
        ->assertJsonMissingPath('public_page_title_settings.about_show_decorative_cube');

    $invalidHeaderSettings = $updateTheme->json();
    $invalidHeaderSettings['landing_header_settings']['radius'] = 999;
    $this->withToken($token)->putJson('/api/v1/admin/themes', $invalidHeaderSettings)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('landing_header_settings.radius');

    $invalidPageTitleSettings = $updateTheme->json();
    $invalidPageTitleSettings['public_page_title_settings']['radius'] = 999;
    $this->withToken($token)->putJson('/api/v1/admin/themes', $invalidPageTitleSettings)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('public_page_title_settings.radius');

    $invalidPageIconSize = $updateTheme->json();
    $invalidPageIconSize['public_page_title_settings']['icon_size'] = 100;
    $this->withToken($token)->putJson('/api/v1/admin/themes', $invalidPageIconSize)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('public_page_title_settings.icon_size');

    $invalidPagePadding = $updateTheme->json();
    $invalidPagePadding['public_page_title_settings']['padding_bottom'] = 241;
    $this->withToken($token)->putJson('/api/v1/admin/themes', $invalidPagePadding)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('public_page_title_settings.padding_bottom');

    $invalidWaveColor = $updateTheme->json();
    $invalidWaveColor['landing_header_settings']['wave_colors'][1] = 'red';
    $this->withToken($token)->putJson('/api/v1/admin/themes', $invalidWaveColor)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('landing_header_settings.wave_colors.1');

    $invalidManualHeaderColor = $updateTheme->json();
    $invalidManualHeaderColor['landing_header_settings']['menu_bar_background_color'] = 'red';
    $this->withToken($token)->putJson('/api/v1/admin/themes', $invalidManualHeaderColor)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('landing_header_settings.menu_bar_background_color');
});

it('requires a valid server-side captcha for login', function (): void {
    $credentials = [
        'email' => env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'),
        'password' => env('SUPER_ADMIN_PASSWORD', 'Testing-Only-Super-Admin-2026!'),
    ];

    $this->postJson('/api/v1/auth/login', $credentials)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['captcha_key', 'captcha']);

    $payload = loginPayloadWithCaptcha($this, array_merge($credentials, ['captcha' => 'wrong']));
    $this->postJson('/api/v1/auth/login', $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('captcha');
});

it('preserves the captcha challenge when completing two-factor login', function (): void {
    $secret = (new Google2FA)->generateSecretKey();
    User::query()
        ->where('email', env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'))
        ->firstOrFail()
        ->update([
            'two_factor_enabled' => true,
            'two_factor_secret' => $secret,
        ]);

    $credentials = [
        'email' => env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'),
        'password' => env('SUPER_ADMIN_PASSWORD', 'Testing-Only-Super-Admin-2026!'),
    ];

    $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this, $credentials))
        ->assertOk()
        ->assertJsonPath('requires_2fa', true);

    $payload = loginPayloadWithCaptcha($this, $credentials);
    $payload['two_factor_code'] = (new Google2FA)->getCurrentOtp($secret);

    $this->postJson('/api/v1/auth/login', $payload)
        ->assertOk()
        ->assertJsonStructure(['token', 'user']);
});
