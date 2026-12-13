<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('site_daily_page_views', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->date('view_date'); // شرح: تاریخ بازدید.
            $table->string('path', 255); // شرح: مسیر URL صفحهٔ بازدیدشده.
            $table->unsignedBigInteger('views')->default(0); // شرح: تعداد بازدیدهای محتوا.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->unique(['view_date', 'path']); // شرح: قید یکتایی روی view_date, path برای جلوگیری از تکرار.
            $table->index('view_date'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس view_date.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_daily_page_views');
    }
};
