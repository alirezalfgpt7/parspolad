<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('photo_albums', function (Blueprint $table): void {
            $table->json('gallery3d_settings')->nullable()->after('layout');
        });
    }

    public function down(): void
    {
        Schema::table('photo_albums', function (Blueprint $table): void {
            $table->dropColumn('gallery3d_settings');
        });
    }
};
