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
     * @var array<string, array{label_fa: string, label_en: string, description_fa: string, description_en: string, variables: list<string>}>
     */
    public const EVENTS = [
        'user_login' => [
            'label_fa' => 'ورود موفق کاربر',
            'label_en' => 'Successful user login',
            'description_fa' => 'پس از ورود موفق و صدور توکن کاربر.',
            'description_en' => 'After a successful login and user token issuance.',
            'variables' => ['name', 'email', 'phone'],
        ],
        'user_registered' => [
            'label_fa' => 'ثبت‌نام کاربر',
            'label_en' => 'User registration',
            'description_fa' => 'پس از ایجاد حساب کاربری جدید.',
            'description_en' => 'After a new user account is created.',
            'variables' => ['name', 'email', 'phone'],
        ],
        'contact_request_received' => [
            'label_fa' => 'دریافت پیام یا درخواست',
            'label_en' => 'New message or request',
            'description_fa' => 'پس از ثبت فرم تماس، استعلام یا تیکت.',
            'description_en' => 'After a contact form, quote request, or ticket is submitted.',
            'variables' => ['name', 'email', 'phone', 'subject', 'message', 'type', 'tracking_number'],
        ],
        'contact_reply_received' => [
            'label_fa' => 'دریافت پاسخ مشتری',
            'label_en' => 'Customer reply received',
            'description_fa' => 'پس از ثبت پاسخ تازه توسط مشتری در درخواست پیگیری‌شونده.',
            'description_en' => 'After a customer submits a reply to a tracked request.',
            'variables' => ['name', 'email', 'phone', 'subject', 'message', 'type', 'tracking_number'],
        ],
        'article_comment_received' => [
            'label_fa' => 'دریافت دیدگاه تازه',
            'label_en' => 'New article comment',
            'description_fa' => 'پس از ثبت دیدگاه تازه برای مقاله و پیش از بررسی مدیر.',
            'description_en' => 'After a new article comment is submitted and before admin review.',
            'variables' => ['author_name', 'article_title', 'article_slug', 'comment_id'],
        ],
        'live_chat_started' => [
            'label_fa' => 'شروع گفت‌وگوی آنلاین',
            'label_en' => 'Live chat started',
            'description_fa' => 'هنگام ایجاد گفت‌وگوی تازه در پشتیبانی آنلاین.',
            'description_en' => 'When a new live support conversation is created.',
            'variables' => ['name', 'conversation_id'],
        ],
        'live_chat_message_received' => [
            'label_fa' => 'پیام تازه در گفت‌وگوی آنلاین',
            'label_en' => 'New live chat message',
            'description_fa' => 'پس از ارسال پیام جدید توسط بازدیدکننده.',
            'description_en' => 'After a visitor sends a new message.',
            'variables' => ['name', 'conversation_id', 'message'],
        ],
    ];

    /**
     * @return list<array{key: string, label_fa: string, label_en: string, description_fa: string, description_en: string, variables: list<string>, rule: array<string, mixed>, default_email_subject: string, default_email_body: string}>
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
                    'email_subject' => filled($rule?->email_subject)
                        ? $rule->email_subject
                        : $this->defaultEmailSubject($event),
                    'email_body' => filled($rule?->email_body)
                        ? $rule->email_body
                        : $this->defaultEmailBody($event),
                    'sms_body' => $rule?->sms_body ?? '',
                    'recipient_ids' => $rule?->recipient_ids ?? [],
                ],
                'default_email_subject' => $this->defaultEmailSubject($event),
                'default_email_body' => $this->defaultEmailBody($event),
            ];
        })->values()->all();
    }

    /**
     * @param  array{label_fa: string, label_en: string, description_fa: string, description_en: string, variables: list<string>}  $event
     */
    private function defaultEmailSubject(array $event): string
    {
        return $event['label_fa'].' | شرکت پارس پولاد آقایی';
    }

    /**
     * @param  array{label_fa: string, label_en: string, description_fa: string, description_en: string, variables: list<string>}  $event
     */
    private function defaultEmailBody(array $event): string
    {
        $labels = [
            'name' => 'نام',
            'email' => 'ایمیل',
            'phone' => 'شماره تماس',
            'subject' => 'موضوع',
            'message' => 'متن پیام',
            'type' => 'نوع درخواست',
            'tracking_number' => 'شماره پیگیری',
            'author_name' => 'نویسنده دیدگاه',
            'article_title' => 'عنوان مقاله',
            'article_slug' => 'شناسه مقاله',
            'comment_id' => 'شناسه دیدگاه',
            'conversation_id' => 'شناسه گفتگو',
        ];
        $rows = '';
        foreach ($event['variables'] as $variable) {
            $label = htmlspecialchars($labels[$variable] ?? $variable, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $rows .= '<tr><td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px">'.$label.'</td><td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px">{'.$variable.'}</td></tr>';
        }

        $title = htmlspecialchars($event['label_fa'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $description = htmlspecialchars($event['description_fa'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        return '<div style="margin:0;padding:24px;background-color:#f1f5f9;font-family:Tahoma,Arial,sans-serif;color:#0f172a;text-align:right">'
            .'<table style="width:100%;max-width:640px;margin:0 auto;border-collapse:collapse;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px">'
            .'<tr><td style="padding:24px 28px;background-color:#0f172a;color:#ffffff;border-radius:12px 12px 0 0">'
            .'<div style="font-size:12px;color:#cbd5e1">شرکت پارس پولاد آقایی · مرکز اعلان‌ها</div>'
            .'<h1 style="margin:12px 0 0;font-size:21px;line-height:1.6;color:#ffffff">'.$title.'</h1>'
            .'</td></tr><tr><td style="padding:24px 28px">'
            .'<p style="margin:0 0 18px;font-size:14px;line-height:1.9;color:#334155">'.$description.'</p>'
            .'<table style="width:100%;border-collapse:collapse;background-color:#f8fafc;border:1px solid #e2e8f0">'.$rows.'</table>'
            .'<p style="margin:20px 0 0;font-size:11px;line-height:1.8;color:#64748b">این پیام به‌صورت خودکار و بر اساس تنظیمات رویداد سامانه ارسال شده است.</p>'
            .'</td></tr></table></div>';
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
        $event = self::EVENTS[$eventKey] ?? null;
        $emailSubject = filled($rule->email_subject)
            ? $rule->email_subject
            : ($event ? $this->defaultEmailSubject($event) : '');
        $emailBody = filled($rule->email_body)
            ? $rule->email_body
            : ($event ? $this->defaultEmailBody($event) : '');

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
                    $this->render($emailSubject, $values),
                    $this->renderEmail($emailBody, $values),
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

    /**
     * @param  array<string, string>  $context
     */
    private function renderEmail(string $template, array $context): string
    {
        $escapedContext = array_map(
            static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            $context,
        );

        return $this->render($template, $escapedContext);
    }
}
