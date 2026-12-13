<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pages', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای صفحه. کلید اصلی و افزایشی.
            $table->string('slug', 100)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('subtitle_fa')->nullable(); // شرح: زیرعنوان به فارسی. مقدار NULL مجاز است.
            $table->string('subtitle_en')->nullable(); // شرح: زیرعنوان به انگلیسی. مقدار NULL مجاز است.
            $table->longText('content_fa'); // شرح: محتوا به فارسی.
            $table->longText('content_en')->nullable(); // شرح: محتوا به انگلیسی. مقدار NULL مجاز است.
            $table->string('meta_title')->nullable(); // شرح: عنوان متا برای موتورهای جست‌وجو. مقدار NULL مجاز است.
            $table->text('meta_description')->nullable(); // شرح: توضیحات متا برای موتورهای جست‌وجو. مقدار NULL مجاز است.
            $table->json('metadata')->nullable(); // شرح: فرادادهٔ تکمیلی رکورد. مقدار NULL مجاز است.
            $table->string('meta_title_en')->nullable(); // شرح: عنوان متای انگلیسی برای موتورهای جست‌وجو. مقدار NULL مجاز است.
            $table->text('meta_description_en')->nullable(); // شرح: توضیحات متای انگلیسی برای موتورهای جست‌وجو. مقدار NULL مجاز است.
            $table->string('meta_image')->nullable(); // شرح: تصویر شاخص برای اشتراک‌گذاری و نتایج جست‌وجو. مقدار NULL مجاز است.
            $table->string('canonical_url')->nullable(); // شرح: نشانی اصلی و مرجع صفحه. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('menus', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای منو. کلید اصلی و افزایشی.
            $table->string('key', 40)->unique(); // شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. مقدار باید یکتا باشد.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('menu_items', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('menu_id')->constrained('menus')->cascadeOnDelete(); // شرح: شناسهٔ منو. رابطه با جدول menus؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->foreignId('parent_id')->nullable()->constrained('menu_items')->cascadeOnDelete(); // شرح: شناسه رکورد والد. رابطه با جدول menu_items؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. مقدار NULL مجاز است.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('url'); // شرح: نشانی وب.
            $table->string('icon', 60)->nullable(); // شرح: نام یا مسیر نماد نمایشی. مقدار NULL مجاز است.
            $table->string('image')->nullable(); // شرح: مسیر یا نام فایل تصویر. مقدار NULL مجاز است.
            $table->string('description_fa')->nullable(); // شرح: شرح به فارسی. مقدار NULL مجاز است.
            $table->string('description_en')->nullable(); // شرح: شرح به انگلیسی. مقدار NULL مجاز است.
            $table->unsignedInteger('sort_order')->default(0)->index(); // شرح: ترتیب نمایش. ایندکس برای جست‌وجوی سریع.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('sliders', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('key', 60)->unique(); // شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. مقدار باید یکتا باشد.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('page_slug', 80)->default('home'); // شرح: نامک صفحه در نشانی وب.
            $table->boolean('is_active')->default(true); // شرح: وضعیت فعال‌بودن رکورد.
            $table->boolean('pause_on_hover')->default(true); // شرح: توقف پخش هنگام اشاره روی اسلایدر.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('slides', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای اسلاید. کلید اصلی و افزایشی.
            $table->foreignId('slider_id')->constrained('sliders')->cascadeOnDelete(); // شرح: شناسهٔ اسلایدر. رابطه با جدول sliders؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('subtitle_fa')->nullable(); // شرح: زیرعنوان به فارسی. مقدار NULL مجاز است.
            $table->string('subtitle_en')->nullable(); // شرح: زیرعنوان به انگلیسی. مقدار NULL مجاز است.
            $table->string('cta_text_fa', 120)->nullable(); // شرح: متن دکمهٔ فراخوان به فارسی. مقدار NULL مجاز است.
            $table->string('cta_text_en', 120)->nullable(); // شرح: متن دکمهٔ فراخوان به انگلیسی. مقدار NULL مجاز است.
            $table->string('cta_link')->default('/projects'); // شرح: نشانی مقصد دکمهٔ فراخوان.
            $table->string('media_type', 16)->default('image'); // شرح: نوع رسانه.
            $table->string('desktop_media'); // شرح: رسانهٔ مورد استفاده در نمایشگر دسکتاپ.
            $table->string('mobile_media')->nullable(); // شرح: رسانهٔ مورد استفاده در نمایشگر موبایل. مقدار NULL مجاز است.
            $table->string('media_fit', 16)->default('cover'); // شرح: روش جای‌گیری رسانه در قاب.
            $table->string('media_position', 16)->default('center'); // شرح: موقعیت رسانه.
            $table->string('mobile_media_type', 16)->default('image'); // شرح: نوع موبایل رسانه.
            $table->string('mobile_media_fit', 16)->default('cover'); // شرح: روش جای‌گیری رسانه در نمایشگر موبایل.
            $table->string('mobile_media_position', 16)->default('center'); // شرح: موقعیت موبایل رسانه.
            $table->string('text_position', 16)->default('right'); // شرح: موقعیت متن.
            $table->string('text_color', 20)->default('#FFFFFF'); // شرح: رنگ متن.
            $table->string('subtitle_color', 20)->nullable(); // شرح: رنگ زیرعنوان. مقدار NULL مجاز است.
            $table->string('button_color', 20)->default('#B91C1C'); // شرح: رنگ دکمه.
            $table->string('button_text_color', 20)->nullable(); // شرح: رنگ متن دکمه. مقدار NULL مجاز است.
            $table->string('overlay_gradient')->nullable(); // شرح: گرادیان لایهٔ پوشاننده تصویر. مقدار NULL مجاز است.
            $table->boolean('text_border_enabled')->default(false); // شرح: وضعیت نمایش حاشیه دور متن.
            $table->string('text_border_color', 20)->default('#FFFFFF'); // شرح: رنگ حاشیهٔ متن.
            $table->unsignedTinyInteger('text_border_width')->default(1); // شرح: ضخامت حاشیهٔ متن بر حسب پیکسل.
            $table->unsignedInteger('duration_ms')->default(6000); // شرح: مدت زمان بر حسب میلی‌ثانیه.
            $table->unsignedInteger('transition_duration_ms')->default(1800); // شرح: مدت گذار میان اسلایدها بر حسب میلی‌ثانیه.
            $table->string('effect', 32)->default('ken-burns'); // شرح: جلوهٔ نمایشی مورد استفاده.
            $table->string('text_animation', 32)->default('fade-up'); // شرح: نوع انیمیشن متن.
            $table->boolean('particles_enabled')->default(true); // شرح: وضعیت فعال‌بودن ذرات.
            $table->string('particles_position', 8)->default('over'); // شرح: موقعیت ذرات.
            $table->boolean('media_loop')->default(true); // شرح: تکرار خودکار پخش رسانه.
            $table->unsignedInteger('sort_order')->default(0)->index(); // شرح: ترتیب نمایش. ایندکس برای جست‌وجوی سریع.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('banners', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('subtitle_fa')->nullable(); // شرح: زیرعنوان به فارسی. مقدار NULL مجاز است.
            $table->string('subtitle_en')->nullable(); // شرح: زیرعنوان به انگلیسی. مقدار NULL مجاز است.
            $table->string('cta_text_fa', 120)->nullable(); // شرح: متن دکمهٔ فراخوان به فارسی. مقدار NULL مجاز است.
            $table->string('cta_text_en', 120)->nullable(); // شرح: متن دکمهٔ فراخوان به انگلیسی. مقدار NULL مجاز است.
            $table->string('cta_link')->default('/rfq'); // شرح: نشانی مقصد دکمهٔ فراخوان.
            $table->string('image_url'); // شرح: نشانی تصویر.
            $table->string('placement', 40)->default('landing_mid')->index(); // شرح: جایگاه نمایش محتوا در صفحه. ایندکس برای جست‌وجوی سریع.
            $table->string('height_preset', 20)->default('standard'); // شرح: قالب ازپیش‌تنظیم‌شدهٔ ارتفاع.
            $table->string('margin_top_preset', 20)->default('standard'); // شرح: قالب حاشیهٔ بالای محتوا.
            $table->string('margin_bottom_preset', 20)->default('standard'); // شرح: قالب حاشیهٔ پایین محتوا.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('kpis', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('key', 60)->unique(); // شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. مقدار باید یکتا باشد.
            $table->string('label_fa'); // شرح: برچسب به فارسی.
            $table->string('label_en'); // شرح: برچسب به انگلیسی.
            $table->unsignedInteger('value')->default(0); // شرح: مقدار ذخیره‌شده.
            $table->string('suffix_fa', 30)->default('+'); // شرح: پسوند به فارسی.
            $table->string('suffix_en', 30)->default('+'); // شرح: پسوند به انگلیسی.
            $table->string('icon', 60)->nullable(); // شرح: نام یا مسیر نماد نمایشی. مقدار NULL مجاز است.
            $table->string('background_color', 20)->nullable(); // شرح: رنگ پس‌زمینه. مقدار NULL مجاز است.
            $table->unsignedInteger('sort_order')->default(0)->index(); // شرح: ترتیب نمایش. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

    }

    public function down(): void
    {
        Schema::dropIfExists('kpis');
        Schema::dropIfExists('banners');
        Schema::dropIfExists('slides');
        Schema::dropIfExists('sliders');
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('menus');
        Schema::dropIfExists('pages');
    }
};
