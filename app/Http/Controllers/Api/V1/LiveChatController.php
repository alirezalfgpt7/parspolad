<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\LiveChatConversation;
use App\Models\LiveChatMessage;
use App\Services\InAppNotificationService;
use App\Services\NotificationEventDispatcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LiveChatController extends Controller
{
    private const MESSAGE_PAGE_SIZE = 100;

    public function start(
        Request $request,
        NotificationEventDispatcher $notifications,
        InAppNotificationService $inAppNotifications,
    ): JsonResponse {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'min:1', 'max:120'],
            'customer_email' => ['required_without:customer_phone', 'nullable', 'email:rfc', 'max:254'],
            'customer_phone' => ['required_without:customer_email', 'nullable', 'string', 'max:32', 'regex:/^\+?[0-9\s().-]{7,24}$/'],
        ]);
        $data['customer_name'] = trim($data['customer_name']);
        $data['customer_email'] = isset($data['customer_email']) ? trim($data['customer_email']) : null;
        $data['customer_phone'] = isset($data['customer_phone']) ? trim($data['customer_phone']) : null;
        $visitorToken = Str::random(64);

        $conversation = DB::transaction(function () use ($data, $visitorToken): LiveChatConversation {
            $conversation = LiveChatConversation::query()->create([
                'visitor_token_hash' => hash('sha256', $visitorToken),
                'customer_name' => $data['customer_name'],
                'customer_email' => $data['customer_email'],
                'customer_phone' => $data['customer_phone'],
                'status' => 'open',
                'last_message_at' => now(),
            ]);

            $conversation->messages()->create([
                'sender_type' => 'system',
                'body' => 'سلام! به پشتیبانی آنلاین پارس پولاد خوش آمدید. پیام خود را بنویسید تا کارشناسان ما پاسخ دهند.',
            ]);

            return $conversation;
        });
        $notifications->dispatch('live_chat_started', [
            'name' => $conversation->customer_name,
            'conversation_id' => $conversation->id,
        ]);
        $inAppNotifications->notifyUsersWithPermissions(
            eventKey: 'live_chat_started',
            permissions: ['messages.view', 'messages.manage'],
            titleFa: 'گفتگوی آنلاین جدید',
            titleEn: 'New live chat',
            bodyFa: "گفتگوی تازه‌ای از {$conversation->customer_name} آغاز شد (شناسه {$conversation->id}).",
            bodyEn: "A new conversation was started by {$conversation->customer_name} (ID {$conversation->id}).",
        );

        return response()->json([
            'data' => [
                'conversation' => $this->conversationData($conversation),
                'visitor_token' => $visitorToken,
                ...$this->messagePage($conversation),
            ],
        ], 201)->header('Cache-Control', 'no-store, private');
    }

    public function visitorMessages(Request $request, LiveChatConversation $conversation): JsonResponse
    {
        $this->authorizeVisitor($request, $conversation);
        $filters = $request->validate([
            'before_id' => ['required_with:before_created_at', 'integer', 'min:1'],
            'before_created_at' => ['required_with:before_id', 'date'],
        ]);
        if (! isset($filters['before_id'])) {
            $conversation->forceFill(['unread_by_customer' => 0])->save();
        }

        return response()->json([
            'data' => [
                'conversation' => $this->conversationData($conversation),
                ...$this->messagePage(
                    $conversation,
                    $filters['before_created_at'] ?? null,
                    $filters['before_id'] ?? null,
                ),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function visitorReply(
        Request $request,
        LiveChatConversation $conversation,
        NotificationEventDispatcher $notifications,
        InAppNotificationService $inAppNotifications,
    ): JsonResponse {
        $this->authorizeVisitor($request, $conversation);
        abort_if($conversation->status === 'closed', 409, 'این گفتگو بسته شده است.');

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);
        $body = trim($data['body']);
        abort_if($body === '', 422, 'متن پیام نمی‌تواند خالی باشد.');

        $message = DB::transaction(function () use ($conversation, $body): LiveChatMessage {
            $message = $conversation->messages()->create([
                'sender_type' => 'customer',
                'body' => $body,
            ]);
            $conversation->increment('unread_by_admin');
            $conversation->update(['last_message_at' => $message->created_at]);

            return $message;
        });
        $notifications->dispatch('live_chat_message_received', [
            'name' => $conversation->customer_name,
            'conversation_id' => $conversation->id,
            'message' => $message->body,
        ]);
        $inAppNotifications->notifyUsersWithPermissions(
            eventKey: 'live_chat_message_received',
            permissions: ['messages.view', 'messages.manage'],
            titleFa: 'پیام تازه در گفتگوی آنلاین',
            titleEn: 'New live chat message',
            bodyFa: "{$conversation->customer_name}: {$message->body}",
            bodyEn: "{$conversation->customer_name}: {$message->body}",
        );

        return response()->json(['data' => $this->messageData($message)], 201)
            ->header('Cache-Control', 'no-store, private');
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['sometimes', 'in:open,closed,all'],
            'unread' => ['sometimes', 'boolean'],
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
        ]);
        $status = $filters['status'] ?? 'open';

        $conversations = LiveChatConversation::query()
            ->with('latestMessage')
            ->when($status !== 'all', fn ($query) => $query->where('status', $status))
            ->when((bool) ($filters['unread'] ?? false), fn ($query) => $query
                ->where('status', 'open')
                ->where('unread_by_admin', '>', 0))
            ->when(trim((string) ($filters['q'] ?? '')) !== '', function ($query) use ($filters): void {
                $search = '%'.trim((string) $filters['q']).'%';
                $query->where(function ($nested) use ($search): void {
                    $nested->where('customer_name', 'like', $search)
                        ->orWhere('customer_email', 'like', $search)
                        ->orWhere('customer_phone', 'like', $search);
                });
            })
            ->orderByDesc('last_message_at')
            ->limit(100)
            ->get()
            ->map(fn (LiveChatConversation $conversation): array => $this->conversationData($conversation));

        $summary = LiveChatConversation::query()
            ->selectRaw("SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_count")
            ->selectRaw("SUM(CASE WHEN status = 'open' AND unread_by_admin > 0 THEN 1 ELSE 0 END) AS unread_count")
            ->selectRaw("SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_count")
            ->first();

        return response()->json([
            'data' => $conversations,
            'summary' => [
                'open' => (int) ($summary->open_count ?? 0),
                'unread' => (int) ($summary->unread_count ?? 0),
                'closed' => (int) ($summary->closed_count ?? 0),
            ],
        ])
            ->header('Cache-Control', 'no-store, private');
    }

    public function bulkDestroy(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'min:1'],
        ]);

        $deletedCount = DB::transaction(
            fn (): int => LiveChatConversation::query()->whereIn('id', $data['ids'])->delete(),
        );

        return response()->json(['data' => ['deleted_count' => $deletedCount]])
            ->header('Cache-Control', 'no-store, private');
    }

    public function adminMessages(Request $request, LiveChatConversation $conversation): JsonResponse
    {
        $filters = $request->validate([
            'before_id' => ['required_with:before_created_at', 'integer', 'min:1'],
            'before_created_at' => ['required_with:before_id', 'date'],
        ]);
        if (! isset($filters['before_id'])) {
            $conversation->update(['unread_by_admin' => 0]);
        }

        return response()->json([
            'data' => [
                'conversation' => $this->conversationData($conversation),
                ...$this->messagePage(
                    $conversation,
                    $filters['before_created_at'] ?? null,
                    $filters['before_id'] ?? null,
                ),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    /**
     * @return array{
     *     messages: list<array<string, mixed>>,
     *     messages_meta: array{has_more: bool, before_id: int|null, before_created_at: string|null}
     * }
     */
    private function messagePage(
        LiveChatConversation $conversation,
        ?string $beforeCreatedAt = null,
        ?int $beforeId = null,
    ): array {
        $query = $conversation->messages()->with('sender:id,name');
        if ($beforeCreatedAt !== null && $beforeId !== null) {
            $cursorCreatedAt = Carbon::parse($beforeCreatedAt)->setTimezone(config('app.timezone'));
            $query->where(fn ($cursor) => $cursor
                ->where('created_at', '<', $cursorCreatedAt)
                ->orWhere(fn ($sameTimestamp) => $sameTimestamp
                    ->where('created_at', $cursorCreatedAt)
                    ->where('id', '<', $beforeId)));
        }

        $page = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::MESSAGE_PAGE_SIZE + 1)
            ->get();
        $hasMore = $page->count() > self::MESSAGE_PAGE_SIZE;
        $messages = $page->take(self::MESSAGE_PAGE_SIZE)->reverse()->values();

        return [
            'messages' => $messages
                ->map(fn (LiveChatMessage $message): array => $this->messageData($message))
                ->all(),
            'messages_meta' => [
                'has_more' => $hasMore,
                'before_id' => $hasMore ? $messages->first()?->id : null,
                'before_created_at' => $hasMore ? $messages->first()?->created_at?->toISOString() : null,
            ],
        ];
    }

    public function adminReply(Request $request, LiveChatConversation $conversation): JsonResponse
    {
        abort_if($conversation->status === 'closed', 409, 'برای پاسخ‌گویی ابتدا گفتگو را باز کنید.');
        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);
        $body = trim($data['body']);
        abort_if($body === '', 422, 'متن پیام نمی‌تواند خالی باشد.');

        $message = DB::transaction(function () use ($conversation, $body, $request): LiveChatMessage {
            $message = $conversation->messages()->create([
                'sender_id' => $request->user()->id,
                'sender_type' => 'agent',
                'body' => $body,
            ]);
            $conversation->increment('unread_by_customer');
            $conversation->update(['last_message_at' => $message->created_at]);

            return $message;
        });

        return response()->json(['data' => $this->messageData($message)], 201)
            ->header('Cache-Control', 'no-store, private');
    }

    public function updateStatus(Request $request, LiveChatConversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:open,closed'],
        ]);

        $conversation->update([
            'status' => $data['status'],
            'closed_at' => $data['status'] === 'closed' ? now() : null,
        ]);

        return response()->json(['data' => $this->conversationData($conversation->load('latestMessage'))])
            ->header('Cache-Control', 'no-store, private');
    }

    private function authorizeVisitor(Request $request, LiveChatConversation $conversation): void
    {
        $token = $request->header('X-Chat-Token');
        abort_unless(
            is_string($token)
                && preg_match('/\A[A-Za-z0-9]{64}\z/', $token) === 1
                && hash_equals($conversation->visitor_token_hash, hash('sha256', $token)),
            404,
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function conversationData(LiveChatConversation $conversation): array
    {
        return [
            'id' => $conversation->id,
            'customer_name' => $conversation->customer_name,
            'customer_email' => $conversation->customer_email,
            'customer_phone' => $conversation->customer_phone,
            'status' => $conversation->status,
            'unread_by_admin' => $conversation->unread_by_admin,
            'unread_by_customer' => $conversation->unread_by_customer,
            'last_message' => $conversation->latestMessage?->body,
            'last_message_at' => $conversation->last_message_at,
            'created_at' => $conversation->created_at,
            'closed_at' => $conversation->closed_at,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function messageData(LiveChatMessage $message): array
    {
        return [
            'id' => $message->id,
            'sender_type' => $message->sender_type,
            'sender_name' => $message->sender?->name,
            'body' => $message->body,
            'created_at' => $message->created_at,
        ];
    }
}
