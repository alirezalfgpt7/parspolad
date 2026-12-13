<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contracts', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای قرارداد. کلید اصلی و افزایشی.
            $table->string('contract_number', 120)->index(); // شرح: شماره قرارداد. ایندکس برای جست‌وجوی سریع.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('client_fa')->index(); // شرح: نام کارفرما به فارسی. ایندکس برای جست‌وجوی سریع.
            $table->string('client_en'); // شرح: نام کارفرما به انگلیسی.
            $table->decimal('amount_billion_irr', 12, 2)->default(0); // شرح: مبلغ قرارداد به میلیارد ریال.
            $table->unsignedSmallInteger('start_year')->nullable()->index(); // شرح: سال آغاز پروژه یا همکاری. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->unsignedSmallInteger('end_year')->nullable(); // شرح: سال پایان. مقدار NULL مجاز است.
            $table->string('status', 32)->default('active')->index(); // شرح: وضعیت فعلی رکورد. ایندکس برای جست‌وجوی سریع.
            $table->text('scope_fa')->nullable(); // شرح: دامنه به فارسی. مقدار NULL مجاز است.
            $table->text('scope_en')->nullable(); // شرح: دامنه به انگلیسی. مقدار NULL مجاز است.
            $table->string('document_url')->nullable(); // شرح: نشانی سند. مقدار NULL مجاز است.
            $table->boolean('requires_auth')->default(false); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('contract_documents', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('contract_id')->constrained('contracts')->cascadeOnDelete(); // شرح: شناسهٔ قرارداد. رابطه با جدول contracts؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('file_url'); // شرح: نشانی فایل.
            $table->string('document_type', 40)->default('contract_pdf'); // شرح: نوع سند.
            $table->boolean('requires_auth')->default(true); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('licenses', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای گواهینامه. کلید اصلی و افزایشی.
            $table->string('code', 80)->index(); // شرح: کد شناسایی رکورد. ایندکس برای جست‌وجوی سریع.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('title_en'); // شرح: عنوان به انگلیسی.
            $table->string('issuer_fa'); // شرح: صادرکننده به فارسی.
            $table->string('issuer_en'); // شرح: صادرکننده به انگلیسی.
            $table->string('issue_date', 30)->nullable(); // شرح: تاریخ صدور. مقدار NULL مجاز است.
            $table->string('expiry_date', 30)->nullable(); // شرح: تاریخ انقضای گواهی یا مجوز. مقدار NULL مجاز است.
            $table->string('category', 40)->default('iso')->index(); // شرح: دسته‌بندی رکورد. ایندکس برای جست‌وجوی سریع.
            $table->string('image_url'); // شرح: نشانی تصویر.
            $table->string('document_url')->nullable(); // شرح: نشانی سند. مقدار NULL مجاز است.
            $table->boolean('requires_auth')->default(false); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
        });

        Schema::create('license_attachments', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('license_id')->constrained('licenses')->cascadeOnDelete(); // شرح: شناسهٔ گواهینامه. رابطه با جدول licenses؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->string('title_fa'); // شرح: عنوان به فارسی.
            $table->string('file_url'); // شرح: نشانی فایل.
            $table->boolean('requires_auth')->default(false); // شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('license_attachments');
        Schema::dropIfExists('licenses');
        Schema::dropIfExists('contract_documents');
        Schema::dropIfExists('contracts');
    }
};
