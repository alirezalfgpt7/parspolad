<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای تنظیم. کلید اصلی و افزایشی.
            $table->string('group', 64)->index(); // شرح: گروه تنظیم یا دسته‌بندی. ایندکس برای جست‌وجوی سریع.
            $table->string('key', 120)->unique(); // شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. مقدار باید یکتا باشد.
            $table->text('value')->nullable(); // شرح: مقدار ذخیره‌شده. مقدار NULL مجاز است.
            $table->boolean('is_encrypted')->default(false); // شرح: وضعیت رمزگذاری مقدار ذخیره‌شده.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('theme_presets', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('slug', 80)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->string('name_fa'); // شرح: نام به فارسی.
            $table->string('name_en'); // شرح: نام به انگلیسی.
            $table->boolean('is_default')->default(false); // شرح: وضعیت پیش‌فرض.
            $table->string('design_style', 20)->default('modern'); // شرح: سبک طراحی رابط.
            $table->string('button_shape', 20)->default('rounded'); // شرح: شکل دکمه.
            $table->string('button_effect', 20)->default('shimmer'); // شرح: جلوهٔ نمایشی دکمه.
            $table->json('palette'); // شرح: پالت رنگ تنظیم‌شده.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('theme_settings', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('active_preset_slug', 80)->default('industrial-crimson'); // شرح: نامک قالب ظاهری فعال.
            $table->string('default_mode', 10)->default('light'); // شرح: حالت رنگ‌بندی پیش‌فرض رابط.
            $table->string('design_style', 20)->default('modern'); // شرح: سبک طراحی رابط.
            $table->string('button_shape', 20)->default('rounded'); // شرح: شکل دکمه.
            $table->string('button_effect', 20)->default('shimmer'); // شرح: جلوهٔ نمایشی دکمه.
            $table->json('active_palette'); // شرح: پالت رنگ فعال برنامه.
            $table->boolean('landing_theme_enabled')->default(true); // شرح: وضعیت فعال‌بودن صفحه فرود تم.
            $table->json('landing_palette'); // شرح: پالت رنگ صفحه فرود.
            $table->string('landing_design_style', 20)->default('modern'); // شرح: سبک طراحی صفحه فرود.
            $table->string('landing_button_shape', 20)->default('rounded'); // شرح: شکل دکمهٔ صفحه فرود.
            $table->string('landing_button_effect', 20)->default('liquid'); // شرح: جلوهٔ دکمهٔ صفحهٔ فرود.
            $table->json('admin_palette')->nullable(); // شرح: پالت رنگ پنل مدیریت. مقدار NULL مجاز است.
            $table->string('admin_design_style', 20)->default('modern'); // شرح: سبک طراحی پنل مدیریت.
            $table->string('admin_button_shape', 20)->default('rounded'); // شرح: شکل دکمه‌های پنل مدیریت.
            $table->string('admin_button_effect', 20)->default('glow'); // شرح: جلوهٔ دکمه‌های پنل مدیریت.
            $table->json('landing_header_settings')->nullable(); // شرح: تنظیمات سربرگ صفحه فرود. مقدار NULL مجاز است.
            $table->json('public_page_title_settings')->nullable(); // شرح: تنظیمات عنوان صفحات عمومی. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('email_settings', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('smtp_host'); // شرح: نشانی میزبان SMTP.
            $table->unsignedInteger('smtp_port')->default(587); // شرح: درگاه اتصال SMTP.
            $table->string('smtp_user')->nullable(); // شرح: نام کاربری اتصال SMTP. مقدار NULL مجاز است.
            $table->text('smtp_password_encrypted')->nullable(); // شرح: گذرواژهٔ SMTP پس از رمزگذاری. مقدار NULL مجاز است.
            $table->string('from_address'); // شرح: نشانی فرستندهٔ ایمیل.
            $table->string('from_name'); // شرح: نام از.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::create('sms_provider_settings', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('provider', 40)->default('kavenegar'); // شرح: نام سرویس‌دهنده یا ارائه‌دهنده.
            $table->text('api_key_encrypted')->nullable(); // شرح: کلید API پس از رمزگذاری. مقدار NULL مجاز است.
            $table->string('sender_line', 40)->nullable(); // شرح: شماره یا خط فرستنده. مقدار NULL مجاز است.
            $table->boolean('enabled')->default(false); // شرح: وضعیت فعال‌بودن قابلیت.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sms_provider_settings');
        Schema::dropIfExists('email_settings');
        Schema::dropIfExists('theme_settings');
        Schema::dropIfExists('theme_presets');
        Schema::dropIfExists('settings');
    }
};
