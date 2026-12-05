<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('photo_albums')
            ->where('layout', 'grid')
            ->whereNull('gallery3d_settings')
            ->update(['layout' => 'gallery3d']);
    }

    public function down(): void
    {
        DB::table('photo_albums')
            ->where('layout', 'gallery3d')
            ->whereNull('gallery3d_settings')
            ->update(['layout' => 'grid']);
    }
};
