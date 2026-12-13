<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('custom_notification_histories', function (Blueprint $table): void {
            $table->json('recipient_ids')->nullable()->after('recipient_names');
        });
    }

    public function down(): void
    {
        Schema::table('custom_notification_histories', function (Blueprint $table): void {
            $table->dropColumn('recipient_ids');
        });
    }
};
