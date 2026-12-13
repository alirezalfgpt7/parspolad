<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('custom_notification_histories', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('channel', 20)->index();
            $table->string('subject')->nullable();
            $table->text('body');
            $table->json('recipient_names');
            $table->json('recipient_ids')->nullable();
            $table->unsignedSmallInteger('recipient_count');
            $table->string('status', 30)->default('queued')->index();
            $table->boolean('is_sample')->default(false)->index();
            $table->timestamps();
            $table->index('created_at', 'custom_notification_histories_created_at_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_notification_histories');
    }
};
