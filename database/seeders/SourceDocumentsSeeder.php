<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class SourceDocumentsSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            AboutPageDocumentsSeeder::class,
            OrganizationChartSeeder::class,
        ]);
    }
}
