<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductDocument;
use Illuminate\Support\Arr;

class ProductMediaSeeder
{
    public static function sync(Product $product, array $attributes): void
    {
        if (array_key_exists('images', $attributes)) {
            $product->images()->delete();
            $product->images()->createMany(array_map(
                fn (string $image, int $index): array => ['image_url' => $image, 'sort_order' => $index],
                array_values($attributes['images'] ?? []),
                array_keys(array_values($attributes['images'] ?? [])),
            ));
        }

        if (array_key_exists('videos', $attributes)) {
            $product->videos()->delete();
            $product->videos()->createMany(array_map(
                fn (string $video, int $index): array => ['video_url' => $video, 'sort_order' => $index],
                array_values($attributes['videos'] ?? []),
                array_keys(array_values($attributes['videos'] ?? [])),
            ));
        }

        if (array_key_exists('documents', $attributes)) {
            $product->documents()->delete();
            $product->documents()->createMany(array_map(
                fn (array $document, int $index): array => [
                    ...Arr::only($document, (new ProductDocument)->getFillable()),
                    'file_type' => $document['file_type'] ?? 'pdf',
                    'requires_auth' => $document['requires_auth'] ?? false,
                    'sort_order' => $index,
                ],
                array_values($attributes['documents'] ?? []),
                array_keys(array_values($attributes['documents'] ?? [])),
            ));
        }
    }
}
