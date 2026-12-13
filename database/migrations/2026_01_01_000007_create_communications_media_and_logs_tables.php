<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contact_messages', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای پیام تماس. کلید اصلی و افزایشی.
            $table->string('name'); // شرح: نام رکورد.
            $table->string('email'); // شرح: نشانی ایمیل.
            $table->string('phone', 30); // شرح: شماره تلفن.
            $table->string('company')->nullable(); // شرح: نام شرکت مرتبط. مقدار NULL مجاز است.
            $table->string('subject'); // شرح: موضوع پیام یا درخواست.
            $table->longText('message'); // شرح: متن پیام.
            $table->string('type', 20)->default('contact')->index(); // شرح: نوع رکورد. ایندکس برای جست‌وجوی سریع.
            $table->string('attachment_url')->nullable(); // شرح: نشانی پیوست. مقدار NULL مجاز است.
            $table->string('status', 20)->default('new')->index(); // شرح: وضعیت فعلی رکورد. ایندکس برای جست‌وجوی سریع.
            $table->string('tracking_number', 24)->nullable()->unique(); // شرح: شماره پیگیری یکتای درخواست. مقدار NULL مجاز است. مقدار باید یکتا باشد.
            $table->string('ticket_status', 32)->nullable()->index(); // شرح: وضعیت درخواست. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->string('priority', 16)->nullable()->index(); // شرح: اولویت رسیدگی یا نمایش. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->foreignId('assignee_id')->nullable()->constrained('users')->nullOnDelete(); // شرح: شناسه کاربر مسئول رسیدگی. رابطه با جدول users؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->text('admin_note')->nullable(); // شرح: یادداشت پنل مدیریت. مقدار NULL مجاز است.
            $table->index('created_at', 'contact_messages_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس created_at.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('notifications', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای اعلان. کلید اصلی و افزایشی.
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete(); // شرح: شناسه کاربر مرتبط. رابطه با جدول users؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. مقدار NULL مجاز است.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->text('body_fa'); // شرح: متن اصلی به فارسی.
            $table->text('body_en'); // شرح: متن اصلی به انگلیسی.
            $table->string('channel', 20)->default('in_app')->index(); // شرح: کانال ارسال یا دریافت پیام. ایندکس برای جست‌وجوی سریع.
            $table->boolean('is_read')->default(false)->index(); // شرح: وضعیت خوانده‌شدن پیام یا اعلان. ایندکس برای جست‌وجوی سریع.
            $table->index('created_at', 'notifications_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس created_at.
            $table->index(['user_id', 'created_at'], 'notifications_user_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس user_id, created_at.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('notification_templates', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('event_key', 80)->unique(); // شرح: کلید شناسایی رویداد. مقدار باید یکتا باشد.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('channel', 20)->default('email'); // شرح: کانال ارسال یا دریافت پیام.
            $table->string('subject_fa'); // شرح: موضوع پیام یا درخواست به فارسی.
            $table->longText('body_html')->nullable(); // شرح: متن اصلی با قالب HTML. مقدار NULL مجاز است.
            $table->text('sms_text')->nullable(); // شرح: متن پیامک. مقدار NULL مجاز است.
            $table->boolean('is_active')->default(true); // شرح: وضعیت فعال‌بودن رکورد.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('media_files', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('name'); // شرح: نام رکورد.
            $table->string('url'); // شرح: نشانی وب.
            $table->string('storage_path')->nullable(); // شرح: مسیر فایل در فضای ذخیره‌سازی. مقدار NULL مجاز است.
            $table->foreignId('source_media_id')->nullable()
                ->constrained('media_files')
                ->nullOnDelete(); // شرح: شناسهٔ منبع رسانه. رابطه با جدول media_files؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('variant', 32)->nullable(); // شرح: گونه یا نسخهٔ محصول. مقدار NULL مجاز است.
            $table->string('mime_type', 100); // شرح: نوع MIME فایل.
            $table->string('extension', 20)->index(); // شرح: پسوند فایل. ایندکس برای جست‌وجوی سریع.
            $table->unsignedBigInteger('size_bytes')->default(0); // شرح: اندازه فایل بر حسب بایت.
            $table->string('folder', 80)->default('uploads')->index(); // شرح: نام پوشهٔ ذخیره‌سازی. ایندکس برای جست‌وجوی سریع.
            $table->boolean('requires_auth')->default(false); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->string('alt_text', 255)->nullable(); // شرح: متن جایگزین تصویر برای دسترس‌پذیری. مقدار NULL مجاز است.
            $table->string('alt_text_en')->nullable(); // شرح: متن جایگزین تصویر به انگلیسی. مقدار NULL مجاز است.
            $table->text('description')->nullable(); // شرح: شرح رکورد. مقدار NULL مجاز است.
            $table->boolean('remove_white_background')->default(false); // شرح: وضعیت حذف پس‌زمینهٔ سفید تصویر.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->unique(['source_media_id', 'variant'], 'media_files_source_variant_unique'); // شرح: قید یکتایی روی source_media_id, variant برای جلوگیری از تکرار.
            $table->index('created_at', 'media_files_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس created_at.
        });

        Schema::create('activity_log', function (Blueprint $table): void {
            $table->bigIncrements('id'); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('log_name')->nullable()->index(); // شرح: نام گزارش. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->text('description'); // شرح: شرح رکورد.
            $table->nullableMorphs('subject', 'subject'); // شرح: subject_type نوع مدل و subject_id شناسهٔ مدل مرتبط؛ ایندکس ترکیبی برای جست‌وجو.
            $table->nullableMorphs('causer', 'causer'); // شرح: causer_type نوع مدل و causer_id شناسهٔ مدل مرتبط؛ ایندکس ترکیبی برای جست‌وجو.
            $table->json('properties')->nullable(); // شرح: ویژگی‌های تکمیلی رکورد. مقدار NULL مجاز است.
            $table->string('ip_address', 45)->nullable(); // شرح: نشانی IP درخواست‌دهنده. مقدار NULL مجاز است.
            $table->string('event')->nullable(); // شرح: نوع رویداد ثبت‌شده. مقدار NULL مجاز است.
            $table->uuid('batch_uuid')->nullable(); // شرح: شناسه یکتای گروه اجرای کار. مقدار NULL مجاز است.
            $table->index('created_at', 'activity_log_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس created_at.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_log');
        Schema::dropIfExists('media_files');
        Schema::dropIfExists('notification_templates');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('contact_messages');
    }
};
