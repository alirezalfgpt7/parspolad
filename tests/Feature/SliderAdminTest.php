<?php

use App\Models\MediaFile;
use App\Models\Slide;
use Database\Seeders\DatabaseSeeder;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('allows an administrator to delete a slider and its slides', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()
        ->json('token');

    $slider = $this->withToken($token)->getJson('/api/v1/admin/sliders')
        ->assertOk()
        ->json('data.0');

    $this->withToken($token)->deleteJson("/api/v1/admin/sliders/{$slider['id']}")
        ->assertOk()
        ->assertJsonPath('ok', true);

    $this->assertDatabaseMissing('sliders', ['id' => $slider['id']]);
    $this->assertDatabaseMissing('slides', ['slider_id' => $slider['id']]);
});

it('rejects duplicate slide ids before applying a reorder', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()
        ->json('token');
    $slider = $this->withToken($token)->getJson('/api/v1/admin/sliders')
        ->assertOk()
        ->json('data.0');
    $slideId = $slider['slides'][0]['id'];
    $originalSortOrder = Slide::query()->findOrFail($slideId)->sort_order;

    $this->withToken($token)->postJson('/api/v1/admin/sliders/reorder', [
        'slide_ids' => [$slideId, $slideId],
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slide_ids.1');

    expect(Slide::query()->findOrFail($slideId)->sort_order)->toBe($originalSortOrder);
});

it('validates slide duration and media updates without clearing existing slides', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()
        ->json('token');

    $slider = $this->withToken($token)->getJson('/api/v1/admin/sliders')
        ->assertOk()
        ->json('data.0');
    $slides = $slider['slides'];
    $existingCount = count($slides);
    expect($slides[0]['transition_duration_ms'])->toBe(1800);
    expect($slides[0]['media_loop'])->toBeTrue();

    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}", [
        'pause_on_hover' => false,
    ])->assertOk()
        ->assertJsonPath('data.pause_on_hover', false);
    $this->getJson('/api/v1/sliders')
        ->assertOk()
        ->assertJsonPath('data.0.pause_on_hover', false);

    $invalidSlides = $slides;
    $invalidSlides[0]['duration_ms'] = 2000;

    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.duration_ms');

    $invalidSlides = $slides;
    $invalidSlides[0]['transition_duration_ms'] = 300;
    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.transition_duration_ms');

    $invalidSlides = $slides;
    $invalidSlides[0]['text_border_width'] = 13;
    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.text_border_width');

    $invalidSlides = $slides;
    $invalidSlides[0]['media_loop'] = 'not-a-boolean';
    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.media_loop');

    $invalidSlides = $slides;
    $invalidSlides[0]['media_fit'] = 'stretch';
    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.media_fit');

    $invalidSlides = $slides;
    $invalidSlides[0]['mobile_media'] = '/storage/hero/mobile-only.mp4';
    $invalidSlides[0]['mobile_media_type'] = 'image';
    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.mobile_media');

    $privateMedia = MediaFile::query()->create([
        'name' => 'private-slide.jpg',
        'url' => '/storage/private/private-slide.jpg',
        'mime_type' => 'image/jpeg',
        'extension' => 'jpg',
        'size_bytes' => 100,
        'folder' => 'hero',
        'requires_auth' => true,
    ]);
    $invalidSlides = $slides;
    $invalidSlides[0]['desktop_media'] = "/api/v1/media/{$privateMedia->id}/preview?expires=9999999999&signature=private";
    $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $invalidSlides,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('slides.0.desktop_media');

    $slides[0]['mobile_media'] = '/storage/videos/mobile-only.mp4';
    $slides[0]['mobile_media_type'] = 'video';
    $slides[0]['media_loop'] = false;
    $slides[0]['transition_duration_ms'] = 2400;
    $slides[0]['media_fit'] = 'contain';
    $slides[0]['media_position'] = 'top';
    $slides[0]['mobile_media_fit'] = 'cover';
    $slides[0]['mobile_media_position'] = 'bottom';
    $slides[0]['particles_position'] = 'under';
    $slides[0]['subtitle_color'] = '#123456';
    $slides[0]['text_border_enabled'] = true;
    $slides[0]['text_border_color'] = '#00FFAA';
    $slides[0]['text_border_width'] = 4;
    $slides[0]['button_text_color'] = '#111111';
    $slides[0]['cta_text_fa'] = null;
    $slides[0]['cta_text_en'] = null;
    $slides[0]['cta_link'] = null;
    $saved = $this->withToken($token)->putJson("/api/v1/admin/sliders/{$slider['id']}/slides", [
        'slides' => $slides,
    ])->assertOk()
        ->assertJsonPath('data.slides.0.mobile_media', '/storage/videos/mobile-only.mp4')
        ->assertJsonPath('data.slides.0.mobile_media_type', 'video')
        ->assertJsonPath('data.slides.0.media_loop', false)
        ->assertJsonPath('data.slides.0.transition_duration_ms', 2400)
        ->assertJsonPath('data.slides.0.media_fit', 'contain')
        ->assertJsonPath('data.slides.0.media_position', 'top')
        ->assertJsonPath('data.slides.0.mobile_media_fit', 'cover')
        ->assertJsonPath('data.slides.0.mobile_media_position', 'bottom')
        ->assertJsonPath('data.slides.0.particles_position', 'under')
        ->assertJsonPath('data.slides.0.subtitle_color', '#123456')
        ->assertJsonPath('data.slides.0.text_border_enabled', true)
        ->assertJsonPath('data.slides.0.text_border_color', '#00FFAA')
        ->assertJsonPath('data.slides.0.text_border_width', 4)
        ->assertJsonPath('data.slides.0.button_text_color', '#111111')
        ->assertJsonPath('data.slides.0.cta_link', '')
        ->json('data.slides');

    expect(count($saved))->toBe($existingCount);

    $this->getJson('/api/v1/bootstrap')
        ->assertOk()
        ->assertJsonPath('sliders.0.slides.0.mobile_media_type', 'video')
        ->assertJsonPath('sliders.0.slides.0.media_loop', false)
        ->assertJsonPath('sliders.0.slides.0.mobile_media_fit', 'cover')
        ->assertJsonPath('sliders.0.slides.0.mobile_media_position', 'bottom')
        ->assertJsonPath('sliders.0.slides.0.particles_position', 'under');
    $this->getJson('/api/v1/bootstrap')
        ->assertOk()
        ->assertJsonPath('sliders.0.slides.0.subtitle_color', '#123456')
        ->assertJsonPath('sliders.0.slides.0.text_border_enabled', true)
        ->assertJsonPath('sliders.0.slides.0.text_border_color', '#00FFAA')
        ->assertJsonPath('sliders.0.slides.0.text_border_width', 4)
        ->assertJsonPath('sliders.0.slides.0.button_text_color', '#111111');
});
