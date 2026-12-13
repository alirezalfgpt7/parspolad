<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductCategory;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductSourceSeeder extends SourceAssetSeeder
{
    public function run(): void
    {
        $products = SeederData::databaseJson('products.json')['products'];

        DB::transaction(function () use ($products): void {
            foreach ($products as $productData) {
                $this->seedProduct($productData);
            }
        });
    }

    private function seedProduct(array $data): void
    {
        $category = $this->productCategory($data['category_fa'], $data['category_en']);
        $product = Product::withTrashed()->where('slug', $data['slug'])->first();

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
        $category = ProductCategory::withTrashed()->where('slug', $slug)->first();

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
}
