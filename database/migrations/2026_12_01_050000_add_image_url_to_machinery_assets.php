<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('machinery_assets', function (Blueprint $table): void {
            $table->string('image_url')->nullable()->after('name_en');
        });
    }

    public function down(): void
    {
        Schema::table('machinery_assets', function (Blueprint $table): void {
            $table->dropColumn('image_url');
        });
    }
};
