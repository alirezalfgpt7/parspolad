<?php

namespace App\Jobs;

use App\Enums\NotificationChannelEnum;
use App\Services\SmsDispatcherService;
use App\Services\SmtpEmailService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendConfiguredNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public readonly NotificationChannelEnum $channel,
        public readonly string $recipient,
        public readonly string $subject,
        public readonly string $body,
    ) {}

    public function handle(SmsDispatcherService $sms, SmtpEmailService $email): void
    {
        if ($this->channel === NotificationChannelEnum::EMAIL) {
            $email->send($this->recipient, $this->subject, $this->body);

            return;
        }

        if ($this->channel === NotificationChannelEnum::SMS) {
            $result = $sms->send($this->recipient, $this->body);
            if (! ($result['sent'] ?? false)) {
                throw new \RuntimeException('ارسال پیامک توسط سرویس‌دهنده تأیید نشد.');
            }
        }
    }
}
