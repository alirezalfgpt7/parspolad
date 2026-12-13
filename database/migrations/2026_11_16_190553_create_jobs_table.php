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
        Schema::create('jobs', function (Blueprint $table) {
            $table->bigIncrements('id'); // شرح: شناسه یکتای کار پس‌زمینه. کلید اصلی و افزایشی.
            $table->string('queue')->index(); // شرح: نام صف پردازش کار. ایندکس برای جست‌وجوی سریع.
            $table->longText('payload'); // شرح: داده‌های ذخیره‌شده برای پردازش.
            $table->unsignedSmallInteger('attempts'); // شرح: تعداد تلاش‌های انجام‌شده.
            $table->unsignedInteger('reserved_at')->nullable(); // شرح: زمان رزرو کار برای اجرا. مقدار NULL مجاز است.
            $table->unsignedInteger('available_at'); // شرح: زمان در دسترس شدن کار.
            $table->unsignedInteger('created_at'); // شرح: زمان ایجاد رکورد.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jobs');
    }
};
