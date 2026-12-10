<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\JsonResponse;

class PwaManifestController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $logos = Setting::query()
            ->where('group', 'logos')
            ->whereIn('key', ['pwa_icon_192', 'pwa_icon_512', 'pwa_icon_maskable_512'])
            ->pluck('value', 'key');

        $icon = static fn (string $key, string $fallback): string =>
            filled($logos->get($key)) ? (string) $logos->get($key) : $fallback;

        return response()->json([
            'id' => '/',
            'name' => 'پارس پولاد آقایی',
            'short_name' => 'پارس پولاد',
            'description' => 'پارس پولاد آقایی؛ طراحی و تأمین تجهیزات صنعت نفت، گاز و پتروشیمی.',
            'theme_color' => '#B91C1C',
            'background_color' => '#F8FAFC',
            'display_override' => ['fullscreen', 'standalone'],
            'display' => 'standalone',
            'dir' => 'rtl',
            'lang' => 'fa',
            'start_url' => '/',
            'scope' => '/',
            'icons' => [
                [
                    'src' => $icon('pwa_icon_192', '/pwa-192x192.png'),
                    'sizes' => '192x192',
                    'type' => 'image/png',
                    'purpose' => 'any',
                ],
                [
                    'src' => $icon('pwa_icon_512', '/pwa-512x512.png'),
                    'sizes' => '512x512',
                    'type' => 'image/png',
                    'purpose' => 'any',
                ],
                [
                    'src' => $icon('pwa_icon_maskable_512', '/pwa-maskable-512x512.png'),
                    'sizes' => '512x512',
                    'type' => 'image/png',
                    'purpose' => 'maskable',
                ],
            ],
        ], 200, [
            'Content-Type' => 'application/manifest+json; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }
}
