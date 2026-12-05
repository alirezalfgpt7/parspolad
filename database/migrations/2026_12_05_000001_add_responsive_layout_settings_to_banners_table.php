<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('banners', function (Blueprint $table): void {
            $table->string('height_preset', 20)->default('standard');
            $table->string('margin_top_preset', 20)->default('standard');
            $table->string('margin_bottom_preset', 20)->default('standard');
        });
    }

    public function down(): void
    {
        Schema::table('banners', function (Blueprint $table): void {
            $table->dropColumn(['height_preset', 'margin_top_preset', 'margin_bottom_preset']);
        });
    }
};
