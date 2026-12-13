<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('faqs', function (Blueprint $table): void {
            $table->id();
            $table->string('question_fa', 500);
            $table->string('question_en', 500)->nullable();
            $table->text('answer_fa');
            $table->text('answer_en')->nullable();
            $table->string('color', 20)->default('#B91C1C');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->boolean('show_in_live_chat')->default(false);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['is_active', 'sort_order']);
            $table->index(['show_in_live_chat', 'is_active', 'sort_order'], 'faqs_live_chat_active_sort_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('faqs');
    }
};
