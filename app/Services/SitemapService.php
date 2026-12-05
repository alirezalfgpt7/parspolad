<?php

namespace App\Services;

use App\Models\Article;
use App\Models\Page;
use App\Models\Project;
use App\Models\PhotoAlbum;
use App\Models\Product;
use Illuminate\Support\Collection;

class SitemapService
{
    public function entries(): Collection
    {
        $entries = collect([
            ['path' => '/', 'title_fa' => 'صفحه اصلی', 'title_en' => 'Home', 'updated_at' => now()],
            ['path' => '/about', 'title_fa' => 'درباره ما', 'title_en' => 'About Us', 'updated_at' => now()],
            ['path' => '/machinery', 'title_fa' => 'ماشین‌آلات و تجهیزات تولیدی', 'title_en' => 'Manufacturing Machinery & Equipment', 'updated_at' => now()],
            ['path' => '/services', 'title_fa' => 'خدمات', 'title_en' => 'Services', 'updated_at' => now()],
            ['path' => '/products', 'title_fa' => 'محصولات', 'title_en' => 'Products', 'updated_at' => now()],
            ['path' => '/projects', 'title_fa' => 'پروژه‌ها', 'title_en' => 'Projects', 'updated_at' => now()],
            ['path' => '/contracts', 'title_fa' => 'قراردادها', 'title_en' => 'Contracts', 'updated_at' => now()],
            ['path' => '/licenses', 'title_fa' => 'گواهینامه‌ها', 'title_en' => 'Certificates', 'updated_at' => now()],
            ['path' => '/org-chart', 'title_fa' => 'ساختار سازمانی', 'title_en' => 'Organization', 'updated_at' => now()],
            ['path' => '/org-team', 'title_fa' => 'مدیران و اعضای تیم', 'title_en' => 'Management and Team', 'updated_at' => now()],
            ['path' => '/news', 'title_fa' => 'اخبار و مقالات', 'title_en' => 'News and Articles', 'updated_at' => now()],
            ['path' => '/albums', 'title_fa' => 'آلبوم تصاویر', 'title_en' => 'Photo Albums', 'updated_at' => now()],
            ['path' => '/contact', 'title_fa' => 'تماس با ما', 'title_en' => 'Contact Us', 'updated_at' => now()],
            ['path' => '/rfq', 'title_fa' => 'درخواست همکاری و استعلام', 'title_en' => 'Request for Quotation', 'updated_at' => now()],
            ['path' => '/faq', 'title_fa' => 'سوالات متداول', 'title_en' => 'FAQ', 'updated_at' => now()],
            ['path' => '/legal', 'title_fa' => 'قوانین و حریم خصوصی', 'title_en' => 'Legal and Privacy', 'updated_at' => now()],
            ['path' => '/sitemap', 'title_fa' => 'نقشه سایت', 'title_en' => 'Sitemap', 'updated_at' => now()],
        ])->keyBy('path');

        Page::query()->get(['slug', 'title_fa', 'title_en', 'metadata', 'updated_at'])
            ->each(function (Page $page) use ($entries): void {
                $path = $page->metadata['path'] ?? null;
                if (! $this->isPublicPath($path)) {
                    return;
                }

                $entries->put($path, [
                    'path' => $path,
                    'title_fa' => $page->title_fa,
                    'title_en' => $page->title_en,
                    'updated_at' => $page->updated_at,
                ]);
            });

        Project::query()->get(['slug', 'title_fa', 'title_en', 'updated_at'])
            ->each(function (Project $project) use ($entries): void {
                $entries->put('/projects/'.$project->slug, [
                    'path' => '/projects/'.$project->slug,
                    'title_fa' => $project->title_fa,
                    'title_en' => $project->title_en,
                    'updated_at' => $project->updated_at,
                ]);
            });

        Product::query()->get(['slug', 'name_fa', 'name_en', 'updated_at'])
            ->each(function (Product $product) use ($entries): void {
                $entries->put('/products/'.$product->slug, [
                    'path' => '/products/'.$product->slug,
                    'title_fa' => $product->name_fa,
                    'title_en' => $product->name_en,
                    'updated_at' => $product->updated_at,
                ]);
            });

        PhotoAlbum::query()->where('is_active', true)
            ->get(['slug', 'title_fa', 'title_en', 'updated_at'])
            ->each(function (PhotoAlbum $album) use ($entries): void {
                $entries->put('/albums/'.$album->slug, [
                    'path' => '/albums/'.$album->slug,
                    'title_fa' => $album->title_fa,
                    'title_en' => $album->title_en,
                    'updated_at' => $album->updated_at,
                ]);
            });

        Article::query()->whereNotNull('published_at')->where('published_at', '<=', now())
            ->get(['slug', 'title_fa', 'title_en', 'updated_at'])
            ->each(function (Article $article) use ($entries): void {
                $entries->put('/news/'.$article->slug, [
                    'path' => '/news/'.$article->slug,
                    'title_fa' => $article->title_fa,
                    'title_en' => $article->title_en,
                    'updated_at' => $article->updated_at,
                ]);
            });

        return $entries->values();
    }

    private function isPublicPath(mixed $path): bool
    {
        return is_string($path)
            && preg_match('~^/(?!/)(?!admin(?:/|$))[A-Za-z0-9/_-]*$~', $path) === 1;
    }
}
