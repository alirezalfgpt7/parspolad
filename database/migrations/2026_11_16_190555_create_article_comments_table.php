<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('article_comments', function (Blueprint $table): void {
            $table->id(); // شرح: شناسه یکتای رکورد. کلید اصلی و افزایشی.
            $table->foreignId('article_id')->constrained()->cascadeOnDelete(); // شرح: شناسهٔ مقاله. رابطهٔ ارجاعی.
            $table->foreignId('parent_id')->nullable()
                ->constrained('article_comments')
                ->cascadeOnDelete(); // شرح: شناسه رکورد والد. رابطه با جدول article_comments؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. مقدار NULL مجاز است.
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete(); // شرح: شناسهٔ کاربری که رکورد را بازبینی کرده است. رابطه با جدول users؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. مقدار NULL مجاز است.
            $table->string('author_name', 120); // شرح: نام نویسنده.
            $table->text('body'); // شرح: متن اصلی محتوا.
            $table->string('status', 20)->default('pending'); // شرح: وضعیت فعلی رکورد.
            $table->timestamp('reviewed_at')->nullable(); // شرح: زمان بازبینی رکورد. مقدار NULL مجاز است.
            $table->timestamps(); // شرح: created_at زمان ایجاد و updated_at زمان آخرین ویرایش رکورد را ثبت می‌کنند.
            $table->softDeletes(); // شرح: deleted_at زمان حذف نرم را نگه می‌دارد؛ NULL یعنی رکورد حذف نشده است.
            $table->index(['article_id', 'status', 'created_at']); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس article_id, status, created_at.
            $table->index(['status', 'created_at'], 'article_comments_status_created_at_index'); // شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس status, created_at.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('article_comments');
    }
};
