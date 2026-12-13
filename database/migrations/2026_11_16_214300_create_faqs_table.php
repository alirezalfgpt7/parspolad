<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('faqs', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('question_fa', 500); // شرح: متن پرسش به فارسی.
            $table->string('question_en', 500)->nullable(); // شرح: متن پرسش به انگلیسی. مقدار NULL مجاز است.
            $table->text('answer_fa'); // شرح: متن پاسخ به فارسی.
            $table->text('answer_en')->nullable(); // شرح: متن پاسخ به انگلیسی. مقدار NULL مجاز است.
            $table->string('color', 20)->default('#B91C1C'); // شرح: رنگ نمایشی.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->boolean('is_active')->default(true); // شرح: وضعیت فعال‌بودن رکورد.
            $table->boolean('show_in_live_chat')->default(false); // شرح: نمایش در گفتگوی زنده.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->index(['is_active', 'sort_order']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس is_active, sort_order.
            $table->index(['show_in_live_chat', 'is_active', 'sort_order'], 'faqs_live_chat_active_sort_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس show_in_live_chat, is_active, sort_order.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('faqs');
    }
};
