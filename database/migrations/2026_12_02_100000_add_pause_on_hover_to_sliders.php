<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sliders', function (Blueprint $table): void {
            $table->boolean('pause_on_hover')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('sliders', function (Blueprint $table): void {
            $table->dropColumn('pause_on_hover');
        });
    }
};
