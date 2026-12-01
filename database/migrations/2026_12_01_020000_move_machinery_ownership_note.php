<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const NOTE = '<p>طبق فهرست ماشین‌آلات منبع، تجهیزات این فهرست متعلق به شرکت هستند و استیجاری نیستند.</p>';

    public function up(): void
    {
        $page = DB::table('pages')->where('slug', 'about')->first(['id', 'content_fa']);

        if ($page === null || ! str_contains((string) $page->content_fa, self::NOTE)) {
            return;
        }

        DB::table('pages')
            ->where('id', $page->id)
            ->update([
                'content_fa' => str_replace(self::NOTE, '', (string) $page->content_fa),
                'updated_at' => now(),
            ]);
    }

    public function down(): void
    {
        $page = DB::table('pages')->where('slug', 'about')->first(['id', 'content_fa']);

        if ($page === null || str_contains((string) $page->content_fa, self::NOTE)) {
            return;
        }

        DB::table('pages')
            ->where('id', $page->id)
            ->update([
                'content_fa' => (string) $page->content_fa . self::NOTE,
                'updated_at' => now(),
            ]);
    }
};
