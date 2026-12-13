<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('notification_dismissals', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // شرح: شناسه کاربر مرتبط. رابطهٔ ارجاعی.
            $table->foreignId('notification_id')->constrained()->cascadeOnDelete(); // شرح: شناسهٔ اعلان. رابطهٔ ارجاعی.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->unique(['user_id', 'notification_id']); // شرح: قید یکتایی روی user_id, notification_id برای جلوگیری از تکرار.
            $table->index('notification_id'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس notification_id.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_dismissals');
    }
};
