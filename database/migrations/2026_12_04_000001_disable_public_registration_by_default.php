<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('settings')
            ->where('key', 'allow_registration')
            ->update(['value' => 'false']);
    }

    public function down(): void
    {
        // Public registration remains opt-in after rollback.
    }
};
