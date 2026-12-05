<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_recipient_groups', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('name_fa', 120)->unique();
            $table->string('name_en', 120)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::table('notification_recipients', function (Blueprint $table): void {
            $table->foreignId('group_id')
                ->nullable()
                ->after('group_name')
                ->constrained('notification_recipient_groups')
                ->nullOnDelete();
        });

        $legacyGroups = DB::table('notification_recipients')
            ->whereNotNull('group_name')
            ->where('group_name', '<>', '')
            ->distinct()
            ->pluck('group_name');

        foreach ($legacyGroups as $name) {
            $slug = Str::limit(Str::slug($name) ?: 'legacy-group', 100, '');
            $groupId = DB::table('notification_recipient_groups')->insertGetId([
                'slug' => $slug.'-'.substr(hash('sha256', $name), 0, 8),
                'name_fa' => $name,
                'name_en' => null,
                'sort_order' => 0,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('notification_recipients')
                ->where('group_name', $name)
                ->update(['group_id' => $groupId]);
        }
    }

    public function down(): void
    {
        Schema::table('notification_recipients', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('group_id');
        });
        Schema::dropIfExists('notification_recipient_groups');
    }
};
