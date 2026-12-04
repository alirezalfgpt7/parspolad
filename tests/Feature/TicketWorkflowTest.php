<?php

use App\Jobs\SendConfiguredNotificationJob;
use App\Models\ContactMessage;
use App\Models\EmailSetting;
use App\Models\Notification;
use App\Models\NotificationEventRule;
use App\Models\NotificationRecipient;
use App\Models\User;
use App\Services\TicketService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Queue;

beforeEach(function (): void {
    $this->withoutMiddleware(ThrottleRequests::class);
    $this->seed(DatabaseSeeder::class);
});

it('creates traceable ticket threads and requires both customer identity fields for lookup', function (): void {
    $ticket = app(TicketService::class)->open([
        'name' => 'Ticket Customer',
        'email' => 'customer@example.com',
        'phone' => '09120000000',
        'subject' => 'Technical support',
        'message' => 'Initial ticket message',
        'type' => 'ticket',
        'status' => 'new',
    ]);

    $query = http_build_query(['email' => $ticket->email, 'phone' => $ticket->phone]);
    $this->getJson('/api/v1/tickets/'.$ticket->tracking_number.'?'.$query)
        ->assertOk()
        ->assertJsonPath('data.tracking_number', $ticket->tracking_number)
        ->assertJsonPath('data.status', 'open')
        ->assertJsonCount(1, 'data.messages');

    $this->getJson('/api/v1/tickets/'.$ticket->tracking_number.'?'.http_build_query([
        'email' => 'other@example.com',
        'phone' => $ticket->phone,
    ]))->assertNotFound();
});

it('creates trackable RFQs, emails the customer, and alerts every message manager', function (): void {
    Queue::fake();
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $recipient = NotificationRecipient::query()->create([
        'name' => 'کارشناس فروش',
        'email' => 'sales@example.test',
        'is_active' => true,
    ]);
    NotificationEventRule::query()->create([
        'event_key' => 'contact_request_received',
        'email_enabled' => true,
        'sms_enabled' => false,
        'email_subject' => 'استعلام تازه از {name}',
        'email_body' => 'شماره پیگیری: {tracking_number}',
        'recipient_ids' => [$recipient->id],
    ]);

    $editor = User::factory()->create();
    $editor->assignRole('editor');
    $technicalOperator = User::factory()->create();
    $technicalOperator->assignRole('project_manager');
    $superAdmin = User::role('super_admin')->firstOrFail();
    $client = User::factory()->create();
    $client->assignRole('client');

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.77'])
        ->postJson('/api/v1/contact', [
            'name' => 'مهندس رضایی',
            'email' => 'rezaei@example.test',
            'phone' => '09120000000',
            'company' => 'شرکت نمونه',
            'subject' => 'استعلام قیمت شیرآلات',
            'message' => 'مشخصات فنی و تعداد مورد نیاز برای استعلام',
            'type' => 'rfq',
            'website' => '',
        ] + captchaChallengePayload())->assertCreated()
        ->assertJsonPath('data.type', 'rfq');

    $message = ContactMessage::query()->where('type', 'rfq')->firstOrFail();
    expect($message->tracking_number)->toMatch('/^PPA-[A-Z0-9]{8}$/')
        ->and($message->ticketMessages()->count())->toBe(1);

    expect(Notification::query()
        ->where('title_fa', 'استعلام قیمت جدید ثبت شد')
        ->count())->toBe(3);
    foreach ([$editor, $technicalOperator, $superAdmin] as $manager) {
        $notice = Notification::query()
            ->where('user_id', $manager->id)
            ->where('title_fa', 'استعلام قیمت جدید ثبت شد')
            ->firstOrFail();
        expect($notice->body_fa)->toContain($message->tracking_number);
    }
    expect(Notification::query()->where('user_id', $client->id)->exists())->toBeFalse();
    Queue::assertPushed(SendConfiguredNotificationJob::class, 2);
    Queue::assertPushed(
        SendConfiguredNotificationJob::class,
        fn (SendConfiguredNotificationJob $job): bool => $job->recipient === $message->email
            && str_contains($job->body, $message->tracking_number),
    );
    Queue::assertPushed(
        SendConfiguredNotificationJob::class,
        fn (SendConfiguredNotificationJob $job): bool => $job->recipient === $recipient->email
            && str_contains($job->body, $message->tracking_number),
    );

    $query = http_build_query(['email' => $message->email, 'phone' => $message->phone]);
    $this->getJson('/api/v1/tickets/'.$message->tracking_number.'?'.$query)
        ->assertOk()
        ->assertJsonPath('data.tracking_number', $message->tracking_number)
        ->assertJsonCount(1, 'data.messages');

    foreach ([$editor, $technicalOperator] as $manager) {
        expect($manager->can('messages.view'))->toBeTrue()
            ->and($manager->can('notifications.view'))->toBeTrue();

        $this->actingAs($manager, 'sanctum')
            ->getJson('/api/v1/admin/notifications')
            ->assertOk()
            ->assertJsonFragment(['title_fa' => 'استعلام قیمت جدید ثبت شد']);
    }
});

