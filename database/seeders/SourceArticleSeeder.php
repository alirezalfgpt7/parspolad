<?php

namespace Database\Seeders;

use App\Models\Article;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class SourceArticleSeeder extends SourceAssetSeeder
{
    private const CATEGORIES = [
        'downhole-engineering-9bdbfd8b' => [
            'name_fa' => 'مقالات فنی درون‌چاهی',
            'name_en' => 'Downhole Engineering',
        ],
        'drilling-knowledge-30f546e2' => [
            'name_fa' => 'دانش فنی حفاری',
            'name_en' => 'Drilling Knowledge',
        ],
    ];

    public function run(): void
    {
        $articles = SeederData::databaseJson('source-articles.json')['articles'];

        DB::transaction(function () use ($articles): void {
            foreach ($articles as $articleData) {
                $this->seedArticle($articleData);
            }
        });
    }

    private function seedArticle(array $data): void
    {
        $categoryNames = self::CATEGORIES[$data['category_slug']] ?? null;
        if ($categoryNames === null) {
            throw new RuntimeException("Unknown article category [{$data['category_slug']}].");
        }

        $category = ArticleCategoryResolver::resolve(
            $categoryNames['name_fa'],
            $categoryNames['name_en'],
        );

        foreach ($data['source_images'] ?? [] as $sourceImage) {
            $this->copySource($sourceImage['source'], $sourceImage['url']);
        }

        if (isset($data['source_docx'])) {
            $docxSource = $data['source_docx'];
            $this->copySource($docxSource, $data['download']['url']);

            foreach ($data['source_media'] ?? [] as $sourceMedia) {
                $this->extractDocxMedia($docxSource, $sourceMedia['source'], $sourceMedia['url']);
            }
        }

        $article = Article::withTrashed()->where('slug', $data['slug'])->first();
        if ($article === null) {
            $article = new Article;
        } elseif ($article->trashed()) {
            $article->restore();
        }

        $attributes = Arr::only($data, $article->getFillable());
        $attributes['article_category_id'] = $category->id;
        $attributes['category_fa'] = $category->name_fa;
        $attributes['category_en'] = $category->name_en;
        $article->fill($attributes);
        $article->save();
    }
}
