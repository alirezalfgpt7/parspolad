<?php

use Database\Seeders\DatabaseSeeder;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('persists public logo, social, contact bar, and SEO settings', function (): void {
    $login = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this));
    $login->assertOk();

    $this->withToken($login->json('token'))
        ->putJson('/api/v1/admin/settings', [
            'company' => [
                'logo_url' => '/storage/logos/custom-main.png',
                'logo_small_url' => '/storage/logos/custom-mark.png',
                'instagram_url' => 'https://instagram.com/parspoolad',
                'telegram_url' => 'https://t.me/parspoolad',
            ],
            'seo' => [
                'site_title' => 'عنوان فارسی آزمون',
                'site_title_en' => 'Test English title',
                'meta_description' => 'توضیحات فارسی آزمون',
                'meta_description_en' => 'Test English description',
                'keywords' => 'کلمه، آزمون',
                'keywords_en' => 'test, keyword',
                'meta_image' => '/storage/seo/share.png',
                'robots' => 'noindex,follow',
            ],
            'site' => [
                'info_bar_enabled' => false,
                'info_bar_phone' => '09360000000',
            ],
            'media' => [
                'default_image_url' => '/storage/default-images/fallback.jpg',
            ],
            'email' => [
                'smtp_host' => '',
            ],
        ])
        ->assertOk();

    $this->getJson('/api/v1/bootstrap')
        ->assertOk()
        ->assertJsonPath('company.logo_url', '/storage/logos/custom-main.png')
        ->assertJsonPath('company.logo_small_url', '/storage/logos/custom-mark.png')
        ->assertJsonPath('company.instagram_url', 'https://instagram.com/parspoolad')
        ->assertJsonPath('company.telegram_url', 'https://t.me/parspoolad')
        ->assertJsonPath('seo.site_title_en', 'Test English title')
        ->assertJsonPath('seo.meta_description_en', 'Test English description')
        ->assertJsonPath('seo.meta_image', '/storage/seo/share.png')
        ->assertJsonPath('seo.robots', 'noindex,follow')
        ->assertJsonPath('site.info_bar_enabled', false)
        ->assertJsonPath('site.info_bar_phone', '09360000000')
        ->assertJsonPath('media.default_image_url', '/storage/default-images/fallback.jpg');
});

it('provides bilingual form, CAPTCHA, and table text through public settings', function (): void {
    $this->getJson('/api/v1/bootstrap')
        ->assertOk()
        ->assertJsonPath('site.contact_form_content.label_name.en', 'Full name')
        ->assertJsonPath('site.captcha_content.label.en', 'Enter the text shown in the image')
        ->assertJsonPath('site.table_header_translations.شناسه', 'ID');
});

it('persists customized English localization values in site settings', function (): void {
    $login = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this));
    $login->assertOk();

    $this->withToken($login->json('token'))
        ->putJson('/api/v1/admin/settings', [
            'site' => [
                'contact_form_content' => [
                    'label_name' => ['fa' => 'نام کامل', 'en' => 'Your name'],
                ],
                'captcha_content' => [
                    'label' => ['fa' => 'کد امنیتی', 'en' => 'Enter security text'],
                ],
                'table_header_translations' => [
                    'شناسه' => 'Record ID',
                ],
            ],
        ])
        ->assertOk();

    $this->getJson('/api/v1/bootstrap')
        ->assertOk()
        ->assertJsonPath('site.contact_form_content.label_name.en', 'Your name')
        ->assertJsonPath('site.captcha_content.label.en', 'Enter security text')
        ->assertJsonPath('site.table_header_translations.شناسه', 'Record ID');
});
