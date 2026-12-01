<?php

namespace Database\Seeders;

use App\Models\License;
use App\Models\MediaFile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class CertificatesSeeder extends Seeder
{
    private const SOURCE_DIRECTORY = 'منابع سایت/my-header-kit/iso-loh-gavahi';
    private const STORAGE_DIRECTORY = 'certificates';

    public function run(): void
    {
        $manifestPath = database_path('seeders/data/certificates.json');
        $manifestContents = file_get_contents($manifestPath);

        if ($manifestContents === false) {
            throw new RuntimeException("Unable to read certificate seed data at [{$manifestPath}].");
        }

        $manifest = json_decode($manifestContents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($manifest['licenses'] as $certificate) {
            $image = $this->importMediaFile(
                $certificate,
                $certificate['image'],
                'image',
                $certificate['title_fa'],
            );
            $document = isset($certificate['document'])
                ? $this->importMediaFile(
                    $certificate,
                    $certificate['document'],
                    'document',
                    $certificate['title_fa'].' (PDF)',
                )
                : null;

            $license = License::withTrashed()->where('code', $certificate['code'])->first();
            if ($license === null) {
                $license = new License;
            } elseif ($license->trashed()) {
                $license->restore();
            }

            $license->fill([
                'code' => $certificate['code'],
                'title_fa' => $certificate['title_fa'],
                'title_en' => $certificate['title_en'],
                'issuer_fa' => $certificate['issuer_fa'],
                'issuer_en' => $certificate['issuer_en'],
                'issue_date' => $certificate['issue_date'] ?? null,
                'expiry_date' => $certificate['expiry_date'] ?? null,
                'category' => $certificate['category'],
                'image_url' => $image->url,
                'document_url' => $document?->url,
                'requires_auth' => false,
            ]);
            $license->save();
        }
    }

    private function importMediaFile(array $certificate, string $source, string $kind, string $name): MediaFile
    {
        $sourcePath = $this->resolveSourcePath($source);
        $contents = file_get_contents($sourcePath);
        if ($contents === false) {
            throw new RuntimeException("Unable to read certificate asset at [{$sourcePath}].");
        }

        $extension = strtolower(pathinfo($sourcePath, PATHINFO_EXTENSION));
        $filename = Str::slug($certificate['code']).'-'.$kind.'.'.$extension;
        $storagePath = self::STORAGE_DIRECTORY.'/'.$filename;
        $url = '/storage/'.$storagePath;
        $disk = Storage::disk('public');

        $diskContents = $disk->exists($storagePath) ? $disk->get($storagePath) : null;
        if ($diskContents !== $contents && ! $disk->put($storagePath, $contents)) {
            throw new RuntimeException("Unable to publish certificate asset at [{$storagePath}].");
        }

        $publicPath = public_path('storage'.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $storagePath));
        $publicDirectory = dirname($publicPath);
        if (! File::isDirectory($publicDirectory) && ! File::makeDirectory($publicDirectory, 0755, true)) {
            throw new RuntimeException("Unable to create public certificate directory at [{$publicDirectory}].");
        }

        $publicContents = is_file($publicPath) ? file_get_contents($publicPath) : null;
        if ($publicContents !== $contents && file_put_contents($publicPath, $contents) === false) {
            throw new RuntimeException("Unable to publish certificate asset at [{$publicPath}].");
        }

        $media = MediaFile::withTrashed()->where('url', $url)->first();
        if ($media === null) {
            $media = new MediaFile;
        } elseif ($media->trashed()) {
            $media->restore();
        }

        $media->fill([
            'name' => $name.'.'.$extension,
            'url' => $url,
            'storage_path' => $storagePath,
            'mime_type' => $this->mimeType($extension),
            'extension' => $extension,
            'size_bytes' => strlen($contents),
            'folder' => self::STORAGE_DIRECTORY,
            'requires_auth' => false,
            'alt_text' => $certificate['title_fa'],
            'description' => $certificate['title_fa'],
        ]);
        $media->save();

        return $media;
    }

    private function resolveSourcePath(string $source): string
    {
        $isPreview = str_starts_with($source, '@preview/');
        $basePath = $isPreview
            ? database_path('seeders/data/certificate-previews')
            : base_path(self::SOURCE_DIRECTORY);
        $relativePath = $isPreview ? substr($source, strlen('@preview/')) : $source;
        $baseDirectory = realpath($basePath);
        $sourcePath = realpath($basePath.DIRECTORY_SEPARATOR.str_replace(
            ['/', '\\'],
            DIRECTORY_SEPARATOR,
            $relativePath,
        ));

        if (
            $baseDirectory === false
            || $sourcePath === false
            || ! is_file($sourcePath)
            || ! str_starts_with($sourcePath, $baseDirectory.DIRECTORY_SEPARATOR)
        ) {
            throw new RuntimeException("Certificate seed asset was not found inside its source directory: [{$source}].");
        }

        return $sourcePath;
    }

    private function mimeType(string $extension): string
    {
        return match ($extension) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'pdf' => 'application/pdf',
            default => throw new RuntimeException("Unsupported certificate asset format [{$extension}]."),
        };
    }
}
