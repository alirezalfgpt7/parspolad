<?php

namespace Database\Seeders;

use App\Models\Slide;
use App\Models\Slider;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class PortalSliderSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-sliders.json')['sliders'] as $sliderData) {
            $slider = SeederData::upsert(Slider::class, 'key', $sliderData);

            foreach ($sliderData['slides'] as $sortOrder => $slideData) {
                $attributes = Arr::only($slideData, (new Slide)->getFillable());
                unset($attributes['slider_id']);
                $attributes['sort_order'] = $slideData['sort_order'] ?? $sortOrder + 1;

                SeederData::queryFor(Slide::class)->updateOrCreate(
                    [
                        'slider_id' => $slider->id,
                        'title_fa' => $slideData['title_fa'],
                        'sort_order' => $attributes['sort_order'],
                    ],
                    $attributes + ['slider_id' => $slider->id],
                );
            }
        }
    }
}
