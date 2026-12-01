<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->id();
            $table->string('category_type', 40);
            $table->string('slug', 120);
            $table->string('name_fa');
            $table->string('name_en');
            $table->string('icon', 60)->nullable();
            $table->string('color', 20)->nullable();
            $table->text('description_fa')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['category_type', 'slug'], 'categories_type_slug_unique');
            $table->index(['category_type', 'is_active'], 'categories_type_active_index');
        });

        $projectCategoryIds = [];
        foreach (DB::table('project_categories')->orderBy('id')->get() as $category) {
            $projectCategoryIds[$category->id] = DB::table('categories')->insertGetId([
                'category_type' => 'projects',
                'slug' => $category->slug,
                'name_fa' => $category->name_fa,
                'name_en' => $category->name_en,
                'icon' => $category->icon,
                'color' => $category->color,
                'description_fa' => $category->description_fa,
                'sort_order' => 0,
                'is_active' => true,
                'created_at' => $category->created_at,
                'updated_at' => $category->updated_at,
                'deleted_at' => $category->deleted_at,
            ]);
        }

        $articleCategoryIds = [];
        foreach (DB::table('article_categories')->orderBy('id')->get() as $category) {
            $articleCategoryIds[$category->id] = DB::table('categories')->insertGetId([
                'category_type' => 'articles',
                'slug' => $category->slug,
                'name_fa' => $category->name_fa,
                'name_en' => $category->name_en,
                'sort_order' => 0,
                'is_active' => true,
                'created_at' => $category->created_at,
                'updated_at' => $category->updated_at,
            ]);
        }

        foreach (DB::table('product_categories')->orderBy('id')->get() as $category) {
            DB::table('categories')->insert([
                'category_type' => 'products',
                'slug' => $category->slug,
                'name_fa' => $category->name_fa,
                'name_en' => $category->name_en,
                'sort_order' => $category->sort_order,
                'is_active' => $category->is_active,
                'created_at' => $category->created_at,
                'updated_at' => $category->updated_at,
            ]);
        }

        $productCategories = DB::table('products')
            ->select('category_fa', 'category_en')
            ->whereNotNull('category_fa')
            ->whereNotNull('category_en')
            ->where('category_fa', '<>', '')
            ->where('category_en', '<>', '')
            ->distinct()
            ->get();

        foreach ($productCategories as $category) {
            $exists = DB::table('categories')
                ->where('category_type', 'products')
                ->where('name_fa', $category->category_fa)
                ->where('name_en', $category->category_en)
                ->exists();
            if ($exists) {
                continue;
            }

            $baseSlug = Str::slug($category->category_en) ?: Str::slug($category->category_fa) ?: 'category';
            $slug = $baseSlug;
            $suffix = 2;
            while (DB::table('categories')->where('category_type', 'products')->where('slug', $slug)->exists()) {
                $slug = $baseSlug.'-'.$suffix++;
            }

            DB::table('categories')->insert([
                'category_type' => 'products',
                'slug' => $slug,
                'name_fa' => $category->category_fa,
                'name_en' => $category->category_en,
                'sort_order' => 0,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Schema::table('projects', function (Blueprint $table): void {
            $table->dropForeign(['category_id']);
        });
        Schema::table('articles', function (Blueprint $table): void {
            $table->dropForeign(['article_category_id']);
        });

        foreach ($projectCategoryIds as $oldId => $newId) {
            DB::table('projects')->where('category_id', $oldId)->update(['category_id' => $newId]);
        }
        foreach ($articleCategoryIds as $oldId => $newId) {
            DB::table('articles')->where('article_category_id', $oldId)->update(['article_category_id' => $newId]);
        }

        Schema::table('projects', function (Blueprint $table): void {
            $table->foreign('category_id')->references('id')->on('categories')->restrictOnDelete();
        });
        Schema::table('articles', function (Blueprint $table): void {
            $table->foreign('article_category_id')->references('id')->on('categories')->nullOnDelete();
        });
        Schema::table('machinery_assets', function (Blueprint $table): void {
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
        });

        Schema::drop('project_categories');
        Schema::drop('article_categories');
        Schema::drop('product_categories');
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table): void {
            $table->dropForeign(['category_id']);
        });
        Schema::table('articles', function (Blueprint $table): void {
            $table->dropForeign(['article_category_id']);
        });
        Schema::table('machinery_assets', function (Blueprint $table): void {
            $table->dropForeign(['category_id']);
            $table->dropColumn('category_id');
        });

        Schema::create('project_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 80)->unique();
            $table->string('name_fa');
            $table->string('name_en');
            $table->string('icon', 60)->default('Wrench');
            $table->string('color', 20)->default('#B91C1C');
            $table->text('description_fa')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
        Schema::create('article_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('name_fa', 100);
            $table->string('name_en', 100);
            $table->timestamps();
        });
        Schema::create('product_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('name_fa');
            $table->string('name_en');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        foreach (DB::table('categories')->where('category_type', 'projects')->orderBy('id')->get() as $category) {
            $legacyId = DB::table('project_categories')->insertGetId([
                'slug' => $category->slug,
                'name_fa' => $category->name_fa,
                'name_en' => $category->name_en,
                'icon' => $category->icon ?? 'Wrench',
                'color' => $category->color ?? '#B91C1C',
                'description_fa' => $category->description_fa,
                'created_at' => $category->created_at,
                'updated_at' => $category->updated_at,
                'deleted_at' => $category->deleted_at,
            ]);
            DB::table('projects')->where('category_id', $category->id)->update(['category_id' => $legacyId]);
        }

        foreach (DB::table('categories')->where('category_type', 'articles')->orderBy('id')->get() as $category) {
            $legacyId = DB::table('article_categories')->insertGetId([
                'slug' => $category->slug,
                'name_fa' => $category->name_fa,
                'name_en' => $category->name_en,
                'created_at' => $category->created_at,
                'updated_at' => $category->updated_at,
            ]);
            DB::table('articles')->where('article_category_id', $category->id)->update(['article_category_id' => $legacyId]);
        }

        foreach (DB::table('categories')->where('category_type', 'products')->orderBy('id')->get() as $category) {
            DB::table('product_categories')->insert([
                'slug' => $category->slug,
                'name_fa' => $category->name_fa,
                'name_en' => $category->name_en,
                'sort_order' => $category->sort_order,
                'is_active' => $category->is_active,
                'created_at' => $category->created_at,
                'updated_at' => $category->updated_at,
            ]);
        }

        Schema::table('projects', function (Blueprint $table): void {
            $table->foreign('category_id')->references('id')->on('project_categories')->restrictOnDelete();
        });
        Schema::table('articles', function (Blueprint $table): void {
            $table->foreign('article_category_id')->references('id')->on('article_categories')->nullOnDelete();
        });

        Schema::drop('categories');
    }
};
