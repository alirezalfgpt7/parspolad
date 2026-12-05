<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Adds composite sorting indexes for hierarchical organization queries
 * (parent/department scoping combined with deterministic sort ordering).
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('departments', function (Blueprint $table): void {
            $table->index(['parent_id', 'sort_order'], 'departments_parent_sort_idx');
        });

        Schema::table('team_members', function (Blueprint $table): void {
            $table->index(['department_id', 'sort_order'], 'team_members_dept_sort_idx');
        });
    }

    public function down(): void
    {
        Schema::table('team_members', function (Blueprint $table): void {
            $table->dropIndex('team_members_dept_sort_idx');
        });

        Schema::table('departments', function (Blueprint $table): void {
            $table->dropIndex('departments_parent_sort_idx');
        });
    }
};
