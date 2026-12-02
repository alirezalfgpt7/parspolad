<?php

use App\Enums\NotificationChannelEnum;
use App\Http\Controllers\Api\V1\LiveChatController;
use App\Jobs\SendConfiguredNotificationJob;
use App\Models\EmailSetting;
use App\Models\NotificationEventRule;
use App\Models\NotificationRecipient;
use App\Models\NotificationRecipientGroup;
use App\Models\SmsProviderSetting;
use App\Models\User;
use App\Services\NotificationEventDispatcher;
use App\Services\SmsDispatcherService;
use App\Services\SmtpEmailService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Queue;
use Mockery;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('saves event rules and queues configured notifications to selected contacts', function (): void {
    Queue::fake();
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    SmsProviderSetting::query()->create([
        'provider' => 'kavenegar',
        'api_key_encrypted' => 'test-key',
        'sender_line' => '1000',
        'enabled' => true,
    ]);
    $admin = User::role('super_admin')->firstOrFail();
    $this->actingAs($admin, 'sanctum');
    $group = NotificationRecipientGroup::query()->where('slug', 'sales')->firstOrFail();

    $recipient = $this->postJson('/api/v1/admin/notification-recipients', [
        'name' => 'مدیر فروش',
        'email' => 'sales@example.test',
        'phone' => '+989121234567',
        'group_id' => $group->id,
        'is_active' => true,
    ])->assertCreated()
        ->assertJsonPath('data.group.id', $group->id)
        ->json('data');

    $this->putJson('/api/v1/admin/events/live_chat_started', [
        'email_enabled' => true,
        'sms_enabled' => true,
        'email_subject' => 'گفت‌وگوی تازه {conversation_id}',
        'email_body' => 'مهمان {name} وارد گفت‌وگو شد.',
        'sms_body' => 'گفت‌وگوی {conversation_id} از {name}',
        'recipient_ids' => [$recipient['id']],
    ])->assertOk()
        ->assertJsonPath('event.rule.email_enabled', true)
        ->assertJsonPath('event.rule.recipient_ids.0', $recipient['id']);

    app(NotificationEventDispatcher::class)->dispatch('live_chat_started', [
        'name' => 'بازدیدکننده',
        'conversation_id' => 42,
    ]);

    Queue::assertPushed(SendConfiguredNotificationJob::class, 2);
    Queue::assertPushed(SendConfiguredNotificationJob::class, fn (SendConfiguredNotificationJob $job): bool => $job->channel === NotificationChannelEnum::EMAIL
            && $job->recipient === 'sales@example.test'
            && $job->subject === 'گفت‌وگوی تازه 42'
            && $job->body === 'مهمان بازدیدکننده وارد گفت‌وگو شد.'
    );
    Queue::assertPushed(SendConfiguredNotificationJob::class, fn (SendConfiguredNotificationJob $job): bool => $job->channel === NotificationChannelEnum::SMS
            && $job->recipient === '+989121234567'
            && $job->body === 'گفت‌وگوی 42 از بازدیدکننده'
    );
});

