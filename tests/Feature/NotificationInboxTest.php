<?php

use App\Models\Notification;
use App\Models\User;

function createInboxNotificationForTest(?int $userId, string $title): Notification
{
    return Notification::query()->create([
        'user_id' => $userId,
        'title_fa' => $title,
        'title_en' => $title,
        'body_fa' => 'متن اعلان',
        'body_en' => 'Notification body',
        'channel' => 'in_app',
        'is_read' => false,
    ]);
}

it('paginates notifications and dismisses a shared notification only for the current user', function (): void {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $shared = createInboxNotificationForTest(null, 'Shared notice');
    $personal = createInboxNotificationForTest($user->id, 'Personal notice');
    createInboxNotificationForTest($otherUser->id, 'Another user notice');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/notifications?per_page=1')
        ->assertOk()
        ->assertJsonPath('meta.total', 2)
        ->assertJsonPath('meta.per_page', 1);

    $this->deleteJson("/api/v1/notifications/{$shared->id}")
        ->assertOk()
        ->assertJsonPath('dismissed', 1);

    expect(Notification::query()->whereKey($shared->id)->exists())->toBeTrue();

    $this->getJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $personal->id);

    $this->actingAs($otherUser, 'sanctum')
        ->getJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonCount(2, 'data');
});

it('supports bulk deletion and clearing all visible notifications without deleting shared records', function (): void {
    $user = User::factory()->create();
    $shared = createInboxNotificationForTest(null, 'Shared notice');
    $personal = createInboxNotificationForTest($user->id, 'Personal notice');

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/notifications/bulk-delete', ['ids' => [$personal->id]])
        ->assertOk()
        ->assertJsonPath('dismissed', 1);

    $this->deleteJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonPath('dismissed', 1);

    $this->getJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonCount(0, 'data');

    expect(Notification::query()->whereKey($shared->id)->exists())->toBeTrue()
        ->and(Notification::query()->whereKey($personal->id)->exists())->toBeTrue();
});
