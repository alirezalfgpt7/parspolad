<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary(); // شرح: شناسه یکتای نشست.
            $table->foreignId('user_id')->nullable()->index(); // شرح: شناسه کاربر مرتبط. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->string('ip_address', 45)->nullable(); // شرح: نشانی IP درخواست‌دهنده. مقدار NULL مجاز است.
            $table->text('user_agent')->nullable(); // شرح: مشخصات مرورگر و دستگاه درخواست‌دهنده. مقدار NULL مجاز است.
            $table->longText('payload'); // شرح: داده‌های ذخیره‌شده برای پردازش.
            $table->integer('last_activity')->index(); // شرح: زمان یا شرح آخرین فعالیت. ایندکس برای جست‌وجوی سریع.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sessions');
    }
};
