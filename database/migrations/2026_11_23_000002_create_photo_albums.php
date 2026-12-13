<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('photo_albums', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای آلبوم تصاویر. کلید اصلی و افزایشی.
            $table->string('title_fa', 160); // شرح: عنوان به فارسی.
            $table->string('title_en', 160); // شرح: عنوان به انگلیسی.
            $table->string('slug', 100)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->text('description_fa')->nullable(); // شرح: شرح به فارسی. مقدار NULL مجاز است.
            $table->text('description_en')->nullable(); // شرح: شرح به انگلیسی. مقدار NULL مجاز است.
            $table->foreignId('cover_media_id')->nullable()->constrained('media_files')->nullOnDelete(); // شرح: شناسهٔ رسانهٔ جلد مرتبط. رابطه با جدول media_files؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('layout', 20)->default('gallery3d'); // شرح: چیدمان نمایشی محتوا.
            $table->json('gallery3d_settings')->nullable(); // شرح: تنظیمات نمایش گالری سه‌بعدی. مقدار NULL مجاز است.
            $table->unsignedTinyInteger('columns')->default(3); // شرح: فهرست ستون‌های نمایشی جدول.
            $table->unsignedTinyInteger('rows')->default(2); // شرح: تعداد ردیف‌های نمایشی جدول.
            $table->string('transition', 20)->default('fade'); // شرح: نوع گذار میان اسلایدها.
            $table->unsignedSmallInteger('interval_ms')->default(5000); // شرح: فاصله زمانی بر حسب میلی‌ثانیه.
            $table->string('image_effect', 20)->default('zoom'); // شرح: جلوهٔ نمایشی تصویر.
            $table->string('card_effect', 20)->default('lift'); // شرح: جلوهٔ نمایشی کارت.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->index(['is_active', 'sort_order']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس is_active, sort_order.
        });

        Schema::create('photo_album_media', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('album_id')->constrained('photo_albums')->cascadeOnDelete(); // شرح: شناسهٔ آلبوم. رابطه با جدول photo_albums؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->foreignId('media_id')->constrained('media_files')->cascadeOnDelete(); // شرح: شناسهٔ رسانه. رابطه با جدول media_files؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->unique(['album_id', 'media_id']); // شرح: قید یکتایی روی album_id, media_id برای جلوگیری از تکرار.
            $table->index(['album_id', 'sort_order']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس album_id, sort_order.
        });

        if (! DB::table('pages')->where('slug', 'albums')->exists()) {
            DB::table('pages')->insert([
                'slug' => 'albums',
                'title_fa' => 'آلبوم تصاویر',
                'title_en' => 'Photo Albums',
                'subtitle_fa' => 'تصاویر پروژه‌ها، تجهیزات و فعالیت‌های اجرایی را در مجموعه‌های موضوعی مشاهده کنید.',
                'subtitle_en' => 'Explore projects, equipment and field operations through curated photo collections.',
                'content_fa' => '',
                'content_en' => '',
                'meta_title' => 'آلبوم تصاویر | پارس پولاد آقایی',
                'meta_description' => 'مجموعهٔ تصاویر پروژه‌ها و فعالیت‌های پارس پولاد آقایی.',
                'metadata' => json_encode(['path' => '/albums'], JSON_THROW_ON_ERROR),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $headerMenuId = DB::table('menus')->where('key', 'header')->value('id');
        if ($headerMenuId && ! DB::table('menu_items')->where('menu_id', $headerMenuId)->where('url', '/albums')->exists()) {
            $sortOrder = (int) DB::table('menu_items')->where('menu_id', $headerMenuId)->max('sort_order') + 1;
            DB::table('menu_items')->insert([
                'menu_id' => $headerMenuId,
                'parent_id' => null,
                'title_fa' => 'آلبوم تصاویر',
                'title_en' => 'Photo Albums',
                'url' => '/albums',
                'icon' => 'Images',
                'sort_order' => $sortOrder,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        DB::table('menu_items')
            ->where('url', '/albums')
            ->where('title_fa', 'آلبوم تصاویر')
            ->where('title_en', 'Photo Albums')
            ->where('icon', 'Images')
            ->delete();

        DB::table('pages')
            ->where('slug', 'albums')
            ->where('title_fa', 'آلبوم تصاویر')
            ->where('title_en', 'Photo Albums')
            ->delete();

        Schema::dropIfExists('photo_album_media');
        Schema::dropIfExists('photo_albums');
    }
};
