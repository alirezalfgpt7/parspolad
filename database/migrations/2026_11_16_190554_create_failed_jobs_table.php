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
        Schema::create('failed_jobs', function (Blueprint $table) {
            $table->id(); // شرح: شناسه یکتای کار ناموفق. کلید اصلی و افزایشی.
            $table->string('uuid')->unique(); // شرح: شناسهٔ عمومی یکتای رکورد. مقدار باید یکتا باشد.
            $table->string('connection'); // شرح: نام اتصال پایگاه‌داده.
            $table->string('queue'); // شرح: نام صف پردازش کار.
            $table->longText('payload'); // شرح: داده‌های ذخیره‌شده برای پردازش.
            $table->longText('exception'); // شرح: شرح خطای رخ‌داده.
            $table->timestamp('failed_at')->useCurrent(); // شرح: زمان ناموفق.

            $table->index(['connection', 'queue', 'failed_at']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس connection, queue, failed_at.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('failed_jobs');
    }
};
