<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_recipient_groups', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->string('slug', 120)->unique(); // شرح: نامک کوتاه صفحه در نشانی وب. مقدار باید یکتا باشد.
            $table->string('name_fa', 120)->unique(); // شرح: نام به فارسی. مقدار باید یکتا باشد.
            $table->string('name_en', 120)->nullable(); // شرح: نام به انگلیسی. مقدار NULL مجاز است.
            $table->unsignedSmallInteger('sort_order')->default(0); // شرح: ترتیب نمایش.
            $table->boolean('is_active')->default(true)->index(); // شرح: وضعیت فعال‌بودن رکورد. ایندکس برای جست‌وجوی سریع.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
        });

        Schema::table('notification_recipients', function (Blueprint $table): void {
            $table->foreignId('group_id')
                ->nullable()
                ->after('group_name')
                ->constrained('notification_recipient_groups')
                ->nullOnDelete(); // شرح: شناسهٔ گروه تنظیم یا دسته‌بندی. رابطه با جدول notification_recipient_groups؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
        });

        $legacyGroups = DB::table('notification_recipients')
            ->whereNotNull('group_name')
            ->where('group_name', '<>', '')
            ->distinct()
            ->pluck('group_name');

        foreach ($legacyGroups as $name) {
            $slug = Str::limit(Str::slug($name) ?: 'legacy-group', 100, '');
            $groupId = DB::table('notification_recipient_groups')->insertGetId([
                'slug' => $slug.'-'.substr(hash('sha256', $name), 0, 8),
                'name_fa' => $name,
                'name_en' => null,
                'sort_order' => 0,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('notification_recipients')
                ->where('group_name', $name)
                ->update(['group_id' => $groupId]);
        }
    }

    public function down(): void
    {
        Schema::table('notification_recipients', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('group_id'); // شرح: حذف ستون و قید رابطه هنگام بازگشت مایگریشن.
        });
        Schema::dropIfExists('notification_recipient_groups');
    }
};
