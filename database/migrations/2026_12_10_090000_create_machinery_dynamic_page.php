<?php

use App\Models\Page;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $page = Page::withTrashed()->firstOrCreate(
            ['slug' => 'machinery'],
            [
                'title_fa' => 'ماشین‌آلات و تجهیزات تولیدی',
                'title_en' => 'Manufacturing Machinery & Equipment',
                'subtitle_fa' => 'فهرست تجهیزات کارخانه بر اساس اطلاعات ثبت‌شده در سامانه؛ مشخصات ناموجود با خط تیره نمایش داده می‌شود.',
                'subtitle_en' => 'Factory equipment listed from the records maintained in this system. Unavailable details are shown as a dash.',
                'content_fa' => '',
                'content_en' => '',
                'meta_title' => 'ماشین‌آلات و تجهیزات تولیدی | پارس پولاد آقایی',
                'meta_description' => 'فهرست تجهیزات تولیدی کارخانه پارس پولاد آقایی.',
                'meta_title_en' => 'Manufacturing Machinery & Equipment | Pars Poolad Aghaee',
                'meta_description_en' => 'Machinery and equipment maintained at Pars Poolad Aghaee.',
                'metadata' => ['path' => '/machinery'],
            ],
        );

        if ($page->trashed()) {
            $page->restore();
        }
    }

    public function down(): void
    {
        // Keep this record: administrators may have edited its content after creation.
    }
};
