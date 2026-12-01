<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $this->splitPage();
        $this->splitMenus();

        DB::table('slides')
            ->where('cta_link', '/contracts-licenses')
            ->where('cta_text_fa', 'like', '%گواهینامه%')
            ->update(['cta_link' => '/licenses', 'updated_at' => now()]);

        $spotlight = DB::table('pages')->where('slug', 'home-spotlight')->first(['id', 'metadata']);
        if ($spotlight !== null) {
            $metadata = json_decode((string) $spotlight->metadata, true) ?: [];
            if (($metadata['secondary_link'] ?? null) === '/contracts-licenses') {
                $metadata['secondary_link'] = '/licenses';
                DB::table('pages')->where('id', $spotlight->id)->update([
                    'metadata' => json_encode($metadata, JSON_THROW_ON_ERROR),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        DB::table('menu_items')
            ->whereIn('url', ['/contracts', '/licenses'])
            ->update(['url' => '/contracts-licenses', 'updated_at' => now()]);

        DB::table('slides')
            ->where('cta_link', '/licenses')
            ->update(['cta_link' => '/contracts-licenses', 'updated_at' => now()]);

        $contracts = DB::table('pages')->where('slug', 'contracts')->first(['id', 'metadata']);
        if ($contracts !== null && ! DB::table('pages')->where('slug', 'contracts-licenses')->exists()) {
            $metadata = json_decode((string) $contracts->metadata, true) ?: [];
            $metadata['path'] = '/contracts-licenses';
            DB::table('pages')->where('id', $contracts->id)->update([
                'slug' => 'contracts-licenses',
                'metadata' => json_encode($metadata, JSON_THROW_ON_ERROR),
                'updated_at' => now(),
            ]);
        }
    }

    private function splitPage(): void
    {
        $page = DB::table('pages')->where('slug', 'contracts-licenses')->whereNull('deleted_at')->first();
        if ($page !== null && ! DB::table('pages')->where('slug', 'contracts')->exists()) {
            $metadata = json_decode((string) $page->metadata, true) ?: [];
            $metadata['path'] = '/contracts';
            DB::table('pages')->where('id', $page->id)->update([
                'slug' => 'contracts',
                'title_fa' => 'قراردادها',
                'title_en' => 'Contracts',
                'subtitle_fa' => 'سوابق قراردادها و پروژه‌های شاخص شرکت.',
                'subtitle_en' => 'Selected contract and project history.',
                'meta_title' => 'قراردادها | پارس پولاد آقایی',
                'meta_description' => 'سوابق قراردادها و پروژه‌های شاخص شرکت.',
                'metadata' => json_encode($metadata, JSON_THROW_ON_ERROR),
                'updated_at' => now(),
            ]);
        }

        if (! DB::table('pages')->where('slug', 'licenses')->exists()) {
            DB::table('pages')->insert([
                'slug' => 'licenses',
                'title_fa' => 'گواهینامه‌ها',
                'title_en' => 'Certificates and Accreditations',
                'subtitle_fa' => 'گواهینامه‌ها، تأییدیه‌ها و استانداردهای شرکت.',
                'subtitle_en' => 'Company certifications, accreditations and standards.',
                'content_fa' => '',
                'content_en' => '',
                'meta_title' => 'گواهینامه‌ها | پارس پولاد آقایی',
                'meta_description' => 'گواهینامه‌ها، تأییدیه‌ها و استانداردهای شرکت.',
                'meta_title_en' => 'Certificates and Accreditations | Pars Poolad Aghaei',
                'meta_description_en' => 'Company certifications, accreditations and standards.',
                'metadata' => json_encode(['path' => '/licenses'], JSON_THROW_ON_ERROR),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    private function splitMenus(): void
    {
        $headerMenuId = DB::table('menus')->where('key', 'header')->value('id');
        if ($headerMenuId !== null) {
            $projectsId = DB::table('menu_items')
                ->where('menu_id', $headerMenuId)
                ->whereNull('parent_id')
                ->where('title_fa', 'پروژه‌ها')
                ->value('id');

            if ($projectsId !== null) {
                $legacyChild = DB::table('menu_items')
                    ->where('menu_id', $headerMenuId)
                    ->where('parent_id', $projectsId)
                    ->where('url', '/contracts-licenses')
                    ->first(['id']);

                if ($legacyChild !== null) {
                    DB::table('menu_items')->where('id', $legacyChild->id)->update([
                        'title_fa' => 'قراردادها',
                        'title_en' => 'Contracts',
                        'url' => '/contracts',
                        'description_fa' => 'سوابق قراردادها و پروژه‌های شاخص شرکت',
                        'description_en' => 'Selected contract and project history',
                        'updated_at' => now(),
                    ]);
                }

                $this->insertMenuItemIfMissing(
                    (int) $headerMenuId,
                    (int) $projectsId,
                    'گواهینامه‌ها',
                    'Certificates',
                    '/licenses',
                    'گواهینامه‌های API، دانش‌بنیان و ایزوهای بین‌المللی',
                    'ISO, API and Knowledge-Based Certificates',
                    4,
                    '/storage/certificates/iso-29001.jpg',
                );
            }
        }

        $footerMenuId = DB::table('menus')->where('key', 'footer')->value('id');
        if ($footerMenuId !== null) {
            DB::table('menu_items')
                ->where('menu_id', $footerMenuId)
                ->where('url', '/contracts-licenses')
                ->where('title_fa', 'like', '%گواهینامه%')
                ->update(['url' => '/licenses', 'updated_at' => now()]);

            $this->insertMenuItemIfMissing(
                (int) $footerMenuId,
                null,
                'قراردادها',
                'Contracts',
                '/contracts',
                null,
                null,
                2,
                null,
                'FileText',
            );
        }
    }

    private function insertMenuItemIfMissing(
        int $menuId,
        ?int $parentId,
        string $titleFa,
        string $titleEn,
        string $url,
        ?string $descriptionFa,
        ?string $descriptionEn,
        int $sortOrder,
        ?string $image = null,
        ?string $icon = null,
    ): void {
        if (DB::table('menu_items')->where('menu_id', $menuId)->where('parent_id', $parentId)->where('url', $url)->exists()) {
            return;
        }

        DB::table('menu_items')->insert([
            'menu_id' => $menuId,
            'parent_id' => $parentId,
            'title_fa' => $titleFa,
            'title_en' => $titleEn,
            'url' => $url,
            'description_fa' => $descriptionFa,
            'description_en' => $descriptionEn,
            'sort_order' => $sortOrder,
            'image' => $image,
            'icon' => $icon,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
};
