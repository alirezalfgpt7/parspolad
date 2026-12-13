<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('live_chat_conversations', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('visitor_token_hash', 64)->unique(); // شرح: هش توکن شناسایی بازدیدکننده. مقدار باید یکتا باشد.
            $table->string('customer_name', 120)->default('مهمان'); // شرح: نام مشتری.
            $table->string('customer_email', 254)->nullable(); // شرح: نشانی ایمیل مشتری. مقدار NULL مجاز است.
            $table->string('customer_phone', 32)->nullable(); // شرح: شماره تلفن مشتری. مقدار NULL مجاز است.
            $table->string('status', 20)->default('open'); // شرح: وضعیت فعلی رکورد.
            $table->unsignedInteger('unread_by_admin')->default(0); // شرح: تعداد پیام‌های خوانده‌نشده برای مدیر.
            $table->unsignedInteger('unread_by_customer')->default(0); // شرح: تعداد پیام‌های خوانده‌نشده برای مشتری.
            $table->timestamp('last_message_at')->nullable(); // شرح: زمان آخرین پیام گفتگو. مقدار NULL مجاز است.
            $table->timestamp('closed_at')->nullable(); // شرح: زمان بسته‌شدن گفتگو یا درخواست. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.

            $table->index(['status', 'last_message_at']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس status, last_message_at.
        });

        Schema::create('live_chat_messages', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('conversation_id')
                ->constrained('live_chat_conversations')
                ->cascadeOnDelete(); // شرح: شناسهٔ گفتگوی مرتبط. رابطه با جدول live_chat_conversations؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود.
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete(); // شرح: شناسهٔ فرستنده. رابطه با جدول users؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('sender_type', 20); // شرح: نوع فرستنده.
            $table->text('body'); // شرح: متن اصلی محتوا.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.

            $table->index(['conversation_id', 'created_at']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس conversation_id, created_at.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('live_chat_messages');
        Schema::dropIfExists('live_chat_conversations');
    }
};
