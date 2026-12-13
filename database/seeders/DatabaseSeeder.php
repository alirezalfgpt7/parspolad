<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleAndAdminSeeder::class,
            CustomNotificationSectionSeeder::class,
            ContactMessagesSeeder::class,
            RfqSeeder::class,
            PortalContentSeeder::class,
            PortalLocalizationSeeder::class,
            AboutPageDocumentsSeeder::class,
            MachinerySeeder::class,
            MediaCategorySeeder::class,
        ]);
    }
}
