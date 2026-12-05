<?php

use App\Jobs\SendConfiguredNotificationJob;
use App\Models\Article;
use App\Models\ArticleComment;
use App\Models\EmailSetting;
use App\Models\Notification;
use App\Models\NotificationEventRule;
use App\Models\NotificationRecipient;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Queue;

beforeEach(function (): void {
    $this->withoutMiddleware(ThrottleRequests::class);
    $this->seed(DatabaseSeeder::class);
});

it('keeps new comments private until an authorized editor approves them', function (): void {
    Queue::fake();
    $article = Article::query()->firstOrFail();
    $editor = User::factory()->create();
    $editor->assignRole('editor');
    EmailSetting::query()->create([
        'smtp_host' => 'smtp.example.test',
        'smtp_port' => 587,
        'from_address' => 'no-reply@example.test',
        'from_name' => 'Pars Polad',
    ]);
    $externalRecipient = NotificationRecipient::query()->create([
        'name' => 'کارشناس محتوا',
        'email' => 'content-review@example.test',
    ]);
    NotificationEventRule::query()->create([
        'event_key' => 'article_comment_received',
        'email_enabled' => true,
        'sms_enabled' => false,
        'email_subject' => 'دیدگاه تازه برای {article_title}',
        'email_body' => '{author_name} · {article_slug} · {comment_id}',
        'recipient_ids' => [$externalRecipient->id],
    ]);
    $commentData = [
        'author_name' => 'مریم رضایی',
        'body' => 'نکته فنی مفیدی است. <script>alert(1)</script>',
        'website' => '',
    ];
    $this->postJson("/api/v1/articles/{$article->slug}/comments", array_merge(
        $commentData,
        captchaChallengePayload(),
        ['captcha' => 'wrong'],
    ))->assertUnprocessable()->assertJsonValidationErrors('captcha');

    $this->postJson("/api/v1/articles/{$article->slug}/comments", $commentData + captchaChallengePayload())
        ->assertCreated()
        ->assertJsonPath('message', 'نظر شما پس از بررسی مدیر منتشر خواهد شد.');

    $comment = ArticleComment::query()->firstOrFail();
    $superAdmin = User::role('super_admin')->firstOrFail();
    expect(Notification::query()
        ->where('user_id', $editor->id)
        ->where('title_fa', 'دیدگاه تازه برای بررسی')
        ->where('body_fa', 'like', '%'.$article->title_fa.'%')
        ->exists())->toBeTrue()
        ->and(Notification::query()
            ->where('user_id', $superAdmin->id)
            ->where('title_fa', 'دیدگاه تازه برای بررسی')
            ->exists())->toBeTrue();
    Queue::assertPushed(
        SendConfiguredNotificationJob::class,
        fn (SendConfiguredNotificationJob $job): bool => $job->recipient === $externalRecipient->email
            && str_contains($job->subject, $article->title_fa)
            && str_contains($job->body, (string) $comment->id),
    );

    $this->getJson("/api/v1/articles/{$article->slug}/comments")
        ->assertOk()
        ->assertJsonCount(0, 'data');

    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()->json('token');

    $this->withToken($token)->putJson("/api/v1/admin/comments/{$comment->id}", [
        'status' => 'approved',
    ])->assertOk()
        ->assertJsonPath('data.status', 'approved');

    $this->postJson("/api/v1/articles/{$article->slug}/comments", [
        'author_name' => 'علی احمدی',
        'body' => 'از توضیحتان ممنونم، این نکته تکمیلی را هم اضافه می‌کنم.',
        'parent_id' => $comment->id,
        'website' => '',
    ] + captchaChallengePayload())->assertCreated();

    $reply = ArticleComment::query()->where('parent_id', $comment->id)->firstOrFail();
    $this->getJson("/api/v1/articles/{$article->slug}/comments")
        ->assertOk()
        ->assertJsonCount(0, 'data.0.replies');

    $this->withToken($token)->putJson("/api/v1/admin/comments/{$reply->id}", [
        'status' => 'approved',
    ])->assertOk();

    $this->getJson("/api/v1/articles/{$article->slug}/comments")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.body', $commentData['body'])
        ->assertJsonPath('data.0.replies.0.id', $reply->id)
        ->assertJsonPath('data.0.replies.0.parent_id', $comment->id);
});

it('rejects article comments that fill the honeypot field', function (): void {
    $article = Article::query()->firstOrFail();

    $this->postJson("/api/v1/articles/{$article->slug}/comments", [
        'author_name' => 'Automated sender',
        'body' => 'Automated comment submission',
        'website' => 'https://spam.example.test',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('website');
});

it('allows a short nonblank comment and rejects blank or oversized text', function (): void {
    $article = Article::query()->firstOrFail();

    $this->postJson("/api/v1/articles/{$article->slug}/comments", [
        'author_name' => 'Short comment',
        'body' => 'x',
        'website' => '',
    ] + captchaChallengePayload())->assertCreated();

    $this->postJson("/api/v1/articles/{$article->slug}/comments", [
        'author_name' => 'Blank comment',
        'body' => '   ',
        'website' => '',
    ] + captchaChallengePayload())->assertUnprocessable()
        ->assertJsonValidationErrors('body');

    $this->postJson("/api/v1/articles/{$article->slug}/comments", [
        'author_name' => 'Long comment',
        'body' => str_repeat('x', 1001),
        'website' => '',
    ] + captchaChallengePayload())->assertUnprocessable()
        ->assertJsonValidationErrors('body');
});
