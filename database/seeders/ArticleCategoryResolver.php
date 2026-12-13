<?php

namespace Database\Seeders;

use App\Models\ArticleCategory;
use Illuminate\Support\Str;

final class ArticleCategoryResolver
{
    public static function resolve(string $nameFa, string $nameEn): ArticleCategory
    {
        $category = SeederData::queryFor(ArticleCategory::class)
            ->where('name_fa', $nameFa)
            ->where('name_en', $nameEn)
            ->first();

        if ($category !== null) {
            if (method_exists($category, 'trashed') && $category->trashed()) {
                $category->restore();
            }

            return $category;
        }

        $key = $nameFa.'|'.$nameEn;
        $slug = (Str::slug($nameEn) ?: 'category').'-'.substr(sha1($key), 0, 8);
        $category = SeederData::upsert(ArticleCategory::class, 'slug', [
            'slug' => $slug,
            'name_fa' => $nameFa,
            'name_en' => $nameEn,
        ]);

        if (method_exists($category, 'trashed') && $category->trashed()) {
            $category->restore();
        }

        return $category;
    }
}
