<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use RuntimeException;
use ZipArchive;

abstract class SourceAssetSeeder extends Seeder
{
    private const SOURCE_ROOT = 'منابع سایت/my-header-kit/product';

    protected function copySource(string $relativeSource, string $url): void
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

    protected function extractDocxMedia(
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
