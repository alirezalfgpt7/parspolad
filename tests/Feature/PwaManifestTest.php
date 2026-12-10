<?php

use App\Models\Setting;

it('serves the install manifest with the current default PWA branding', function (): void {
    $this->get('/manifest.webmanifest')
        ->assertOk()
        ->assertHeaderContains('Content-Type', 'application/manifest+json')
        ->assertHeaderContains('Cache-Control', 'no-store')
        ->assertJsonPath('name', 'پارس پولاد آقایی')
        ->assertJsonPath('short_name', 'پارس پولاد')
        ->assertJsonPath('start_url', '/')
        ->assertJsonPath('display', 'standalone')
        ->assertJsonPath('dir', 'rtl')
        ->assertJsonPath('icons.0.src', '/pwa-192x192.png')
        ->assertJsonPath('icons.1.src', '/pwa-512x512.png')
        ->assertJsonPath('icons.2.src', '/pwa-maskable-512x512.png');
});

it('uses the public PWA icons configured in logo settings', function (): void {
    foreach ([
        'pwa_icon_192' => '/storage/logos/custom-192.png',
        'pwa_icon_512' => '/storage/logos/custom-512.png',
        'pwa_icon_maskable_512' => '/storage/logos/custom-maskable.png',
    ] as $key => $value) {
        Setting::query()->updateOrCreate(
            ['key' => $key],
            ['group' => 'logos', 'value' => $value],
        );
    }

    $this->get('/manifest.webmanifest')
        ->assertOk()
        ->assertJsonPath('icons.0.src', '/storage/logos/custom-192.png')
        ->assertJsonPath('icons.1.src', '/storage/logos/custom-512.png')
        ->assertJsonPath('icons.2.src', '/storage/logos/custom-maskable.png');
});
