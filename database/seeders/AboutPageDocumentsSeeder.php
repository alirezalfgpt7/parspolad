<?php

namespace Database\Seeders;

use App\Models\Page;
use Illuminate\Database\Seeder;
use RuntimeException;

class AboutPageDocumentsSeeder extends Seeder
{
    public function run(): void
    {
        $sourcePages = SeederData::databaseJson('about-page-source.json');
        $page = Page::query()->where('slug', 'about')->first();
        if ($page === null) {
            throw new RuntimeException('The source document appendix requires the seeded [about] page.');
        }

        $changed = false;
        foreach (['fa', 'en'] as $language) {
            $field = "content_{$language}";
            $content = (string) $page->{$field};
            $legacyStart = $sourcePages["about_legacy_start_{$language}"];
            $legacyEnd = $sourcePages["about_legacy_end_{$language}"];
            $startPosition = strpos($content, $legacyStart);
            $endPosition = $startPosition === false
                ? false
                : strpos($content, $legacyEnd, $startPosition);

            if ($startPosition !== false && $endPosition !== false) {
                $content = substr($content, 0, $startPosition)
                    .substr($content, $endPosition + strlen($legacyEnd));
            }

            $marker = $sourcePages["about_appendix_marker_{$language}"];
            if (! str_contains($content, $marker)) {
                $content = rtrim($content).implode('', $sourcePages["about_appendix_{$language}"]);
            }

            if ($content !== (string) $page->{$field}) {
                $page->{$field} = $content;
                $changed = true;
            }
        }

        if ($changed) {
            $page->save();
        }
    }
}
