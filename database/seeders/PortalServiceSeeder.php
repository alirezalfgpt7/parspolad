<?php

namespace Database\Seeders;

use App\Models\Service;
use Illuminate\Database\Seeder;

class PortalServiceSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-services.json')['services'] as $service) {
            SeederData::upsert(Service::class, 'slug', $service);
        }
    }
}
