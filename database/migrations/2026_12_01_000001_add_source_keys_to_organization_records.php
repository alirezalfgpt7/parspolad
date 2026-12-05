<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('departments', function (Blueprint $table): void {
            $table->string('source_key')->nullable()->unique();
        });

        Schema::table('team_members', function (Blueprint $table): void {
            $table->string('source_key')->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('team_members', function (Blueprint $table): void {
            $table->dropUnique('team_members_source_key_unique');
            $table->dropColumn('source_key');
        });

        Schema::table('departments', function (Blueprint $table): void {
            $table->dropUnique('departments_source_key_unique');
            $table->dropColumn('source_key');
        });
    }
};
