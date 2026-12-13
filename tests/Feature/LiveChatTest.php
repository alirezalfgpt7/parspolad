<?php

use App\Models\LiveChatConversation;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Routing\Middleware\ThrottleRequests;

beforeEach(function (): void {
    $this->withoutMiddleware(ThrottleRequests::class);
    $this->seed(DatabaseSeeder::class);
});

it('allows visitors with their private token to send and read messages but blocks other visitors', function (): void {
    $start = $this->postJson('/api/v1/live-chat/conversations', [
        'customer_name' => '  Visitor Name  ',
        'customer_email' => 'visitor@example.test',
    ])->assertCreated()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonStructure(['data' => ['conversation' => ['id', 'status', 'customer_email', 'customer_phone'], 'visitor_token', 'messages']])
        ->assertJsonPath('data.conversation.customer_email', 'visitor@example.test')
        ->assertJsonPath('data.conversation.customer_phone', null);

    $conversationId = $start->json('data.conversation.id');
    $visitorToken = $start->json('data.visitor_token');
    $conversation = LiveChatConversation::query()->findOrFail($conversationId);

    expect($conversation->customer_name)->toBe('Visitor Name')
        ->and($conversation->visitor_token_hash)->not->toBe($visitorToken)
        ->and(strlen($visitorToken))->toBe(64);

    $this->getJson("/api/v1/live-chat/conversations/{$conversationId}/messages", [
        'X-Chat-Token' => str_repeat('x', 64),
    ])->assertNotFound();

    $this->postJson("/api/v1/live-chat/conversations/{$conversationId}/messages", [
        'body' => '  I need assistance with a project.  ',
    ], ['X-Chat-Token' => $visitorToken])
        ->assertCreated()
        ->assertJsonPath('data.body', 'I need assistance with a project.');

    $this->getJson("/api/v1/live-chat/conversations/{$conversationId}/messages", [
        'X-Chat-Token' => $visitorToken,
    ])->assertOk()
        ->assertJsonCount(2, 'data.messages')
        ->assertJsonPath('data.conversation.unread_by_customer', 0);

    expect($conversation->fresh()->unread_by_admin)->toBe(1);
});

it('returns recent chat messages in a bounded page and allows older history to be loaded', function (): void {
    $start = $this->postJson('/api/v1/live-chat/conversations', [
        'customer_name' => 'Visitor',
        'customer_phone' => '+1 555 123 4567',
    ])->assertCreated();
    $conversation = LiveChatConversation::query()->findOrFail($start->json('data.conversation.id'));
    $visitorToken = $start->json('data.visitor_token');

    $this->getJson(
        "/api/v1/live-chat/conversations/{$conversation->id}/messages?before_id=1",
        ['X-Chat-Token' => $visitorToken],
    )->assertUnprocessable();

    foreach (range(1, 105) as $index) {
        $conversation->messages()->create([
            'sender_type' => 'customer',
            'body' => "Message {$index}",
        ]);
    }

    $recent = $this->getJson(
        "/api/v1/live-chat/conversations/{$conversation->id}/messages",
        ['X-Chat-Token' => $visitorToken],
    )->assertOk()
        ->assertJsonCount(100, 'data.messages')
        ->assertJsonPath('data.messages_meta.has_more', true);

    $recentFirstId = $recent->json('data.messages.0.id');
    $recentLastId = $recent->json('data.messages.99.id');
    $recentFirstCreatedAt = $recent->json('data.messages.0.created_at');
    $older = $this->getJson(
        "/api/v1/live-chat/conversations/{$conversation->id}/messages?".http_build_query([
            'before_created_at' => $recentFirstCreatedAt,
            'before_id' => $recentFirstId,
        ]),
        ['X-Chat-Token' => $visitorToken],
    )->assertOk()
        ->assertJsonCount(6, 'data.messages')
        ->assertJsonPath('data.messages_meta.has_more', false)
        ->assertJsonPath('data.messages_meta.before_id', null);

    expect($older->json('data.messages.5.id'))->toBeLessThan($recentFirstId)
        ->and($recentLastId)->toBeGreaterThan($recentFirstId);
});

