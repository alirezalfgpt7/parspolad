<?php

namespace Database\Seeders;

use App\Models\MediaFile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class PortalMediaSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-media.json')['media'] as $media) {
            SeederData::queryFor(MediaFile::class)->updateOrCreate(
                ['url' => $media['url']],
                Arr::only($media, (new MediaFile)->getFillable()),
            );
        }
    }
}
