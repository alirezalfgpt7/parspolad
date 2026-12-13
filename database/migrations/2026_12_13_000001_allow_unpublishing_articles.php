<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('articles', function (Blueprint $table): void {
            $table->string('published_at', 30)->nullable()->change();
        });
    }

    public function down(): void
    {
        if (DB::table('articles')->whereNull('published_at')->exists()) {
            throw new \RuntimeException('Republish unpublished articles before reverting this migration.');
        }

        Schema::table('articles', function (Blueprint $table): void {
            $table->string('published_at', 30)->nullable(false)->change();
        });
    }
};
