<?php

namespace Database\Seeders;

use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\Product;
use App\Models\ProductCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use RuntimeException;
use ZipArchive;

class ProductSourceSeeder extends Seeder
{
    private const SOURCE_ROOT = 'منابع سایت/my-header-kit/product';

    public function run(): void
    {
        $path = database_path('seeders/data/product-source-catalog.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read product source catalog at [{$path}].");
        }

        $data = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($data): void {
            foreach ($data['products'] as $productData) {
                $this->seedProduct($productData);
            }

            foreach ($data['articles'] as $articleData) {
                $this->seedArticle($articleData);
            }
        });
    }

    private function seedProduct(array $data): void
    {
        $category = $this->productCategory(
            $data['category_fa'],
            $data['category_en'],
        );

        $product = Product::withTrashed()
            ->where('slug', $data['slug'])
            ->first();

        if ($product === null) {
            $product = new Product;
        } elseif ($product->trashed()) {
            $product->restore();
        }

        $attributes = Arr::only($data, (new Product)->getFillable());
        $attributes['category_id'] = $category->id;
        $attributes['specs_en'] = $data['specs_en'] ?? [];
        $product->fill($attributes);
        $product->save();

        $images = [];
        foreach ($data['source_images'] ?? [] as $sourceImage) {
            $this->copySource($sourceImage['source'], $sourceImage['url']);
            $images[] = $sourceImage['url'];
        }

        if ($images === []) {
            $images[] = $data['image_url'];
        }

        $product->images()->delete();
        $product->images()->createMany(array_map(
            fn (string $url, int $sortOrder): array => [
                'image_url' => $url,
                'sort_order' => $sortOrder,
            ],
            $images,
            array_keys($images),
        ));

        $documents = [];
        foreach ($data['documents'] ?? [] as $document) {
            $this->copySource($document['source'], $document['file_url']);
            $documents[] = [
                'title_fa' => $document['title_fa'],
                'title_en' => $document['title_en'],
                'file_url' => $document['file_url'],
                'file_type' => $document['file_type'] ?? 'pdf',
                'requires_auth' => false,
                'sort_order' => count($documents),
            ];
        }

        $product->documents()->delete();
        if ($documents !== []) {
            $product->documents()->createMany($documents);
        }
    }

    private function seedArticle(array $data): void
    {
        $category = $this->articleCategory($data['category_slug']);

        foreach ($data['source_images'] ?? [] as $sourceImage) {
            $this->copySource($sourceImage['source'], $sourceImage['url']);
        }

        if (isset($data['source_docx'])) {
            $docxSource = $data['source_docx'];
            $this->copySource(
                $docxSource,
                $data['download']['url'],
            );

            foreach ($data['source_media'] ?? [] as $sourceMedia) {
                $this->extractDocxMedia(
                    $docxSource,
                    $sourceMedia['source'],
                    $sourceMedia['url'],
                );
            }
        }

        $article = Article::withTrashed()
            ->where('slug', $data['slug'])
            ->first();

        if ($article === null) {
            $article = new Article;
        } elseif ($article->trashed()) {
            $article->restore();
        }

        $attributes = Arr::only($data, (new Article)->getFillable());
        $attributes['article_category_id'] = $category->id;
        $attributes['category_fa'] = $category->name_fa;
        $attributes['category_en'] = $category->name_en;
        $article->fill($attributes);
        $article->save();
    }

    private function productCategory(string $nameFa, string $nameEn): ProductCategory
    {
        $category = ProductCategory::withTrashed()
            ->where('name_fa', $nameFa)
            ->where('name_en', $nameEn)
            ->first();

        if ($category !== null) {
            if ($category->trashed()) {
                $category->restore();
            }

            return $category;
        }

        $baseSlug = Str::slug($nameEn) ?: 'product-category';
        $slug = $baseSlug.'-'.substr(sha1($nameFa.'|'.$nameEn), 0, 8);
        $category = ProductCategory::withTrashed()
            ->where('slug', $slug)
            ->first();

        if ($category === null) {
            $category = new ProductCategory;
            $category->slug = $slug;
            $category->name_fa = $nameFa;
            $category->name_en = $nameEn;
            $category->is_active = true;
            $category->save();
        } elseif ($category->trashed()) {
            $category->restore();
        }

        return $category;
    }

    private function articleCategory(string $slug): ArticleCategory
    {
        $category = ArticleCategory::withTrashed()
            ->where('slug', $slug)
            ->first();

        if ($category !== null) {
            if ($category->trashed()) {
                $category->restore();
            }

            return $category;
        }

        $names = [
            'downhole-engineering-9bdbfd8b' => [
                'name_fa' => 'مقالات فنی درون‌چاهی',
                'name_en' => 'Downhole Engineering',
            ],
            'drilling-knowledge-30f546e2' => [
                'name_fa' => 'دانش فنی حفاری',
                'name_en' => 'Drilling Knowledge',
            ],
        ];

        if (! isset($names[$slug])) {
            throw new RuntimeException("Unknown article category [{$slug}].");
        }

        $category = new ArticleCategory;
        $category->slug = $slug;
        $category->fill($names[$slug]);
        $category->save();

        return $category;
    }

    private function copySource(string $relativeSource, string $url): void
    {
        $source = base_path(self::SOURCE_ROOT.'/'.$relativeSource);
        if (! is_file($source)) {
            throw new RuntimeException("Source file not found [{$source}].");
        }

        $target = $this->targetPath($url);
        File::ensureDirectoryExists(dirname($target));

        if (
            is_file($target)
            && hash_file('sha256', $source) === hash_file('sha256', $target)
        ) {
            return;
        }

        if (is_file($target) && ! File::delete($target)) {
            throw new RuntimeException("Unable to replace target file [{$target}].");
        }

        if (! File::copy($source, $target)) {
            throw new RuntimeException("Unable to copy source file [{$source}] to [{$target}].");
        }
    }

    private function extractDocxMedia(
        string $relativeDocx,
        string $mediaName,
        string $url,
    ): void {
        $source = base_path(self::SOURCE_ROOT.'/'.$relativeDocx);
        if (! is_file($source)) {
            throw new RuntimeException("Source DOCX not found [{$source}].");
        }

        $zip = new ZipArchive;
        if ($zip->open($source) !== true) {
            throw new RuntimeException("Unable to open source DOCX [{$source}].");
        }

        $contents = $zip->getFromName($mediaName);
        $zip->close();

        if ($contents === false) {
            throw new RuntimeException(
                "Media [{$mediaName}] not found inside source DOCX [{$source}].",
            );
        }

        $target = $this->targetPath($url);
        File::ensureDirectoryExists(dirname($target));
        if (is_file($target) && hash('sha256', file_get_contents($target)) === hash('sha256', $contents)) {
            return;
        }
        if (file_put_contents($target, $contents) === false) {
            throw new RuntimeException("Unable to write article media [{$target}].");
        }
    }

    private function targetPath(string $url): string
    {
        return public_path(ltrim($url, '/'));
    }
}
