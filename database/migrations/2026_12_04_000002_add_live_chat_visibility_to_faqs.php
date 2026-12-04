<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('faqs', function (Blueprint $table): void {
            $table->boolean('show_in_live_chat')->default(false)->after('is_active');
            $table->index(['show_in_live_chat', 'is_active', 'sort_order'], 'faqs_live_chat_active_sort_index');
        });
    }

    public function down(): void
    {
        Schema::table('faqs', function (Blueprint $table): void {
            $table->dropIndex('faqs_live_chat_active_sort_index');
            $table->dropColumn('show_in_live_chat');
        });
    }
};