it('queues custom group messages and supports bulk contact management without sending externally', function (): void {
    Queue::fake();
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $admin = User::role('super_admin')->firstOrFail();
    $this->actingAs($admin, 'sanctum');

    $recipients = collect([
        ['name' => 'اول', 'email' => 'one@example.test', 'phone' => '+989111111111', 'group_id' => NotificationRecipientGroup::query()->where('slug', 'support')->value('id')],
        ['name' => 'دوم', 'email' => 'two@example.test', 'phone' => '+989122222222', 'group_id' => NotificationRecipientGroup::query()->where('slug', 'support')->value('id')],
    ])->map(fn (array $data) => NotificationRecipient::query()->create($data))->values();
    $ids = $recipients->pluck('id')->all();

    $this->postJson('/api/v1/admin/events/send', [
        'recipient_ids' => $ids,
        'channel' => 'email',
        'subject' => 'اطلاعیه',
        'body' => 'متن آزمایشی',
    ])->assertStatus(202)->assertJsonPath('queued', 2);
    Queue::assertPushed(SendConfiguredNotificationJob::class, 2);

    $this->postJson('/api/v1/admin/notification-recipients/bulk', [
        'ids' => $ids,
        'action' => 'deactivate',
    ])->assertOk();
    expect(NotificationRecipient::query()->whereIn('id', $ids)->where('is_active', true)->count())->toBe(0);

    $this->postJson('/api/v1/admin/notification-recipients/bulk', [
        'ids' => $ids,
        'action' => 'delete',
    ])->assertOk();
    expect(NotificationRecipient::query()->whereIn('id', $ids)->exists())->toBeFalse();
    Queue::assertPushed(SendConfiguredNotificationJob::class, 2);
});

it('exposes recipient groups as editable dynamic field values', function (): void {
    $admin = User::role('super_admin')->firstOrFail();
    $this->actingAs($admin, 'sanctum');

    $this->getJson('/api/v1/admin/content-resources?resource=notification-groups')
        ->assertOk()
        ->assertJsonFragment([
            'key' => 'notification-groups',
            'label_fa' => 'گروه‌های مخاطبان اعلان',
        ]);

    $this->getJson('/api/v1/admin/content-schema/notification-groups')
        ->assertOk()
        ->assertJsonFragment(['name' => 'name_fa', 'label_fa' => 'نام (فارسی)']);

    $this->postJson('/api/v1/admin/notification-groups', [
        'slug' => 'quality-assurance',
        'name_fa' => 'کنترل کیفیت',
        'name_en' => 'Quality Assurance',
        'sort_order' => 5,
        'is_active' => true,
    ])->assertCreated()
        ->assertJsonPath('data.slug', 'quality-assurance')
        ->assertJsonPath('data.name_fa', 'کنترل کیفیت');

    expect(NotificationRecipientGroup::query()->where('slug', 'management')->exists())->toBeTrue()
        ->and(NotificationRecipientGroup::query()->where('slug', 'support')->exists())->toBeTrue();
});

it('sends an event notification only after a visitor starts a live chat', function (): void {
    Queue::fake();
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $recipient = NotificationRecipient::query()->create([
        'name' => 'پشتیبانی',
        'email' => 'support@example.test',
    ]);
    NotificationEventRule::query()->create([
        'event_key' => 'live_chat_started',
        'email_enabled' => true,
        'sms_enabled' => false,
        'email_subject' => 'گفت‌وگوی تازه',
        'email_body' => 'شروع گفت‌وگو از {name}',
        'recipient_ids' => [$recipient->id],
    ]);

    $response = app(LiveChatController::class)->start(
        Request::create('/api/v1/live-chat/conversations', 'POST', ['customer_name' => 'کاربر مهمان']),
        app(NotificationEventDispatcher::class),
    );
    expect($response->getStatusCode())->toBe(201);

    Queue::assertPushed(SendConfiguredNotificationJob::class, fn (SendConfiguredNotificationJob $job): bool => $job->channel === NotificationChannelEnum::EMAIL
            && $job->recipient === 'support@example.test'
            && $job->body === 'شروع گفت‌وگو از کاربر مهمان'
    );
});

it('uses the existing configured delivery services for queued email jobs', function (): void {
    $recipient = 'admin@example.test';
    $email = Mockery::mock(SmtpEmailService::class);
    $email->shouldReceive('send')->once()->with($recipient, 'Subject', 'Body');
    $sms = Mockery::mock(SmsDispatcherService::class);
    $sms->shouldNotReceive('send');

    (new SendConfiguredNotificationJob(
        NotificationChannelEnum::EMAIL,
        $recipient,
        'Subject',
        'Body',
    ))->handle($sms, $email);
});
