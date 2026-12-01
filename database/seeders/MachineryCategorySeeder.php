<?php

namespace Database\Seeders;

use App\Models\MachineryAsset;
use App\Models\MachineryCategory;
use Illuminate\Database\Seeder;
use RuntimeException;

class MachineryCategorySeeder extends Seeder
{
    private const CATEGORIES = [
        'lathe-machines' => ['name_fa' => 'ماشین‌های تراش', 'name_en' => 'Lathe machines', 'sort_order' => 10],
        'cnc-machine-tools' => ['name_fa' => 'ماشین‌آلات CNC', 'name_en' => 'CNC machine tools', 'sort_order' => 20],
        'milling-boring-machines' => ['name_fa' => 'فرز و بورینگ', 'name_en' => 'Milling and boring machines', 'sort_order' => 30],
        'drilling-machines' => ['name_fa' => 'دریل و سوراخ‌کاری', 'name_en' => 'Drilling machines', 'sort_order' => 40],
        'sawing-cutting-machines' => ['name_fa' => 'اره و برش‌کاری', 'name_en' => 'Sawing and cutting machines', 'sort_order' => 50],
        'material-handling' => ['name_fa' => 'جرثقیل و جابه‌جایی مواد', 'name_en' => 'Cranes and material handling', 'sort_order' => 60],
        'grinding-planing-machines' => ['name_fa' => 'سنگ‌زنی و صفحه‌تراشی', 'name_en' => 'Grinding and planing machines', 'sort_order' => 70],
        'edm-machines' => ['name_fa' => 'اسپارک و تخلیهٔ الکتریکی', 'name_en' => 'Electrical discharge machining', 'sort_order' => 80],
        'welding-equipment' => ['name_fa' => 'تجهیزات جوشکاری', 'name_en' => 'Welding equipment', 'sort_order' => 90],
        'gas-pressure-testing' => ['name_fa' => 'تست گاز و فشار', 'name_en' => 'Gas and pressure testing', 'sort_order' => 100],
    ];

    public function run(): void
    {
        $categoryIds = [];

        foreach (self::CATEGORIES as $slug => $attributes) {
            $category = MachineryCategory::withTrashed()->firstOrCreate(
                ['slug' => $slug],
                [...$attributes, 'slug' => $slug, 'is_active' => true],
            );

            if ($category->trashed()) {
                $category->restore();
            }

            $categoryIds[$slug] = $category->id;
        }

        $path = database_path('seeders/data/source-documents.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read machinery source data at [{$path}].");
        }

        $data = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($data['machinery'] as $index => $assetData) {
            $slug = $this->categorySlugFor($assetData);
            $asset = MachineryAsset::withTrashed()
                ->where('source_key', sprintf('site-machinery-%02d', $index + 1))
                ->first();

            if ($asset !== null && $asset->category_id === null) {
                $asset->category_id = $categoryIds[$slug];
                $asset->save();
            }
        }
    }

    private function categorySlugFor(array $asset): string
    {
        $name = (string) ($asset['name_fa'] ?? '');

        return match (true) {
            str_contains($name, 'CNC') => 'cnc-machine-tools',
            str_starts_with($name, 'تراش'), str_starts_with($name, 'دستگاه تراش') => 'lathe-machines',
            in_array($name, ['فرز', 'بورینگ'], true) => 'milling-boring-machines',
            str_contains($name, 'دریل') => 'drilling-machines',
            in_array($name, ['اره نواری', 'اره لنگ'], true) => 'sawing-cutting-machines',
            $name === 'جرثقیل سقفی' => 'material-handling',
            in_array($name, ['سنگ سیلندر 1200 PM', 'صفحه‌تراش 750'], true) => 'grinding-planing-machines',
            str_starts_with($name, 'اسپارک') => 'edm-machines',
            $name === 'جوش آرگون' => 'welding-equipment',
            $name === 'تست گاز' => 'gas-pressure-testing',
            default => throw new RuntimeException("No machinery category mapping exists for source equipment [{$name}]."),
        };
    }
}
