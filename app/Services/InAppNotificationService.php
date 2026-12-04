<?php

namespace App\Services;

use App\Enums\NotificationChannelEnum;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class InAppNotificationService
{
    /**
     * @param  list<string>  $permissions
     */
    public function notifyUsersWithPermissions(
        string $eventKey,
        array $permissions,
        string $titleFa,
        string $titleEn,
        string $bodyFa,
        string $bodyEn,
    ): void {
        $users = User::query()
            ->where('is_active', true)
            ->permission($permissions)
            ->permission('notifications.view')
            ->get(['id']);

        if ($users->isEmpty()) {
            Log::warning('No active in-app notification recipients were found.', [
                'event_key' => $eventKey,
                'permissions' => $permissions,
            ]);

            return;
        }

        foreach ($users as $user) {
            Notification::query()->create([
                'user_id' => $user->id,
                'title_fa' => $titleFa,
                'title_en' => $titleEn,
                'body_fa' => $bodyFa,
                'body_en' => $bodyEn,
                'channel' => NotificationChannelEnum::IN_APP,
                'is_read' => false,
            ]);
        }
    }
}
