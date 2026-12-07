<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleAndAdminSeeder::class,
            NotificationRecipientGroupsSeeder::class,
            PortalContentSeeder::class,
            PortalLocalizationSeeder::class,
            CertificatesSeeder::class,
            SourceCatalogSeeder::class,
            SourceDocumentsSeeder::class,
            MachineryCategorySeeder::class,
            MediaCategorySeeder::class,
        ]);
    }
}
