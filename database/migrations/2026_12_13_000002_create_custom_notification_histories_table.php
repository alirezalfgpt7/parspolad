<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('custom_notification_histories', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete(); // شرح: شناسهٔ کاربری که رکورد را ایجاد کرده است. رابطه با جدول users؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('channel', 20)->index(); // شرح: کانال ارسال یا دریافت پیام. ایندکس برای جست‌وجوی سریع.
            $table->string('subject')->nullable(); // شرح: موضوع پیام یا درخواست. مقدار NULL مجاز است.
            $table->text('body'); // شرح: متن اصلی محتوا.
            $table->json('recipient_names'); // شرح: نام گیرندگان پیام.
            $table->json('recipient_ids')->nullable(); // شرح: شناسه گیرندگان پیام. مقدار NULL مجاز است.
            $table->unsignedSmallInteger('recipient_count'); // شرح: تعداد گیرنده.
            $table->string('status', 30)->default('queued')->index(); // شرح: وضعیت فعلی رکورد. ایندکس برای جست‌وجوی سریع.
            $table->boolean('is_sample')->default(false)->index(); // شرح: وضعیت نمونه. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->index('created_at', 'custom_notification_histories_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس created_at.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_notification_histories');
    }
};
