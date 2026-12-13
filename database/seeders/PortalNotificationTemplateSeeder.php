<?php

namespace Database\Seeders;

use App\Models\NotificationTemplate;
use Illuminate\Database\Seeder;

class PortalNotificationTemplateSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-notification-templates.json')['notification_templates'] as $template) {
            SeederData::upsert(NotificationTemplate::class, 'event_key', $template);
        }
    }
}