it('alerts message managers when a customer replies and emails staff replies unless they are internal', function (): void {
    Queue::fake();
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $message = app(TicketService::class)->open([
        'name' => 'RFQ Customer',
        'email' => 'customer@example.test',
        'phone' => '09120000000',
        'subject' => 'RFQ follow-up',
        'message' => 'Initial technical details',
        'type' => 'rfq',
        'status' => 'new',
    ]);
    $manager = User::role('super_admin')->firstOrFail();

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.78'])
        ->postJson('/api/v1/tickets/'.$message->tracking_number.'/messages', [
            'email' => $message->email,
            'phone' => $message->phone,
            'message' => 'Please provide an update about this request.',
            'website' => '',
        ] + captchaChallengePayload())->assertCreated();

    expect(Notification::query()
        ->where('user_id', $manager->id)
        ->where('title_fa', 'پاسخ تازه برای درخواست پیگیری‌شونده')
        ->where('body_fa', 'like', '%'.$message->tracking_number.'%')
        ->exists())->toBeTrue();
    Queue::assertPushed(SendConfiguredNotificationJob::class, fn (SendConfiguredNotificationJob $job): bool => $job->recipient === $message->email
        && str_contains($job->body, 'Please provide an update'));

    $this->actingAs($manager, 'sanctum')
        ->postJson('/api/v1/admin/tickets/'.$message->id.'/messages', [
            'message' => 'We have reviewed your technical request.',
        ])->assertCreated()
        ->assertJsonPath('email_queued', true);

    Queue::assertPushed(SendConfiguredNotificationJob::class, fn (SendConfiguredNotificationJob $job): bool => $job->recipient === $message->email
        && str_contains($job->body, 'We have reviewed your technical request.'));

    $this->postJson('/api/v1/admin/tickets/'.$message->id.'/messages', [
        'message' => 'Internal coordination note.',
        'is_internal' => true,
    ])->assertCreated()
        ->assertJsonPath('email_queued', null);

    Queue::assertPushed(SendConfiguredNotificationJob::class, 2);
});

it('allows flexible RFQ descriptions within the 5000-character limit', function (): void {
    Queue::fake();

    $base = [
        'name' => 'متقاضی نمونه',
        'email' => 'customer@example.test',
        'phone' => '09120000000',
        'subject' => 'استعلام شیرآلات',
        'message' => 'شرح فنی درخواست استعلام',
        'type' => 'rfq',
        'website' => '',
    ];

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.79'])
        ->postJson('/api/v1/contact', $base + captchaChallengePayload())->assertUnprocessable()
        ->assertJsonValidationErrors('company');

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.80'])
        ->postJson('/api/v1/contact', array_merge($base, [
            'company' => 'شرکت نمونه',
            'message' => 'x',
        ], captchaChallengePayload()))->assertCreated()
        ->assertJsonPath('data.message', 'x');

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.81'])
        ->postJson('/api/v1/contact', array_merge($base, [
            'company' => 'شرکت نمونه',
            'message' => str_repeat('ا', 5000),
        ], captchaChallengePayload()))->assertCreated()
        ->assertJsonPath('data.message', str_repeat('ا', 5000));

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.82'])
        ->postJson('/api/v1/contact', array_merge($base, [
            'company' => 'شرکت نمونه',
            'message' => str_repeat('ا', 5001),
        ], captchaChallengePayload()))->assertUnprocessable()
        ->assertJsonValidationErrors('message');
});

it('accepts short messages from the contact page', function (): void {
    Queue::fake();

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.83'])
        ->postJson('/api/v1/contact', [
            'name' => 'متقاضی نمونه',
            'email' => 'customer@example.test',
            'phone' => '09120000000',
            'subject' => 'پیام کوتاه',
            'message' => 'x',
            'type' => 'contact',
            'website' => '',
        ] + captchaChallengePayload())->assertCreated()
        ->assertJsonPath('data.message', 'x');
});

it('allows authorized admins to assign and track ticket changes and threaded replies', function (): void {
    $ticket = app(TicketService::class)->open([
        'name' => 'Ticket Customer',
        'email' => 'customer@example.com',
        'phone' => '09120000000',
        'subject' => 'Technical support',
        'message' => 'Initial ticket message',
        'type' => 'ticket',
        'status' => 'new',
    ]);
    $admin = User::query()->where('email', env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'))->firstOrFail();
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this, [
        'email' => $admin->email,
    ]))->assertOk()->json('token');

    $this->withToken($token)->putJson('/api/v1/admin/tickets/'.$ticket->id, [
        'ticket_status' => 'in_progress',
        'priority' => 'high',
        'assignee_id' => $admin->id,
    ])->assertOk();

    $this->withToken($token)->postJson('/api/v1/admin/tickets/'.$ticket->id.'/messages', [
        'message' => 'We are investigating the issue.',
    ])->assertCreated();

    $ticket->refresh();
    expect($ticket->ticket_status)->toBe('waiting_customer')
        ->and($ticket->priority)->toBe('high')
        ->and($ticket->assignee_id)->toBe($admin->id)
        ->and($ticket->ticketHistory()->count())->toBeGreaterThanOrEqual(4)
        ->and($ticket->ticketMessages()->count())->toBe(2);
});
