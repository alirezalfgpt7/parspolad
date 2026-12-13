<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pages', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 100)->unique();
            $table->string('title_fa');
            $table->string('title_en');
            $table->string('subtitle_fa')->nullable();
            $table->string('subtitle_en')->nullable();
            $table->longText('content_fa');
            $table->longText('content_en')->nullable();
            $table->string('meta_title')->nullable();
            $table->text('meta_description')->nullable();
            $table->json('metadata')->nullable();
            $table->string('meta_title_en')->nullable();
            $table->text('meta_description_en')->nullable();
            $table->string('meta_image')->nullable();
            $table->string('canonical_url')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('menus', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 40)->unique();
            $table->string('title_fa');
            $table->timestamps();
        });

        Schema::create('menu_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('menu_id')->constrained('menus')->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('menu_items')->cascadeOnDelete();
            $table->string('title_fa');
            $table->string('title_en');
            $table->string('url');
            $table->string('icon', 60)->nullable();
            $table->string('image')->nullable();
            $table->string('description_fa')->nullable();
            $table->string('description_en')->nullable();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('sliders', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 60)->unique();
            $table->string('title_fa');
            $table->string('title_en');
            $table->string('page_slug', 80)->default('home');
            $table->boolean('is_active')->default(true);
            $table->boolean('pause_on_hover')->default(true);
            $table->timestamps();
        });

        Schema::create('slides', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('slider_id')->constrained('sliders')->cascadeOnDelete();
            $table->string('title_fa');
            $table->string('title_en');
            $table->string('subtitle_fa')->nullable();
            $table->string('subtitle_en')->nullable();
            $table->string('cta_text_fa', 120)->nullable();
            $table->string('cta_text_en', 120)->nullable();
            $table->string('cta_link')->default('/projects');
            $table->string('media_type', 16)->default('image');
            $table->string('desktop_media');
            $table->string('mobile_media')->nullable();
            $table->string('media_fit', 16)->default('cover');
            $table->string('media_position', 16)->default('center');
            $table->string('mobile_media_type', 16)->default('image');
            $table->string('mobile_media_fit', 16)->default('cover');
            $table->string('mobile_media_position', 16)->default('center');
            $table->string('text_position', 16)->default('right');
            $table->string('text_color', 20)->default('#FFFFFF');
            $table->string('subtitle_color', 20)->nullable();
            $table->string('button_color', 20)->default('#B91C1C');
            $table->string('button_text_color', 20)->nullable();
            $table->string('overlay_gradient')->nullable();
            $table->boolean('text_border_enabled')->default(false);
            $table->string('text_border_color', 20)->default('#FFFFFF');
            $table->unsignedTinyInteger('text_border_width')->default(1);
            $table->unsignedInteger('duration_ms')->default(6000);
            $table->unsignedInteger('transition_duration_ms')->default(1800);
            $table->string('effect', 32)->default('ken-burns');
            $table->string('text_animation', 32)->default('fade-up');
            $table->boolean('particles_enabled')->default(true);
            $table->string('particles_position', 8)->default('over');
            $table->boolean('media_loop')->default(true);
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('banners', function (Blueprint $table): void {
            $table->id();
            $table->string('title_fa');
            $table->string('title_en');
            $table->string('subtitle_fa')->nullable();
            $table->string('subtitle_en')->nullable();
            $table->string('cta_text_fa', 120)->nullable();
            $table->string('cta_text_en', 120)->nullable();
            $table->string('cta_link')->default('/rfq');
            $table->string('image_url');
            $table->string('placement', 40)->default('landing_mid')->index();
            $table->string('height_preset', 20)->default('standard');
            $table->string('margin_top_preset', 20)->default('standard');
            $table->string('margin_bottom_preset', 20)->default('standard');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('kpis', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 60)->unique();
            $table->string('label_fa');
            $table->string('label_en');
            $table->unsignedInteger('value')->default(0);
            $table->string('suffix_fa', 30)->default('+');
            $table->string('suffix_en', 30)->default('+');
            $table->string('icon', 60)->nullable();
            $table->string('background_color', 20)->nullable();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->timestamps();
            $table->softDeletes();
        });

    }

    public function down(): void
    {
        Schema::dropIfExists('kpis');
        Schema::dropIfExists('banners');
        Schema::dropIfExists('slides');
        Schema::dropIfExists('sliders');
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('menus');
        Schema::dropIfExists('pages');
    }
};
