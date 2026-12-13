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
        Schema::create('cache', function (Blueprint $table) {
            $table->string('key')->primary(); // شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده.
            $table->mediumText('value'); // شرح: مقدار ذخیره‌شده.
            $table->bigInteger('expiration')->index(); // شرح: زمان انقضای دادهٔ ذخیره‌شده. ایندکس برای جست‌وجوی سریع.
        });

        Schema::create('cache_locks', function (Blueprint $table) {
            $table->string('key')->primary(); // شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده.
            $table->string('owner'); // شرح: نام مالک رکورد یا دارایی.
            $table->bigInteger('expiration')->index(); // شرح: زمان انقضای دادهٔ ذخیره‌شده. ایندکس برای جست‌وجوی سریع.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cache');
        Schema::dropIfExists('cache_locks');
    }
};
