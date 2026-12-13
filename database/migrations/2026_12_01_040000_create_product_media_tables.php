<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('product_images', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('product_id')->constrained()->cascadeOnDelete(); // شرح: شناسه محصول مرتبط. رابطهٔ ارجاعی.
            $table->string('image_url', 500); // شرح: نشانی تصویر.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('product_videos', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('product_id')->constrained()->cascadeOnDelete(); // شرح: شناسه محصول مرتبط. رابطهٔ ارجاعی.
            $table->string('video_url', 500); // شرح: نشانی ویدئو.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('product_documents', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('product_id')->constrained()->cascadeOnDelete(); // شرح: شناسه محصول مرتبط. رابطهٔ ارجاعی.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('file_url', 500); // شرح: نشانی فایل.
            $table->string('file_type', 20)->default('pdf'); // شرح: نوع فایل.
            $table->boolean('requires_auth')->default(false); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->unsignedInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_documents');
        Schema::dropIfExists('product_videos');
        Schema::dropIfExists('product_images');
    }
};
