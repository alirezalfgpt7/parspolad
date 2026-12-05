<?php

use App\Models\Article;
use App\Models\Banner;
use App\Models\Page;
use App\Models\Project;
use Database\Seeders\DatabaseSeeder;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('returns only configured homepage records in the chosen order and count', function (): void {
    $firstProject = Project::factory()->create(['title_fa' => 'پروژهٔ انتخابی اول']);
    $secondProject = Project::factory()->create(['title_fa' => 'پروژهٔ انتخابی دوم']);
    Article::query()->update(['published_at' => '2100-01-01']);
    $olderArticle = Article::factory()->create(['published_at' => '1900-01-01']);
    Article::factory()->create(['published_at' => '2100-01-01']);

    $page = Page::query()->where('slug', 'home-spotlight')->firstOrFail();
    $page->metadata = [
        ...($page->metadata ?? []),
        'home_sections' => [
            'projects' => [
                'mode' => 'selected',
                'limit' => 1,
                'selected_items' => [
                    ['id' => $secondProject->id, 'label' => $secondProject->title_fa],
                    ['id' => $firstProject->id, 'label' => $firstProject->title_fa],
                ],
            ],
            'articles' => ['mode' => 'oldest', 'limit' => 1],
            'services' => ['mode' => 'ordered', 'limit' => 0],
            'products' => ['mode' => 'ordered', 'limit' => 4, 'enabled' => false],
        ],
    ];
    $page->save();

    $this->getJson('/api/v1/homepage-sections')
        ->assertOk()
        ->assertJsonCount(1, 'data.projects')
        ->assertJsonPath('data.projects.0.id', $secondProject->id)
        ->assertJsonCount(1, 'data.articles')
        ->assertJsonPath('data.articles.0.id', $olderArticle->id)
        ->assertJsonCount(0, 'data.services')
        ->assertJsonCount(0, 'data.products');
});

it('returns active banners for every homepage placement while excluding banners for other pages', function (): void {
    $afterPerformance = Banner::factory()->create([
        'title_fa' => 'بنر پس از عملکرد',
        'placement' => 'home_after_performance',
    ]);
    $afterPartners = Banner::factory()->create([
        'title_fa' => 'بنر پس از شرکا',
        'placement' => 'home_after_partners',
    ]);
    Banner::factory()->create(['placement' => 'projects_top']);
    Banner::factory()->create(['placement' => 'home_after_news', 'is_active' => false]);

    $page = Page::query()->where('slug', 'home-spotlight')->firstOrFail();
    $page->metadata = [
        ...($page->metadata ?? []),
        'home_sections' => [
            'banners' => [
                'mode' => 'selected',
                'limit' => 50,
                'selected_items' => [
                    ['id' => $afterPartners->id],
                    ['id' => $afterPerformance->id],
                ],
            ],
        ],
    ];
    $page->save();

    $this->getJson('/api/v1/homepage-sections')
        ->assertOk()
        ->assertJsonPath('data.banners.0.id', $afterPartners->id)
        ->assertJsonPath('data.banners.0.placement', 'home_after_partners')
        ->assertJsonPath('data.banners.1.id', $afterPerformance->id)
        ->assertJsonPath('data.banners.1.placement', 'home_after_performance')
        ->assertJsonCount(2, 'data.banners');
});

it('seeds four distinct homepage banners with responsive artwork and layout presets', function (): void {
    $seededBanners = Banner::query()
        ->whereIn('title_fa', [
            'آماده همکاری در مناقصات و تأمین تجهیزات سرچاهی و درون‌چاهی',
            'آزمون‌های دقیق، اطمینان در هر فشار',
            'از طراحی مهندسی تا ساخت بومی',
            'تجهیزات یکپارچه برای پروژه‌های پیچیده',
        ])
        ->get()
        ->keyBy('title_fa');

    expect($seededBanners)->toHaveCount(4)
        ->and($seededBanners->pluck('image_url')->unique())->toHaveCount(4)
        ->and($seededBanners->pluck('height_preset')->all())->toContain('micro', 'short', 'standard', 'tall')
        ->and($seededBanners->pluck('margin_top_preset')->all())->toContain('wide', 'tight')
        ->and($seededBanners->pluck('margin_bottom_preset')->all())->toContain('tight', 'standard');
});
