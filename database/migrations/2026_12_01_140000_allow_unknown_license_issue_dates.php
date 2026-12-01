<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('licenses', function (Blueprint $table): void {
            $table->string('issue_date', 30)->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('licenses')->whereNull('issue_date')->update(['issue_date' => '']);

        Schema::table('licenses', function (Blueprint $table): void {
            $table->string('issue_date', 30)->nullable(false)->change();
        });
    }
};
