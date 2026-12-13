<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_categories', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('name_fa', 100)->unique(); // شرح: نام به فارسی. مقدار باید یکتا باشد.
            $table->string('name_en', 100)->nullable(); // شرح: نام به انگلیسی. مقدار NULL مجاز است.
            $table->unsignedSmallInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::table('media_files', function (Blueprint $table): void {
            $table->foreignId('category_id')
                ->nullable()
                ->after('folder')
                ->constrained('media_categories')
                ->nullOnDelete(); // شرح: شناسه دسته‌بندی مرتبط. رابطه با جدول media_categories؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
        });
    }

    public function down(): void
    {
        Schema::table('media_files', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('category_id'); // شرح: حذف ستون و قید رابطه هنگام بازگشت مایگریشن.
        });

        Schema::dropIfExists('media_categories');
    }
};
