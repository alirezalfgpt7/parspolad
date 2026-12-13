<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_event_rules', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('event_key', 80)->unique(); // شرح: کلید شناسایی رویداد. مقدار باید یکتا باشد.
            $table->boolean('email_enabled')->default(false); // شرح: وضعیت فعال‌بودن ارسال ایمیل.
            $table->boolean('sms_enabled')->default(false); // شرح: وضعیت فعال‌بودن ارسال پیامک.
            $table->string('email_subject')->nullable(); // شرح: موضوع ایمیل. مقدار NULL مجاز است.
            $table->longText('email_body')->nullable(); // شرح: متن پیام ایمیل. مقدار NULL مجاز است.
            $table->text('sms_body')->nullable(); // شرح: متن پیامک. مقدار NULL مجاز است.
            $table->json('recipient_ids')->nullable(); // شرح: شناسه گیرندگان پیام. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('notification_recipients', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('name', 120); // شرح: نام رکورد.
            $table->string('email')->nullable()->index(); // شرح: نشانی ایمیل. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->string('phone', 30)->nullable()->index(); // شرح: شماره تلفن. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->string('group_name', 120)->nullable()->index(); // شرح: نام گروه تنظیم یا مجوز. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_recipients');
        Schema::dropIfExists('notification_event_rules');
    }
};
