<?php

namespace Database\Seeders;

use App\Models\Contract;
use App\Models\Product;
use App\Models\ProductCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;
use RuntimeException;

class SourceCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('seeders/data/source-catalog.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read source catalog seed data at [{$path}].");
        }

        $data = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($data['contracts'] as $contract) {
            Contract::withTrashed()->firstOrCreate(
                ['contract_number' => $contract['contract_number']],
                Arr::only($contract, (new Contract)->getFillable()),
            );
        }

        foreach ($data['products'] as $product) {
            $record = Product::withTrashed()->firstOrCreate(
                ['slug' => $product['slug']],
                Arr::only($product, (new Product)->getFillable()),
            );
            ProductMediaSeeder::sync($record, $product);
        }

        Product::query()
            ->select('category_fa', 'category_en')
            ->distinct()
            ->get()
            ->each(function (Product $product): void {
                $category = ProductCategory::query()
                    ->where('name_fa', $product->category_fa)
                    ->where('name_en', $product->category_en)
                    ->first();
                if ($category) {
                    Product::query()
                        ->where('category_fa', $product->category_fa)
                        ->where('category_en', $product->category_en)
                        ->update(['category_id' => $category->id]);
                    return;
                }

                $key = $product->category_fa.'|'.$product->category_en;
                $slug = (Str::slug($product->category_en) ?: 'category').'-'.substr(sha1($key), 0, 8);
                $category = ProductCategory::query()->create([
                    'slug' => $slug,
                    'name_fa' => $product->category_fa,
                    'name_en' => $product->category_en,
                    'is_active' => true,
                ]);
                Product::query()
                    ->where('category_fa', $product->category_fa)
                    ->where('category_en', $product->category_en)
                    ->update(['category_id' => $category->id]);
            });
    }
}
