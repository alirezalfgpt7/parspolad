<?php

use App\Models\ContactMessage;
use App\Models\TicketMessage;
use App\Models\User;
use App\Services\TicketService;
use Spatie\Permission\Models\Permission;

function messageBulkAdmin(): User
{
    $user = User::factory()->create();
    $permissions = collect(['messages.manage', 'messages.view'])->map(
        fn (string $name) => Permission::query()->firstOrCreate(['name' => $name, 'guard_name' => 'web']),
    );
    $user->givePermissionTo($permissions);

    return $user;
}

function createMessageForBulkTest(string $type = 'contact'): ContactMessage
{
    return ContactMessage::query()->create([
        'name' => 'Bulk test customer',
        'email' => 'bulk@example.invalid',
        'phone' => '+12025550100',
        'company' => 'Fictional Industries',
        'subject' => 'Bulk operation test',
        'message' => 'Synthetic message for a focused bulk-operation test.',
        'type' => $type,
        'status' => 'new',
    ]);
}

it('filters message types and bulk-updates message and RFQ statuses safely', function (): void {
    $user = messageBulkAdmin();
    $contact = createMessageForBulkTest();
    $rfq = app(TicketService::class)->open([
        'name' => 'RFQ test customer',
        'email' => 'rfq-bulk@example.invalid',
        'phone' => '+12025550101',
        'company' => 'Fictional Industries',
        'subject' => 'Synthetic RFQ',
        'message' => 'Synthetic RFQ details for a focused test.',
        'type' => 'rfq',
        'status' => 'new',
    ]);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/admin/messages?type=rfq')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.type', 'rfq');

    $this->patchJson('/api/v1/admin/messages/bulk', [
        'ids' => [$contact->id, $rfq->id],
        'status' => 'reviewed',
    ])->assertOk()->assertJsonPath('updated', 2);

    expect($contact->fresh()->status->value)->toBe('reviewed')
        ->and($rfq->fresh()->status->value)->toBe('reviewed');

    $this->patchJson('/api/v1/admin/messages/bulk', [
        'ids' => [$rfq->id],
        'ticket_status' => 'in_progress',
        'priority' => 'high',
    ])->assertOk()->assertJsonPath('updated', 1);

    expect($rfq->fresh()->ticket_status)->toBe('in_progress')
        ->and($rfq->fresh()->priority)->toBe('high')
        ->and($rfq->ticketHistory()->count())->toBe(3);

    $this->patchJson('/api/v1/admin/messages/bulk', [
        'ids' => [$contact->id],
        'ticket_status' => 'closed',
    ])->assertUnprocessable();

    expect($contact->fresh()->status->value)->toBe('reviewed')
        ->and($contact->fresh()->ticket_status)->toBeNull();
});

it('soft-deletes selected messages while preserving RFQ thread records', function (): void {
    $user = messageBulkAdmin();
    $contact = createMessageForBulkTest();
    $rfq = app(TicketService::class)->open([
        'name' => 'RFQ deletion test customer',
        'email' => 'rfq-delete@example.invalid',
        'phone' => '+12025550102',
        'company' => 'Fictional Industries',
        'subject' => 'Synthetic RFQ for deletion',
        'message' => 'Thread data must remain attached after soft deletion.',
        'type' => 'rfq',
        'status' => 'new',
    ]);

    $this->actingAs($user, 'sanctum')
        ->deleteJson('/api/v1/admin/messages/bulk', ['ids' => [$contact->id, $rfq->id]])
        ->assertOk()
        ->assertJsonPath('deleted', 2);

    expect(ContactMessage::withTrashed()->findOrFail($contact->id)->trashed())->toBeTrue()
        ->and(ContactMessage::withTrashed()->findOrFail($rfq->id)->trashed())->toBeTrue()
        ->and(TicketMessage::query()->where('contact_message_id', $rfq->id)->count())->toBe(1);
});
