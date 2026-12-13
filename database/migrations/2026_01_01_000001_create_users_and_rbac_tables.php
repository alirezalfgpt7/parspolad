<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای کاربر. کلید اصلی و افزایشی.
            $table->string('name'); // شرح: نام رکورد.
            $table->string('email')->unique(); // شرح: نشانی ایمیل. مقدار باید یکتا باشد.
            $table->string('phone', 30)->nullable()->index(); // شرح: شماره تلفن. مقدار NULL مجاز است. ایندکس برای جست‌وجوی سریع.
            $table->string('avatar')->nullable(); // شرح: تصویر پروفایل کاربر. مقدار NULL مجاز است.
            $table->string('password'); // شرح: گذرواژهٔ هش‌شده.
            $table->text('two_factor_secret')->nullable(); // شرح: کلید محرمانه احراز هویت دومرحله‌ای. مقدار NULL مجاز است.
            $table->boolean('two_factor_enabled')->default(false); // شرح: وضعیت فعال‌بودن احراز هویت دومرحله‌ای.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamp('email_verified_at')->nullable(); // شرح: زمان تأیید نشانی ایمیل. مقدار NULL مجاز است.
            $table->rememberToken(); // شرح: remember_token برای ماندگاری نشست کاربر است.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('password_reset_tokens', function (Blueprint $table): void {
            $table->string('email')->primary(); // شرح: نشانی ایمیل.
            $table->string('token'); // شرح: توکن دسترسی یا تأیید.
            $table->timestamp('created_at')->nullable(); // شرح: زمان ایجاد رکورد. مقدار NULL مجاز است.
        });

        Schema::create('personal_access_tokens', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->morphs('tokenable'); // شرح: tokenable_type نوع مدل و tokenable_id شناسهٔ مدل مرتبط؛ ایندکس ترکیبی برای جست‌وجو.
            $table->string('name'); // شرح: نام رکورد.
            $table->string('token', 64)->unique(); // شرح: توکن دسترسی یا تأیید. مقدار باید یکتا باشد.
            $table->text('abilities')->nullable(); // شرح: فهرست مجوزهای دسترسی توکن. مقدار NULL مجاز است.
            $table->timestamp('last_used_at')->nullable(); // شرح: زمان آخرین استفاده. مقدار NULL مجاز است.
            $table->timestamp('expires_at')->nullable(); // شرح: زمان انقضای رکورد. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('permissions', function (Blueprint $table): void {
            $table->bigIncrements('id'); // شرح: شناسه یکتای مجوز. کلید اصلی و افزایشی.
            $table->string('name'); // شرح: نام رکورد.
            $table->string('guard_name'); // شرح: نام محافظ.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->unique(['name', 'guard_name']); // شرح: قید یکتایی روی name, guard_name برای جلوگیری از تکرار.
        });

        Schema::create('roles', function (Blueprint $table): void {
            $table->bigIncrements('id'); // شرح: شناسه یکتای نقش. کلید اصلی و افزایشی.
            $table->string('name'); // شرح: نام رکورد.
            $table->string('label_fa')->nullable(); // شرح: برچسب به فارسی. مقدار NULL مجاز است.
            $table->string('label_en')->nullable(); // شرح: برچسب به انگلیسی. مقدار NULL مجاز است.
            $table->string('guard_name'); // شرح: نام محافظ.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->unique(['name', 'guard_name']); // شرح: قید یکتایی روی name, guard_name برای جلوگیری از تکرار.
        });

        Schema::create('model_has_permissions', function (Blueprint $table): void {
            $table->unsignedBigInteger('permission_id'); // شرح: شناسهٔ مجوز.
            $table->string('model_type'); // شرح: نوع مدل.
            $table->unsignedBigInteger('model_id'); // شرح: شناسهٔ مدل.
            $table->index(['model_id', 'model_type']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس model_id, model_type.
            $table->foreign('permission_id')->references('id')->on('permissions')->cascadeOnDelete(); // شرح: رابطهٔ permission_id با جدول permissions؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->primary(['permission_id', 'model_id', 'model_type']); // شرح: کلید اصلی جدول بر پایهٔ permission_id, model_id, model_type.
        });

        Schema::create('model_has_roles', function (Blueprint $table): void {
            $table->unsignedBigInteger('role_id'); // شرح: شناسهٔ نقش.
            $table->string('model_type'); // شرح: نوع مدل.
            $table->unsignedBigInteger('model_id'); // شرح: شناسهٔ مدل.
            $table->index(['model_id', 'model_type']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس model_id, model_type.
            $table->foreign('role_id')->references('id')->on('roles')->cascadeOnDelete(); // شرح: رابطهٔ role_id با جدول roles؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->primary(['role_id', 'model_id', 'model_type']); // شرح: کلید اصلی جدول بر پایهٔ role_id, model_id, model_type.
        });

        Schema::create('role_has_permissions', function (Blueprint $table): void {
            $table->unsignedBigInteger('permission_id'); // شرح: شناسهٔ مجوز.
            $table->unsignedBigInteger('role_id'); // شرح: شناسهٔ نقش.
            $table->foreign('permission_id')->references('id')->on('permissions')->cascadeOnDelete(); // شرح: رابطهٔ permission_id با جدول permissions؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->foreign('role_id')->references('id')->on('roles')->cascadeOnDelete(); // شرح: رابطهٔ role_id با جدول roles؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود.
            $table->primary(['permission_id', 'role_id']); // شرح: کلید اصلی جدول بر پایهٔ permission_id, role_id.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('role_has_permissions');
        Schema::dropIfExists('model_has_roles');
        Schema::dropIfExists('model_has_permissions');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
