<?php

namespace App\Services;

use App\Enums\NotificationChannelEnum;
use App\Jobs\SendConfiguredNotificationJob;
use App\Models\EmailSetting;
use App\Models\NotificationEventRule;
use App\Models\NotificationRecipient;
use App\Models\SmsProviderSetting;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Log;

class NotificationEventDispatcher
{
    /**
     * @var array<string, array{label_fa: string, description_fa: string, variables: list<string>}>
     */
    public const EVENTS = [
        'user_login' => [
            'label_fa' => 'ورود موفق کاربر',
            'description_fa' => 'پس از ورود موفق و صدور توکن کاربر.',
            'variables' => ['name', 'email', 'phone'],
        ],
        'user_registered' => [
            'label_fa' => 'ثبت‌نام کاربر',
            'description_fa' => 'پس از ایجاد حساب کاربری جدید.',
            'variables' => ['name', 'email', 'phone'],
        ],
        'contact_request_received' => [
            'label_fa' => 'دریافت پیام یا درخواست',
            'description_fa' => 'پس از ثبت فرم تماس، استعلام یا تیکت.',
            'variables' => ['name', 'email', 'phone', 'subject', 'message', 'type', 'tracking_number'],
        ],
        'contact_reply_received' => [
            'label_fa' => 'دریافت پاسخ مشتری',
            'description_fa' => 'پس از ثبت پاسخ تازه توسط مشتری در درخواست پیگیری‌شونده.',
            'variables' => ['name', 'email', 'phone', 'subject', 'message', 'type', 'tracking_number'],
        ],
        'article_comment_received' => [
            'label_fa' => 'دریافت دیدگاه تازه',
            'description_fa' => 'پس از ثبت دیدگاه تازه برای مقاله و پیش از بررسی مدیر.',
            'variables' => ['author_name', 'article_title', 'article_slug', 'comment_id'],
        ],
        'live_chat_started' => [
            'label_fa' => 'شروع گفت‌وگوی آنلاین',
            'description_fa' => 'هنگام ایجاد گفت‌وگوی تازه در پشتیبانی آنلاین.',
            'variables' => ['name', 'conversation_id'],
        ],
        'live_chat_message_received' => [
            'label_fa' => 'پیام تازه در گفت‌وگوی آنلاین',
            'description_fa' => 'پس از ارسال پیام جدید توسط بازدیدکننده.',
            'variables' => ['name', 'conversation_id', 'message'],
        ],
    ];

    /**
     * @return list<array{key: string, label_fa: string, description_fa: string, variables: list<string>, rule: array<string, mixed>}>
     */
    public function all(): array
    {
        $rules = NotificationEventRule::query()->get()->keyBy('event_key');

        return collect(self::EVENTS)->map(function (array $event, string $key) use ($rules): array {
            $rule = $rules->get($key);

            return [
                'key' => $key,
                ...$event,
                'rule' => [
                    'email_enabled' => $rule?->email_enabled ?? false,
                    'sms_enabled' => $rule?->sms_enabled ?? false,
                    'email_subject' => $rule?->email_subject ?? '',
                    'email_body' => $rule?->email_body ?? '',
                    'sms_body' => $rule?->sms_body ?? '',
                    'recipient_ids' => $rule?->recipient_ids ?? [],
                ],
            ];
        })->values()->all();
    }

    /**
     * @param  array<string, scalar|null>  $context
     */
    public function dispatch(string $eventKey, array $context): void
    {
        $rule = NotificationEventRule::query()
            ->where('event_key', $eventKey)
            ->first();

        if (! $rule || (! $rule->email_enabled && ! $rule->sms_enabled)) {
            return;
        }

        $recipientIds = $rule->recipient_ids ?? [];
        if ($recipientIds === []) {
            return;
        }

        $recipients = NotificationRecipient::query()
            ->where('is_active', true)
            ->whereIn('id', $recipientIds)
            ->get();
        $email = EmailSetting::query()->first();
        $sms = SmsProviderSetting::query()->first();
        $emailReady = filled($email?->smtp_host) && filled($email?->from_address) && filled($email?->from_name);
        $smsReady = (bool) ($sms?->enabled && filled($sms?->api_key_encrypted));

        if ($rule->email_enabled && ! $emailReady) {
            Log::warning('Configured event email skipped because SMTP settings are incomplete.', ['event_key' => $eventKey]);
        }
        if ($rule->sms_enabled && ! $smsReady) {
            Log::warning('Configured event SMS skipped because the SMS provider is not ready.', ['event_key' => $eventKey]);
        }

        foreach ($recipients as $recipient) {
            $values = Arr::map($context, static fn ($value): string => is_scalar($value) ? (string) $value : '');
            $values += ['name' => '', 'email' => '', 'phone' => '', 'subject' => '', 'message' => '', 'type' => '', 'conversation_id' => ''];

            if ($rule->email_enabled && $emailReady && filled($recipient->email)) {
                SendConfiguredNotificationJob::dispatch(
                    NotificationChannelEnum::EMAIL,
                    $recipient->email,
                    $this->render($rule->email_subject ?? '', $values),
                    $this->render($rule->email_body ?? '', $values),
                );
            }

            if ($rule->sms_enabled && $smsReady && filled($recipient->phone)) {
                SendConfiguredNotificationJob::dispatch(
                    NotificationChannelEnum::SMS,
                    $recipient->phone,
                    '',
                    $this->render($rule->sms_body ?? '', $values),
                );
            }
        }
    }

    /**
     * @param  array<string, string>  $context
     */
    private function render(string $template, array $context): string
    {
        $replacements = [];
        foreach ($context as $key => $value) {
            $replacements['{'.$key.'}'] = $value;
        }

        return strtr($template, $replacements);
    }
}
