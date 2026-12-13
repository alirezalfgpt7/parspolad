<?php

namespace Database\Seeders;

use App\Models\Banner;
use App\Models\Kpi;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class PortalBannerSeeder extends Seeder
{
    public function run(): void
    {
        $data = SeederData::databaseJson('portal-banners.json');

        foreach ($data['banners'] as $banner) {
            SeederData::queryFor(Banner::class)->updateOrCreate(
                ['placement' => $banner['placement'], 'title_fa' => $banner['title_fa']],
                Arr::only($banner, (new Banner)->getFillable()),
            );
        }

        foreach ($data['kpis'] as $kpi) {
            SeederData::upsert(Kpi::class, 'key', $kpi);
        }
    }
}
