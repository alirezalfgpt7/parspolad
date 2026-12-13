<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class SourceCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(ContractCatalogSeeder::class);
    }
}
