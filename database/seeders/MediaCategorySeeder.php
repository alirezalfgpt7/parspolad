<?php

namespace Database\Seeders;

use App\Models\MediaCategory;
use Illuminate\Database\Seeder;

class MediaCategorySeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            'گواهی‌نامه‌ها',
            'پروژه‌ها',
            'تجهیزات',
            'اخبار و مقالات',
            'قراردادها',
            'محصولات',
        ] as $index => $name) {
            MediaCategory::query()->firstOrCreate(
                ['name_fa' => $name],
                ['sort_order' => $index + 1],
            );
        }
    }
}
