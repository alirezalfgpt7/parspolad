<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('name_fa', 100)->unique();
            $table->string('name_en', 100)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::table('media_files', function (Blueprint $table): void {
            $table->foreignId('category_id')
                ->nullable()
                ->after('folder')
                ->constrained('media_categories')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('media_files', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('category_id');
        });

        Schema::dropIfExists('media_categories');
    }
};
