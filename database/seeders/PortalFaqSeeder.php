<?php

namespace Database\Seeders;

use App\Models\Faq;
use Illuminate\Database\Seeder;

class PortalFaqSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-faqs.json')['faqs'] as $faq) {
            SeederData::upsert(Faq::class, 'question_fa', $faq);
        }
    }
}
