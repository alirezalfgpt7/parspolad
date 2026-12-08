<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table): void {
            $table->text('description_en')->nullable();
        });

        Schema::table('partners', function (Blueprint $table): void {
            $table->string('sector_en')->nullable();
        });

        Schema::table('articles', function (Blueprint $table): void {
            $table->string('author_en', 120)->nullable();
        });

        Schema::table('media_categories', function (Blueprint $table): void {
            $table->string('name_en', 100)->nullable();
        });

        Schema::table('media_files', function (Blueprint $table): void {
            $table->string('alt_text_en')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('media_files', fn (Blueprint $table) => $table->dropColumn('alt_text_en'));
        Schema::table('media_categories', fn (Blueprint $table) => $table->dropColumn('name_en'));
        Schema::table('articles', fn (Blueprint $table) => $table->dropColumn('author_en'));
        Schema::table('partners', fn (Blueprint $table) => $table->dropColumn('sector_en'));
        Schema::table('categories', fn (Blueprint $table) => $table->dropColumn('description_en'));
    }
};
