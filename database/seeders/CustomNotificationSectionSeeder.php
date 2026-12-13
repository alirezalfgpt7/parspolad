<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class CustomNotificationSectionSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CustomNotificationHistorySeeder::class,
        ]);
    }
}
