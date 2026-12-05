<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('slides', function (Blueprint $table): void {
            $table->string('subtitle_color', 20)->nullable();
            $table->boolean('text_border_enabled')->default(false);
            $table->string('text_border_color', 20)->default('#FFFFFF');
            $table->unsignedTinyInteger('text_border_width')->default(1);
            $table->string('button_text_color', 20)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('slides', function (Blueprint $table): void {
            $table->dropColumn([
                'subtitle_color',
                'text_border_enabled',
                'text_border_color',
                'text_border_width',
                'button_text_color',
            ]);
        });
    }
};
