<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای دسته‌بندی. کلید اصلی و افزایشی.
            $table->string('category_type', 40); // شرح: نوع محتوا برای جداسازی دسته‌بندی‌ها.
            $table->string('slug', 120); // شرح: نامک کوتاه صفحه در نشانی وب.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('name_en'); // شرح: نام به انگلیسی.
            $table->string('icon', 60)->nullable(); // شرح: نام یا مسیر نماد نمایشی. مقدار NULL مجاز است.
            $table->string('color', 20)->nullable(); // شرح: رنگ نمایشی. مقدار NULL مجاز است.
            $table->text('description_fa')->nullable(); // شرح: شرح به فارسی. مقدار NULL مجاز است.
            $table->text('description_en')->nullable(); // شرح: شرح به انگلیسی. مقدار NULL مجاز است.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->boolean('is_active')->default(true); // شرح: وضعیت فعال‌بودن رکورد.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->unique(['category_type', 'slug'], 'categories_type_slug_unique'); // شرح: قید یکتایی روی category_type, slug برای جلوگیری از تکرار.
            $table->index(['category_type', 'is_active'], 'categories_type_active_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس category_type, is_active.
        });

        Schema::create('projects', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای پروژه. کلید اصلی و افزایشی.
            $table->string('slug', 160)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete(); // شرح: شناسه دسته‌بندی مرتبط. رابطه با جدول categories؛ حذف مقصد تا زمان وجود این وابستگی محدود است.
            $table->string('client_name_fa')->index(); // شرح: نام کارفرما به فارسی. ایندکس برای جست‌وجوی سریع.
            $table->string('client_name_en'); // شرح: نام کارفرما به انگلیسی.
            $table->string('contract_number', 120)->index(); // شرح: شماره قرارداد. ایندکس برای جست‌وجوی سریع.
            $table->string('contract_type_fa')->nullable(); // شرح: نوع قرارداد به فارسی. مقدار NULL مجاز است.
            $table->string('contract_type_en')->nullable(); // شرح: نوع قرارداد به انگلیسی. مقدار NULL مجاز است.
            $table->string('location_fa')->nullable(); // شرح: موقعیت مکانی به فارسی. مقدار NULL مجاز است.
            $table->string('location_en')->nullable(); // شرح: موقعیت مکانی به انگلیسی. مقدار NULL مجاز است.
            $table->unsignedSmallInteger('year')->index(); // شرح: سال مرتبط با رکورد. ایندکس برای جست‌وجوی سریع.
            $table->string('status', 32)->default('completed')->index(); // شرح: وضعیت فعلی رکورد. ایندکس برای جست‌وجوی سریع.
            $table->text('summary_fa'); // شرح: خلاصه به فارسی.
            $table->text('summary_en')->nullable(); // شرح: خلاصه به انگلیسی. مقدار NULL مجاز است.
            $table->longText('description_fa')->nullable(); // شرح: شرح به فارسی. مقدار NULL مجاز است.
            $table->longText('description_en')->nullable(); // شرح: شرح به انگلیسی. مقدار NULL مجاز است.
            $table->json('standards')->nullable(); // شرح: فهرست استانداردهای مرتبط با محصول یا تجهیز. مقدار NULL مجاز است.
            $table->string('cover_image'); // شرح: نشانی تصویر جلد.
            $table->boolean('is_featured')->default(false)->index(); // شرح: وضعیت ویژه‌بودن محتوا. ایندکس برای جست‌وجوی سریع.
            $table->index(['category_id', 'year'], 'projects_category_year_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس category_id, year.
            $table->index(['status', 'year'], 'projects_status_year_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس status, year.
            $table->index('location_fa', 'projects_location_fa_index'); // شرح: موقعیت مکانی به فارسی. ایندکس برای جست‌وجوی سریع.
            $table->index('location_en', 'projects_location_en_index'); // شرح: موقعیت مکانی به انگلیسی. ایندکس برای جست‌وجوی سریع.
            $table->index('contract_type_fa', 'projects_contract_type_fa_index'); // شرح: نوع قرارداد به فارسی. ایندکس برای جست‌وجوی سریع.
            $table->index('contract_type_en', 'projects_contract_type_en_index'); // شرح: نوع قرارداد به انگلیسی. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('project_images', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete(); // شرح: شناسه پروژه مرتبط. رابطه با جدول projects؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->string('image_url', 500); // شرح: نشانی تصویر.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('project_videos', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete(); // شرح: شناسه پروژه مرتبط. رابطه با جدول projects؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->string('video_url', 500); // شرح: نشانی ویدئو.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('project_documents', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete(); // شرح: شناسه پروژه مرتبط. رابطه با جدول projects؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('file_url', 500); // شرح: نشانی فایل.
            $table->string('file_type', 20)->default('pdf'); // شرح: نوع فایل.
            $table->boolean('requires_auth')->default(false); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('services', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('slug', 120)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->text('summary_fa'); // شرح: خلاصه به فارسی.
            $table->text('summary_en')->nullable(); // شرح: خلاصه به انگلیسی. مقدار NULL مجاز است.
            $table->longText('description_fa')->nullable(); // شرح: شرح به فارسی. مقدار NULL مجاز است.
            $table->longText('description_en')->nullable(); // شرح: شرح به انگلیسی. مقدار NULL مجاز است.
            $table->string('icon', 60)->default('Settings'); // شرح: نام یا مسیر نماد نمایشی.
            $table->string('image_url'); // شرح: نشانی تصویر.
            $table->unsignedInteger('sort_order')->default(0)->index(); // شرح: ترتیب نمایش. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('products', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای محصول. کلید اصلی و افزایشی.
            $table->string('slug', 120)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('name_en'); // شرح: نام به انگلیسی.
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete(); // شرح: شناسه دسته‌بندی مرتبط. رابطه با جدول categories؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('category_fa')->index(); // شرح: دسته‌بندی به فارسی. ایندکس برای جست‌وجوی سریع.
            $table->string('category_en'); // شرح: دسته‌بندی به انگلیسی.
            $table->string('model_code', 80)->index(); // شرح: کد مدل محصول یا دستگاه. ایندکس برای جست‌وجوی سریع.
            $table->string('pressure_rating', 60)->nullable(); // شرح: رده فشار قابل‌تحمل. مقدار NULL مجاز است.
            $table->string('standard', 120); // شرح: استاندارد مرتبط با محصول یا تجهیز.
            $table->text('summary_fa'); // شرح: خلاصه به فارسی.
            $table->text('summary_en')->nullable(); // شرح: خلاصه به انگلیسی. مقدار NULL مجاز است.
            $table->json('specs')->nullable(); // شرح: مشخصات فنی محصول یا تجهیز. مقدار NULL مجاز است.
            $table->json('specs_en')->nullable(); // شرح: مشخصات فنی به انگلیسی. مقدار NULL مجاز است.
            $table->string('image_url'); // شرح: نشانی تصویر.
            $table->string('catalog_url')->nullable(); // شرح: نشانی فهرست محصولات. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('machinery_assets', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای ماشین‌آلات. کلید اصلی و افزایشی.
            $table->string('source_key')->nullable()->unique(); // شرح: کلید شناسایی منبع داده. مقدار NULL مجاز است. مقدار باید یکتا باشد.
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete(); // شرح: شناسه دسته‌بندی مرتبط. رابطه با جدول categories؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('name_fa')->nullable(); // شرح: نام به فارسی. مقدار NULL مجاز است.
            $table->string('name_en')->nullable(); // شرح: نام به انگلیسی. مقدار NULL مجاز است.
            $table->string('image_url')->nullable(); // شرح: نشانی تصویر. مقدار NULL مجاز است.
            $table->string('asset_code')->nullable(); // شرح: کد شناسایی یکتای دارایی. مقدار NULL مجاز است.
            $table->string('model')->nullable(); // شرح: مدل محصول یا تجهیز. مقدار NULL مجاز است.
            $table->string('year')->nullable(); // شرح: سال مرتبط با رکورد. مقدار NULL مجاز است.
            $table->string('location_fa')->nullable(); // شرح: موقعیت مکانی به فارسی. مقدار NULL مجاز است.
            $table->string('location_en')->nullable(); // شرح: موقعیت مکانی به انگلیسی. مقدار NULL مجاز است.
            $table->string('manufacturer_fa')->nullable(); // شرح: سازنده به فارسی. مقدار NULL مجاز است.
            $table->string('manufacturer_en')->nullable(); // شرح: سازنده به انگلیسی. مقدار NULL مجاز است.
            $table->string('serial_number')->nullable(); // شرح: شماره سریال دستگاه یا مدرک. مقدار NULL مجاز است.
            $table->text('notes_fa')->nullable(); // شرح: یادداشت‌ها به فارسی. مقدار NULL مجاز است.
            $table->text('notes_en')->nullable(); // شرح: یادداشت‌ها به انگلیسی. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('machinery_assets');
        Schema::dropIfExists('products');
        Schema::dropIfExists('services');
        Schema::dropIfExists('project_documents');
        Schema::dropIfExists('project_videos');
        Schema::dropIfExists('project_images');
        Schema::dropIfExists('projects');
        Schema::dropIfExists('categories');
    }
};