it('requires admin permissions to read and manage conversations', function (): void {
    $start = $this->postJson('/api/v1/live-chat/conversations', [
        'customer_name' => 'Visitor',
        'customer_phone' => '+1 555 123 4567',
    ])->assertCreated();
    $conversationId = $start->json('data.conversation.id');
    $admin = User::query()->where('email', env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'))->firstOrFail();
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this, [
        'email' => $admin->email,
    ]))->assertOk()->json('token');

    $this->getJson('/api/v1/admin/live-chat/conversations')->assertUnauthorized();

    $this->withToken($token)->getJson('/api/v1/admin/live-chat/conversations?status=open')
        ->assertOk()
        ->assertJsonPath('data.0.id', $conversationId);

    $this->withToken($token)
        ->getJson("/api/v1/admin/live-chat/conversations/{$conversationId}/messages?before_created_at=2026-01-01")
        ->assertUnprocessable();

    $this->withToken($token)->postJson("/api/v1/admin/live-chat/conversations/{$conversationId}/messages", [
        'body' => 'Our team will be happy to help.',
    ])->assertCreated()
        ->assertJsonPath('data.sender_type', 'agent');

    $this->withToken($token)->putJson("/api/v1/admin/live-chat/conversations/{$conversationId}", [
        'status' => 'closed',
    ])->assertOk()
        ->assertJsonPath('data.status', 'closed');

    $this->postJson("/api/v1/live-chat/conversations/{$conversationId}/messages", [
        'body' => 'I have one more question.',
    ], ['X-Chat-Token' => $start->json('data.visitor_token')])->assertStatus(409);
});

it('provides unread inbox filtering and global conversation counts', function (): void {
    $unread = LiveChatConversation::query()->create([
        'visitor_token_hash' => hash('sha256', 'inbox-unread-token'),
        'customer_name' => 'Unread visitor',
        'status' => 'open',
        'unread_by_admin' => 2,
    ]);
    LiveChatConversation::query()->create([
        'visitor_token_hash' => hash('sha256', 'inbox-read-token'),
        'customer_name' => 'Read visitor',
        'status' => 'open',
    ]);
    LiveChatConversation::query()->create([
        'visitor_token_hash' => hash('sha256', 'inbox-closed-token'),
        'customer_name' => 'Closed visitor',
        'status' => 'closed',
        'unread_by_admin' => 1,
    ]);
    $admin = User::query()->where('email', env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'))->firstOrFail();

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/live-chat/conversations?status=all&unread=1')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $unread->id)
        ->assertJsonPath('summary.open', 2)
        ->assertJsonPath('summary.unread', 1)
        ->assertJsonPath('summary.closed', 1);
});

it('bulk deletes selected conversations and cascades their messages for authorized admins', function (): void {
    $conversation = LiveChatConversation::query()->create([
        'visitor_token_hash' => hash('sha256', 'bulk-delete-conversation-token'),
        'customer_name' => 'Bulk delete test',
        'status' => 'closed',
    ]);
    $message = $conversation->messages()->create([
        'sender_type' => 'customer',
        'body' => 'Conversation content to delete',
    ]);
    $admin = User::query()->where('email', env('SUPER_ADMIN_EMAIL', 'admin@parspooladaghaei.ir'))->firstOrFail();

    $this->actingAs(User::factory()->create(), 'sanctum')
        ->deleteJson('/api/v1/admin/live-chat/conversations/bulk', ['ids' => [$conversation->id]])
        ->assertForbidden();

    $this->actingAs($admin, 'sanctum')
        ->deleteJson('/api/v1/admin/live-chat/conversations/bulk', ['ids' => [$conversation->id]])
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonPath('data.deleted_count', 1);

    expect(LiveChatConversation::query()->find($conversation->id))->toBeNull()
        ->and($message->newQuery()->find($message->id))->toBeNull();
});

it('requires a name and either a valid email address or phone number to start a conversation', function (): void {
    $this->postJson('/api/v1/live-chat/conversations', [
        'customer_name' => 'Visitor',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['customer_email', 'customer_phone']);

    $this->postJson('/api/v1/live-chat/conversations', [
        'customer_name' => 'Visitor',
        'customer_email' => 'not-an-email',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['customer_email']);

    $this->postJson('/api/v1/live-chat/conversations', [
        'customer_name' => 'Visitor',
        'customer_phone' => 'not-a-phone',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['customer_phone']);
});
