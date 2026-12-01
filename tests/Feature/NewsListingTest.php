<?php

use App\Models\Article;
use App\Models\ArticleCategory;
use Database\Seeders\DatabaseSeeder;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('provides article categories and filters the public article listing', function (): void {
    $category = ArticleCategory::query()->create([
        'slug' => 'technical-news-test',
        'name_fa' => 'اخبار فنی تست',
        'name_en' => 'Technical news test',
    ]);
    $otherCategory = ArticleCategory::query()->create([
        'slug' => 'technical-releases-test',
        'name_fa' => 'انتشار فنی تست',
        'name_en' => 'Technical releases test',
    ]);

    $matchingArticle = Article::factory()->create([
        'title_en' => 'Furnace report',
        'content_en' => '<p>DeepContentToken appears in the article body.</p>',
        'category_fa' => $category->name_fa,
        'category_en' => $category->name_en,
        'article_category_id' => $category->id,
    ]);
    Article::factory()->create([
        'title_en' => 'Furnace update',
        'category_fa' => $otherCategory->name_fa,
        'category_en' => $otherCategory->name_en,
        'article_category_id' => $otherCategory->id,
    ]);

    $this->getJson('/api/v1/articles/filters')
        ->assertOk()
        ->assertJsonFragment(['slug' => $category->slug, 'name_en' => $category->name_en]);

    $this->getJson('/api/v1/articles?q=DeepContentToken&category='.$category->slug)
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $matchingArticle->id);
});
