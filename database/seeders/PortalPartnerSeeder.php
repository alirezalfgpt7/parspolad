<?php

namespace Database\Seeders;

use App\Models\Partner;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class PortalPartnerSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-partners.json')['partners'] as $partner) {
            SeederData::queryFor(Partner::class)->updateOrCreate(
                ['name_en' => $partner['name_en']],
                Arr::only($partner, (new Partner)->getFillable()),
            );
        }
    }
}
