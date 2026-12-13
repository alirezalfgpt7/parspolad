<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class MachineryCategorySeeder extends Seeder
{
    public function run(): void
    {
        $this->call(MachinerySeeder::class);
    }
}
