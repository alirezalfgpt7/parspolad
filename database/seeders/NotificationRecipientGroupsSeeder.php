<?php

namespace Database\Seeders;

use App\Models\NotificationRecipientGroup;
use Illuminate\Database\Seeder;

class NotificationRecipientGroupsSeeder extends Seeder
{
    public function run(): void
    {
        $groups = [
            ['slug' => 'management', 'name_fa' => 'مدیریت', 'name_en' => 'Management', 'sort_order' => 1],
            ['slug' => 'sales', 'name_fa' => 'فروش و بازرگانی', 'name_en' => 'Sales & Commercial', 'sort_order' => 2],
            ['slug' => 'support', 'name_fa' => 'پشتیبانی', 'name_en' => 'Support', 'sort_order' => 3],
            ['slug' => 'technical', 'name_fa' => 'امور فنی', 'name_en' => 'Technical', 'sort_order' => 4],
        ];

        foreach ($groups as $group) {
            NotificationRecipientGroup::query()->updateOrCreate(
                ['name_fa' => $group['name_fa']],
                [...$group, 'is_active' => true],
            );
        }
    }
}
