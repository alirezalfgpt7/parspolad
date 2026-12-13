<?php

namespace Database\Seeders;

use App\Models\Article;
use Illuminate\Database\Seeder;

class PortalArticleSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-articles.json')['articles'] as $article) {
            $category = ArticleCategoryResolver::resolve(
                $article['category_fa'],
                $article['category_en'],
            );
            $article['article_category_id'] = $category->id;
            SeederData::upsert(Article::class, 'slug', $article);
        }
    }
}
