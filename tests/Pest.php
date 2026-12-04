<?php

use App\Services\CaptchaChallengeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class)->in('Feature');

function captchaChallengePayload(string $kind = 'letters'): array
{
    $captcha = app(CaptchaChallengeService::class)->issue($kind);
    $svg = base64_decode(substr($captcha['img'], strlen('data:image/svg+xml;base64,')), true);
    preg_match_all('/<text\b[^>]*>(.*?)<\/text>/s', (string) $svg, $matches);
    $answer = implode('', array_map(
        fn (string $text): string => html_entity_decode($text, ENT_QUOTES | ENT_XML1, 'UTF-8'),
        $matches[1] ?? [],
    ));

    return [
        'captcha_key' => $captcha['key'],
        'captcha' => $answer,
    ];
}

function loginPayloadWithCaptcha(TestCase $test, array $credentials = []): array
{
    return array_replace([
        'email' => env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'),
        'password' => env('SUPER_ADMIN_PASSWORD', 'Testing-Only-Super-Admin-2026!'),
    ], captchaChallengePayload(), $credentials);
}
