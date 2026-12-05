<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('team_members', function (Blueprint $table): void {
            $table->dropForeign(['department_id']);
        });

        Schema::table('team_members', function (Blueprint $table): void {
            $table->unsignedBigInteger('department_id')->nullable()->change();
            $table->foreign('department_id')
                ->references('id')
                ->on('departments')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        if (DB::table('team_members')->whereNull('department_id')->exists()) {
            throw new RuntimeException('Cannot restore the required department assignment while unassigned team members exist.');
        }

        Schema::table('team_members', function (Blueprint $table): void {
            $table->dropForeign(['department_id']);
        });

        Schema::table('team_members', function (Blueprint $table): void {
            $table->unsignedBigInteger('department_id')->nullable(false)->change();
            $table->foreign('department_id')
                ->references('id')
                ->on('departments')
                ->cascadeOnDelete();
        });
    }
};
