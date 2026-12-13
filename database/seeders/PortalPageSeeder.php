<?php

namespace Database\Seeders;

use App\Models\Page;
use Illuminate\Database\Seeder;

class PortalPageSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-pages.json')['pages'] as $page) {
            if (empty($page['title_en'])) {
                $page['title_en'] = $page['title_fa'] ?? '';
            }
            if (empty($page['subtitle_en'])) {
                $page['subtitle_en'] = $page['subtitle_fa'] ?? '';
            }
            if (empty($page['content_en'])) {
                $page['content_en'] = ! empty($page['content_fa'])
                    ? $page['content_fa']
                    : (! empty($page['subtitle_en'])
                        ? $page['subtitle_en']
                        : ($page['title_en'] ?? ''));
            }
            if (empty($page['meta_title_en'])) {
                $page['meta_title_en'] = $page['meta_title'] ?? '';
            }
            if (empty($page['meta_description_en'])) {
                $page['meta_description_en'] = $page['meta_description'] ?? '';
            }

            SeederData::upsert(Page::class, 'slug', $page);
        }
    }
}
