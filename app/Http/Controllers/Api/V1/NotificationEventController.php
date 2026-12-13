<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\NotificationChannelEnum;
use App\Http\Controllers\Controller;
use App\Jobs\SendConfiguredNotificationJob;
use App\Models\CustomNotificationHistory;
use App\Models\EmailSetting;
use App\Models\NotificationEventRule;
use App\Models\NotificationRecipient;
use App\Models\NotificationRecipientGroup;
use App\Models\SmsProviderSetting;
use App\Services\NotificationEventDispatcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class NotificationEventController extends Controller
{
    public function index(Request $request, NotificationEventDispatcher $events): JsonResponse
    {
        $this->ensurePermission($request);

        $email = EmailSetting::query()->first();
        $sms = SmsProviderSetting::query()->first();

        return response()->json([
            'events' => $events->all(),
            'recipients' => NotificationRecipient::query()
                ->with('group:id,name_fa,name_en')
                ->latest()
                ->limit(1000)
                ->get(),
            'groups' => NotificationRecipientGroup::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('name_fa')
                ->get(['id', 'name_fa', 'name_en']),
            'channels' => [
                'email_ready' => filled($email?->smtp_host) && filled($email?->from_address) && filled($email?->from_name),
                'sms_ready' => (bool) ($sms?->enabled && filled($sms?->api_key_encrypted)),
            ],
        ]);
    }

    public function recipients(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $perPage = min(max($request->integer('per_page', 100), 1), 1000);
        $recipients = NotificationRecipient::query()
            ->with('group:id,name_fa,name_en')
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return response()->json(
            [
                'data' => $recipients->items(),
                'meta' => [
                    'current_page' => $recipients->currentPage(),
                    'last_page' => $recipients->lastPage(),
                    'per_page' => $recipients->perPage(),
                    'total' => $recipients->total(),
                ],
                'groups' => NotificationRecipientGroup::query()
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('name_fa')
                    ->get(['id', 'name_fa', 'name_en']),
            ],
        );
    }

    public function history(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $filters = $request->validate([
            'channel' => ['sometimes', Rule::in(['email', 'sms'])],
            'status' => ['sometimes', Rule::in(['queueing', 'queued', 'failed', 'partially_queued'])],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ]);
        $query = CustomNotificationHistory::query();
        if (isset($filters['channel'])) {
            $query->where('channel', $filters['channel']);
        }
        if (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $this->paginatedResponse(
            $query
                ->latest()
                ->paginate($filters['per_page'] ?? 10)
                ->withQueryString(),
        );
    }

    public function destroyHistory(Request $request, CustomNotificationHistory $history): JsonResponse
    {
        $this->ensurePermission($request);
        $history->delete();

        return response()->json(['ok' => true]);
    }

    public function destroyHistories(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:custom_notification_histories,id'],
        ]);

        $deleted = CustomNotificationHistory::query()->whereIn('id', $data['ids'])->delete();

        return response()->json(['ok' => true, 'deleted' => $deleted]);
    }

    public function requeueHistory(Request $request, CustomNotificationHistory $history): JsonResponse
    {
        $this->ensurePermission($request);

        return $this->requeueHistoryRows($request, [$history]);
    }

    public function requeueHistories(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:custom_notification_histories,id'],
        ]);
        $histories = CustomNotificationHistory::query()
            ->whereIn('id', $data['ids'])
            ->get();
        abort_unless($histories->count() === count($data['ids']), 404);

        return $this->requeueHistoryRows($request, $histories->all());
    }

    public function updateEvent(Request $request, string $eventKey, NotificationEventDispatcher $events): JsonResponse
    {
        $this->ensurePermission($request);
        abort_unless(array_key_exists($eventKey, NotificationEventDispatcher::EVENTS), 404);

        $data = $request->validate([
            'email_enabled' => ['required', 'boolean'],
            'sms_enabled' => ['required', 'boolean'],
            'email_subject' => ['nullable', 'string', 'max:255'],
            'email_body' => ['nullable', 'string', 'max:20000'],
            'sms_body' => ['nullable', 'string', 'max:5000'],
            'recipient_ids' => ['present', 'array', 'max:500'],
            'recipient_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('notification_recipients', 'id')->whereNull('deleted_at'),
            ],
        ]);

        if ($data['email_enabled'] && (blank($data['email_subject']) || blank($data['email_body']))) {
            abort(422, 'برای فعال‌کردن ایمیل، موضوع و متن ایمیل را تکمیل کنید.');
        }
        if ($data['sms_enabled'] && blank($data['sms_body'])) {
            abort(422, 'برای فعال‌کردن پیامک، متن پیامک را تکمیل کنید.');
        }

        NotificationEventRule::query()->updateOrCreate(
            ['event_key' => $eventKey],
            $data,
        );

        return response()->json([
            'message' => 'تنظیمات رویداد ذخیره شد.',
            'event' => collect($events->all())->firstWhere('key', $eventKey),
        ]);
    }

    public function storeRecipient(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $recipient = NotificationRecipient::query()->create($this->validateRecipient($request))->load('group:id,name_fa,name_en');

        return response()->json(['data' => $recipient], 201);
    }

    public function updateRecipient(Request $request, NotificationRecipient $recipient): JsonResponse
    {
        $this->ensurePermission($request);
        $recipient->update($this->validateRecipient($request));

        return response()->json(['data' => $recipient->fresh()->load('group:id,name_fa,name_en')]);
    }

    public function destroyRecipient(Request $request, NotificationRecipient $recipient): JsonResponse
    {
        $this->ensurePermission($request);
        DB::transaction(function () use ($recipient): void {
            $recipient->delete();

            NotificationEventRule::query()->each(function (NotificationEventRule $rule) use ($recipient): void {
                $rule->update([
                    'recipient_ids' => array_values(array_filter(
                        $rule->recipient_ids ?? [],
                        static fn ($id): bool => (int) $id !== $recipient->id,
                    )),
                ]);
            });
        });

        return response()->json(['message' => 'مخاطب حذف شد.']);
    }

    public function bulkRecipients(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct', Rule::exists('notification_recipients', 'id')->whereNull('deleted_at')],
            'action' => ['required', Rule::in(['activate', 'deactivate', 'delete'])],
        ]);

        $recipients = NotificationRecipient::query()->whereIn('id', $data['ids']);
        if ($data['action'] === 'delete') {
            DB::transaction(function () use ($data, $recipients): void {
                $recipients->delete();
                $ids = array_map('intval', $data['ids']);
                NotificationEventRule::query()->each(function (NotificationEventRule $rule) use ($ids): void {
                    $rule->update([
                        'recipient_ids' => array_values(array_filter(
                            $rule->recipient_ids ?? [],
                            static fn ($id): bool => ! in_array((int) $id, $ids, true),
                        )),
                    ]);
                });
            });
        } else {
            $recipients->update(['is_active' => $data['action'] === 'activate']);
        }

        return response()->json(['message' => 'عملیات گروهی انجام شد.']);
    }

    public function sendCustom(Request $request): JsonResponse
    {
        $this->ensurePermission($request);
        $data = $request->validate([
            'recipient_ids' => ['required', 'array', 'min:1', 'max:500'],
            'recipient_ids.*' => ['integer', 'distinct', Rule::exists('notification_recipients', 'id')->whereNull('deleted_at')],
            'channel' => ['required', Rule::in(['email', 'sms'])],
            'subject' => ['required_if:channel,email', 'nullable', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $recipients = NotificationRecipient::query()
            ->where('is_active', true)
            ->whereIn('id', $data['recipient_ids'])
            ->get();
        if ($recipients->count() !== count($data['recipient_ids'])) {
            abort(422, 'فهرست مخاطبان شامل مخاطب غیرفعال یا نامعتبر است.');
        }

        $missingAddress = $recipients->contains(
            fn (NotificationRecipient $recipient): bool => blank($recipient->{$data['channel']}),
        );
        if ($missingAddress) {
            abort(422, $data['channel'] === 'email'
                ? 'همهٔ مخاطبان انتخاب‌شده آدرس ایمیل فعال ندارند.'
                : 'همهٔ مخاطبان انتخاب‌شده شمارهٔ تماس فعال ندارند.');
        }

        if ($data['channel'] === 'email') {
            $email = EmailSetting::query()->first();
            abort_unless(
                filled($email?->smtp_host) && filled($email?->from_address) && filled($email?->from_name),
                422,
                'پیش از ارسال، تنظیمات ایمیل را در همین بخش تکمیل کنید.',
            );
        } else {
            $sms = SmsProviderSetting::query()->first();
            abort_unless(
                $sms?->enabled && filled($sms->api_key_encrypted),
                422,
                'پیش از ارسال، سرویس پیامک را در تنظیمات فعال و پیکربندی کنید.',
            );
        }

        $channel = $data['channel'] === 'email'
            ? NotificationChannelEnum::EMAIL
            : NotificationChannelEnum::SMS;
        $history = CustomNotificationHistory::query()->create([
            'created_by' => $request->user()->id,
            'channel' => $data['channel'],
            'subject' => $data['channel'] === 'email' ? $data['subject'] : null,
            'body' => $data['body'],
            'recipient_names' => $recipients->pluck('name')->values()->all(),
            'recipient_ids' => $recipients->pluck('id')->map(fn ($id): int => (int) $id)->values()->all(),
            'recipient_count' => $recipients->count(),
            'status' => 'queueing',
        ]);
        $queued = 0;

        try {
            foreach ($recipients as $recipient) {
                SendConfiguredNotificationJob::dispatch(
                    $channel,
                    (string) $recipient->{$data['channel']},
                    (string) ($data['subject'] ?? ''),
                    $data['body'],
                );
                $queued++;
            }
        } catch (\Throwable $error) {
            $history->update(['status' => $queued === 0 ? 'failed' : 'partially_queued']);
            throw $error;
        }

        $history->update(['status' => 'queued']);

        return response()->json([
            'message' => 'ارسال‌ها در صف قرار گرفتند.',
            'queued' => $recipients->count(),
            'channel' => $data['channel'],
        ], 202);
    }

    /**
     * @param  list<CustomNotificationHistory>  $histories
     */
    private function requeueHistoryRows(Request $request, array $histories): JsonResponse
    {
        $prepared = [];

        foreach ($histories as $history) {
            abort_if($history->is_sample, 422, 'ارسال مجدد برای رکوردهای نمونه مجاز نیست.');
            abort_if($history->status === 'queueing', 422, 'این پیام هنوز در حال قرارگیری در صف است.');

            $recipientIds = array_values(array_unique(array_map('intval', $history->recipient_ids ?? [])));
            abort_if($recipientIds === [], 422, 'اطلاعات مخاطبان این سابقه برای ارسال مجدد موجود نیست.');

            $recipientsById = NotificationRecipient::query()
                ->where('is_active', true)
                ->whereIn('id', $recipientIds)
                ->get()
                ->keyBy('id');
            abort_unless($recipientsById->count() === count($recipientIds), 422, 'برخی از مخاطبان حذف یا غیرفعال شده‌اند.');

            $recipients = collect($recipientIds)->map(
                fn (int $id): NotificationRecipient => $recipientsById->get($id),
            );
            $missingAddress = $recipients->contains(
                fn (NotificationRecipient $recipient): bool => blank($recipient->{$history->channel}),
            );
            abort_if(
                $missingAddress,
                422,
                $history->channel === 'email'
                    ? 'برخی از مخاطبان ایمیل فعالی ندارند.'
                    : 'برخی از مخاطبان شمارهٔ تماس فعالی ندارند.',
            );

            $prepared[] = [
                'source' => $history,
                'recipients' => $recipients,
            ];
        }

        foreach (collect($prepared)->pluck('source')->pluck('channel')->unique() as $channel) {
            if ($channel === 'email') {
                $email = EmailSetting::query()->first();
                abort_unless(
                    filled($email?->smtp_host) && filled($email?->from_address) && filled($email?->from_name),
                    422,
                    'پیش از ارسال مجدد، تنظیمات ایمیل را تکمیل کنید.',
                );
            } else {
                $sms = SmsProviderSetting::query()->first();
                abort_unless(
                    $sms?->enabled && filled($sms->api_key_encrypted),
                    422,
                    'پیش از ارسال مجدد، سرویس پیامک را فعال و پیکربندی کنید.',
                );
            }
        }

        $queued = 0;
        $historyIds = [];
        foreach ($prepared as $item) {
            /** @var CustomNotificationHistory $source */
            $source = $item['source'];
            /** @var \Illuminate\Support\Collection<int, NotificationRecipient> $recipients */
            $recipients = $item['recipients'];
            $channel = $source->channel === 'email'
                ? NotificationChannelEnum::EMAIL
                : NotificationChannelEnum::SMS;
            $history = CustomNotificationHistory::query()->create([
                'created_by' => $request->user()->id,
                'channel' => $source->channel,
                'subject' => $source->subject,
                'body' => $source->body,
                'recipient_names' => $recipients->pluck('name')->values()->all(),
                'recipient_ids' => $recipients->pluck('id')->map(fn ($id): int => (int) $id)->values()->all(),
                'recipient_count' => $recipients->count(),
                'status' => 'queueing',
            ]);
            $queuedForHistory = 0;

            try {
                foreach ($recipients as $recipient) {
                    SendConfiguredNotificationJob::dispatch(
                        $channel,
                        (string) $recipient->{$source->channel},
                        (string) ($source->subject ?? ''),
                        $source->body,
                    );
                    $queuedForHistory++;
                }
            } catch (\Throwable $error) {
                $history->update(['status' => $queuedForHistory === 0 ? 'failed' : 'partially_queued']);
                throw $error;
            }

            $history->update(['status' => 'queued']);
            $queued += $queuedForHistory;
            $historyIds[] = $history->id;
        }

        return response()->json(['queued' => $queued, 'history_ids' => $historyIds], 202);
    }

    private function validateRecipient(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+()\\-\\s.]+$/'],
            'group_id' => [
                'nullable',
                'integer',
                Rule::exists('notification_recipient_groups', 'id')->where('is_active', true),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (blank($data['email'] ?? null) && blank($data['phone'] ?? null)) {
            abort(422, 'برای هر مخاطب دست‌کم یک ایمیل یا شمارهٔ تماس وارد کنید.');
        }

        $data['email'] = filled($data['email'] ?? null) ? trim($data['email']) : null;
        $data['phone'] = filled($data['phone'] ?? null) ? trim($data['phone']) : null;

        return $data;
    }

    private function ensurePermission(Request $request): void
    {
        abort_unless($request->user()?->can('settings.manage'), 403);
    }
}
