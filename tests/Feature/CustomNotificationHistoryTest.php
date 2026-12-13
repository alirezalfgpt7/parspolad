<?php

use App\Models\CustomNotificationHistory;
use App\Models\EmailSetting;
use App\Models\NotificationRecipient;
use App\Models\User;
use App\Jobs\SendConfiguredNotificationJob;
use Illuminate\Support\Facades\Queue;
use Spatie\Permission\Models\Permission;

it('records each custom message batch in the paginated history after queueing', function (): void {
    Queue::fake();
    $user = User::factory()->create();
    $permission = Permission::query()->create([
        'name' => 'settings.manage',
        'guard_name' => 'web',
    ]);
    $user->givePermissionTo($permission);
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $recipients = collect(['One', 'Two'])->map(fn (string $name) => NotificationRecipient::query()->create([
        'name' => $name,
        'email' => strtolower($name).'@example.invalid',
        'phone' => '+12025550100',
        'is_active' => true,
    ]));

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/admin/events/send', [
            'recipient_ids' => $recipients->pluck('id')->all(),
            'channel' => 'email',
            'subject' => 'A sample subject',
            'body' => 'A custom message',
        ])
        ->assertAccepted()
        ->assertJsonPath('queued', 2);

    $history = CustomNotificationHistory::query()->sole();
    expect($history->created_by)->toBe($user->id)
        ->and($history->channel)->toBe('email')
        ->and($history->subject)->toBe('A sample subject')
        ->and($history->recipient_names)->toBe(['One', 'Two'])
        ->and($history->recipient_ids)->toBe($recipients->pluck('id')->all())
        ->and($history->recipient_count)->toBe(2)
        ->and($history->status)->toBe('queued')
        ->and($history->is_sample)->toBeFalse();

    $this->getJson('/api/v1/admin/events/history?per_page=1&channel=email&status=queued')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $history->id)
        ->assertJsonPath('data.0.recipient_count', 2);

    $this->postJson("/api/v1/admin/events/history/{$history->id}/requeue")
        ->assertAccepted()
        ->assertJsonPath('queued', 2);
    $firstRetry = CustomNotificationHistory::query()->where('id', '<>', $history->id)->sole();

    $this->postJson('/api/v1/admin/events/history/bulk-requeue', [
        'ids' => [$history->id, $firstRetry->id],
    ])
        ->assertAccepted()
        ->assertJsonPath('queued', 4);

    $this->deleteJson('/api/v1/admin/events/history/bulk-delete', [
        'ids' => [$history->id, $firstRetry->id],
    ])
        ->assertOk()
        ->assertJsonPath('deleted', 2);
    expect(CustomNotificationHistory::query()->count())->toBe(2);

    $singleDelete = CustomNotificationHistory::query()->firstOrFail();
    $this->deleteJson("/api/v1/admin/events/history/{$singleDelete->id}")
        ->assertOk()
        ->assertJsonPath('ok', true);
    expect(CustomNotificationHistory::query()->count())->toBe(1);

    $sample = CustomNotificationHistory::query()->create([
        'created_by' => $user->id,
        'channel' => 'email',
        'subject' => 'Sample history',
        'body' => 'Sample message',
        'recipient_names' => $recipients->pluck('name')->all(),
        'recipient_ids' => $recipients->pluck('id')->all(),
        'recipient_count' => $recipients->count(),
        'status' => 'queued',
        'is_sample' => true,
    ]);
    $this->postJson("/api/v1/admin/events/history/{$sample->id}/requeue")
        ->assertUnprocessable();

    Queue::assertPushed(SendConfiguredNotificationJob::class, 8);
});
