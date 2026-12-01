<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
        });

        foreach (DB::table('products')->select('id', 'category_fa', 'category_en')->get() as $product) {
            $categoryId = DB::table('categories')
                ->where('category_type', 'products')
                ->where('name_fa', $product->category_fa)
                ->where('name_en', $product->category_en)
                ->value('id');
            if ($categoryId !== null) {
                DB::table('products')->where('id', $product->id)->update(['category_id' => $categoryId]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropForeign(['category_id']);
            $table->dropColumn('category_id');
        });
    }
};
