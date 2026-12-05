<?php

use App\Enums\NotificationChannelEnum;
use App\Http\Controllers\Api\V1\LiveChatController;
use App\Jobs\SendConfiguredNotificationJob;
use App\Models\ContactMessage;
use App\Models\EmailSetting;
use App\Models\Notification;
use App\Models\NotificationEventRule;
use App\Models\NotificationRecipient;
use App\Models\NotificationRecipientGroup;
use App\Models\SmsProviderSetting;
use App\Models\User;
use App\Services\InAppNotificationService;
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

    $this->getJson('/api/v1/admin/notification-recipients?per_page=1')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.per_page', 1)
        ->assertJsonPath('data.0.id', $recipient['id'])
        ->assertJsonStructure(['groups' => [['id', 'name_fa']]]);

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

it('provides event-specific HTML email defaults and escapes dynamic values', function (): void {
    Queue::fake();
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $recipient = NotificationRecipient::query()->create([
        'name' => 'مدیر',
        'email' => 'admin@example.test',
        'is_active' => true,
    ]);
    NotificationEventRule::query()->create([
        'event_key' => 'user_login',
        'email_enabled' => true,
        'sms_enabled' => false,
        'email_subject' => '',
        'email_body' => '',
        'recipient_ids' => [$recipient->id],
    ]);

    $events = app(NotificationEventDispatcher::class)->all();
    $loginEvent = collect($events)->firstWhere('key', 'user_login');
    $registeredEvent = collect($events)->firstWhere('key', 'user_registered');

    expect($loginEvent['rule']['email_subject'])->toBe($loginEvent['default_email_subject'])
        ->and($loginEvent['rule']['email_body'])->toContain('<table')
        ->and($loginEvent['default_email_subject'])->not->toBe($registeredEvent['default_email_subject']);

    app(NotificationEventDispatcher::class)->dispatch('user_login', [
        'name' => '<img src=x onerror=alert(1)>',
        'email' => 'user@example.test',
        'phone' => '',
    ]);

    Queue::assertPushed(SendConfiguredNotificationJob::class, fn (SendConfiguredNotificationJob $job): bool =>
        $job->channel === NotificationChannelEnum::EMAIL
            && str_contains($job->body, '<table')
            && str_contains($job->body, '&lt;img src=x onerror=alert(1)&gt;')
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
        Request::create('/api/v1/live-chat/conversations', 'POST', [
            'customer_name' => 'کاربر مهمان',
            'customer_email' => 'guest@example.test',
        ]),
        app(NotificationEventDispatcher::class),
        app(InAppNotificationService::class),
    );
    expect($response->getStatusCode())->toBe(201);
    $admin = User::role('super_admin')->firstOrFail();
    expect(Notification::query()
        ->where('user_id', $admin->id)
        ->where('title_fa', 'گفتگوی آنلاین جدید')
        ->exists())->toBeTrue();
    $conversation = $response->getData(true)['data'];
    $this->withHeaders(['X-Chat-Token' => $conversation['visitor_token']])
        ->postJson('/api/v1/live-chat/conversations/'.$conversation['conversation']['id'].'/messages', [
            'body' => 'برای پیگیری سفارش کمک می‌خواهم.',
        ])->assertCreated();
    expect(Notification::query()
        ->where('user_id', $admin->id)
        ->where('title_fa', 'پیام تازه در گفتگوی آنلاین')
        ->where('body_fa', 'like', '%برای پیگیری سفارش کمک می‌خواهم.%')
        ->exists())->toBeTrue();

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

it('limits the admin notification center and dashboard to the signed-in user and global notices', function (): void {
    $admin = User::role('super_admin')->firstOrFail();
    $otherAdmin = User::factory()->create();
    $otherAdmin->assignRole('editor');

    Notification::query()->create([
        'user_id' => $admin->id,
        'title_fa' => 'اعلان مدیر جاری',
        'title_en' => 'Current admin notice',
        'body_fa' => 'محتوای اختصاصی مدیر جاری',
        'body_en' => 'Current admin content',
        'channel' => NotificationChannelEnum::IN_APP,
        'is_read' => false,
    ]);
    ContactMessage::query()->create([
        'name' => 'Private visitor',
        'email' => 'private@example.test',
        'phone' => '09120000000',
        'subject' => 'Private inquiry',
        'message' => 'Private contact details',
        'type' => 'rfq',
        'status' => 'new',
    ]);
    Notification::query()->create([
        'user_id' => $otherAdmin->id,
        'title_fa' => 'اعلان مدیر دیگر',
        'title_en' => 'Other admin notice',
        'body_fa' => 'محتوای اختصاصی مدیر دیگر',
        'body_en' => 'Other admin content',
        'channel' => NotificationChannelEnum::IN_APP,
        'is_read' => false,
    ]);
    Notification::query()->create([
        'user_id' => null,
        'title_fa' => 'اعلان عمومی',
        'title_en' => 'Global notice',
        'body_fa' => 'برای همه مدیران',
        'body_en' => 'For all admins',
        'channel' => NotificationChannelEnum::IN_APP,
        'is_read' => false,
    ]);

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/notifications')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonFragment(['title_fa' => 'اعلان مدیر جاری'])
        ->assertJsonFragment(['title_fa' => 'اعلان عمومی'])
        ->assertJsonMissing(['title_fa' => 'اعلان مدیر دیگر']);

    $this->getJson('/api/v1/admin/dashboard')
        ->assertOk()
        ->assertJsonCount(2, 'notifications')
        ->assertJsonMissing(['title_fa' => 'اعلان مدیر دیگر']);

    $client = User::factory()->create();
    $client->assignRole('client');
    $this->actingAs($client, 'sanctum')
        ->getJson('/api/v1/admin/dashboard')
        ->assertOk()
        ->assertJsonCount(0, 'recent_messages')
        ->assertJsonMissing(['email' => 'private@example.test']);
});
