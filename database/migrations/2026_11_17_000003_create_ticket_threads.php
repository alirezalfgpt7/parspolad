<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ticket_messages', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('contact_message_id')->constrained('contact_messages')->cascadeOnDelete(); // شرح: شناسه پیام تماس مرتبط. رابطه با جدول contact_messages؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete(); // شرح: شناسه کاربر مرتبط. رابطه با جدول users؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('author_name', 120); // شرح: نام نویسنده.
            $table->string('author_type', 16)->default('customer'); // شرح: نوع نویسنده.
            $table->longText('body'); // شرح: متن اصلی محتوا.
            $table->boolean('is_internal')->default(false); // شرح: نشان می‌دهد رکورد داخلی است یا عمومی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->index(['contact_message_id', 'created_at']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس contact_message_id, created_at.
        });

        Schema::create('ticket_histories', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('contact_message_id')->constrained('contact_messages')->cascadeOnDelete(); // شرح: شناسه پیام تماس مرتبط. رابطه با جدول contact_messages؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete(); // شرح: شناسه کاربر مرتبط. رابطه با جدول users؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('action', 40); // شرح: نوع عملیات ثبت‌شده.
            $table->json('old_value')->nullable(); // شرح: مقدار پیشین پیش از تغییر. مقدار NULL مجاز است.
            $table->json('new_value')->nullable(); // شرح: مقدار جدید پس از تغییر. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_histories');
        Schema::dropIfExists('ticket_messages');
    }
};
