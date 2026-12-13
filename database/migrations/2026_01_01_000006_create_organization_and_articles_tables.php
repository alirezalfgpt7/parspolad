<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای واحد سازمانی. کلید اصلی و افزایشی.
            $table->foreignId('parent_id')->nullable()->constrained('departments')->nullOnDelete(); // شرح: شناسه رکورد والد. رابطه با جدول departments؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('source_key')->nullable()->unique(); // شرح: کلید شناسایی منبع داده. مقدار NULL مجاز است. مقدار باید یکتا باشد.
            $table->string('chart_position', 32)->default('department'); // شرح: موقعیت نمایش عضو در نمودار سازمانی.
            $table->foreignId('head_member_id')->nullable(); // شرح: شناسهٔ سرپرست عضو. مقدار NULL مجاز است.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('name_en'); // شرح: نام به انگلیسی.
            $table->string('head_name_fa'); // شرح: سرپرست نام به فارسی.
            $table->string('head_name_en'); // شرح: سرپرست نام به انگلیسی.
            $table->string('head_title_fa'); // شرح: سرپرست عنوان به فارسی.
            $table->string('head_title_en'); // شرح: سرپرست عنوان به انگلیسی.
            $table->string('color', 20)->default('#B91C1C'); // شرح: رنگ نمایشی.
            $table->unsignedInteger('member_count')->default(1); // شرح: تعداد عضو.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->index(['parent_id', 'sort_order'], 'departments_parent_sort_idx'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس parent_id, sort_order.
        });

        Schema::create('team_members', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای عضو تیم. کلید اصلی و افزایشی.
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete(); // شرح: شناسه واحد سازمانی مرتبط. رابطه با جدول departments؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('source_key')->nullable()->unique(); // شرح: کلید شناسایی منبع داده. مقدار NULL مجاز است. مقدار باید یکتا باشد.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('name_en'); // شرح: نام به انگلیسی.
            $table->string('role_fa'); // شرح: نقش به فارسی.
            $table->string('role_en'); // شرح: نقش به انگلیسی.
            $table->unsignedSmallInteger('experience_years')->default(5); // شرح: سابقهٔ کاری بر حسب سال.
            $table->string('email')->nullable(); // شرح: نشانی ایمیل. مقدار NULL مجاز است.
            $table->string('phone', 30)->nullable(); // شرح: شماره تلفن. مقدار NULL مجاز است.
            $table->string('avatar_url')->nullable(); // شرح: نشانی تصویر پروفایل. مقدار NULL مجاز است.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->index(['department_id', 'sort_order'], 'team_members_dept_sort_idx'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس department_id, sort_order.
        });

        Schema::create('partners', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('name_en'); // شرح: نام به انگلیسی.
            $table->string('logo_url'); // شرح: نشانی نشان.
            $table->string('sector_fa')->nullable(); // شرح: حوزه به فارسی. مقدار NULL مجاز است.
            $table->string('sector_en')->nullable(); // شرح: حوزه به انگلیسی. مقدار NULL مجاز است.
            $table->string('website')->nullable(); // شرح: نشانی وب‌سایت. مقدار NULL مجاز است.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('articles', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای مقاله. کلید اصلی و افزایشی.
            $table->string('slug', 160)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->foreignId('article_category_id')
                ->nullable()
                ->constrained('categories')
                ->nullOnDelete(); // شرح: شناسه دسته‌بندی مقاله. رابطه با جدول categories؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->text('excerpt_fa'); // شرح: چکیده به فارسی.
            $table->text('excerpt_en')->nullable(); // شرح: خلاصهٔ محتوا به انگلیسی. مقدار NULL مجاز است.
            $table->longText('content_fa'); // شرح: محتوا به فارسی.
            $table->longText('content_en')->nullable(); // شرح: محتوا به انگلیسی. مقدار NULL مجاز است.
            $table->string('category_fa', 80)->index(); // شرح: دسته‌بندی به فارسی. ایندکس برای جست‌وجوی سریع.
            $table->string('category_en', 80); // شرح: دسته‌بندی به انگلیسی.
            $table->string('cover_image'); // شرح: نشانی تصویر جلد.
            $table->string('image_fit', 16)->default('cover'); // شرح: روش جای‌گیری تصویر در قاب.
            $table->string('author_fa', 120); // شرح: نویسنده به فارسی.
            $table->string('author_en', 120)->nullable(); // شرح: نام نویسنده به انگلیسی. مقدار NULL مجاز است.
            $table->string('published_at', 30)->nullable()->index(); // شرح: زمان انتشار محتوا. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->unsignedSmallInteger('read_minutes')->default(5); // شرح: زمان تقریبی مطالعه بر حسب دقیقه.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::table('departments', function (Blueprint $table): void {
            $table->foreign('head_member_id')->references('id')->on('team_members')->nullOnDelete(); // شرح: رابطهٔ head_member_id با جدول team_members؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
        Schema::dropIfExists('partners');
        Schema::table('departments', function (Blueprint $table): void {
            $table->dropForeign(['head_member_id']); // شرح: حذف قید رابطهٔ head_member_id هنگام بازگشت مایگریشن.
        });
        Schema::dropIfExists('team_members');
        Schema::dropIfExists('departments');
    }
};
