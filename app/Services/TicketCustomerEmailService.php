<?php

namespace App\Services;

use App\Enums\NotificationChannelEnum;
use App\Jobs\SendConfiguredNotificationJob;
use App\Models\ContactMessage;
use App\Models\EmailSetting;
use Illuminate\Support\Facades\Log;

class TicketCustomerEmailService
{
    public function sendSubmissionConfirmation(ContactMessage $ticket): bool
    {
        return $this->queueEmail(
            $ticket,
            'درخواست شما ثبت شد - '.$ticket->tracking_number,
            "سلام {$ticket->name}،\n\nدرخواست شما با موضوع «{$ticket->subject}» ثبت شد.\nشمارهٔ پیگیری: {$ticket->tracking_number}\n\nبرای مشاهدهٔ گفتگو یا ارسال پاسخ، شمارهٔ پیگیری را به همراه ایمیل و شمارهٔ تماس ثبت‌شده در بخش پیگیری تیکت وارد کنید.",
        );
    }

    public function sendCustomerReplyReceipt(ContactMessage $ticket, string $reply): bool
    {
        return $this->queueEmail(
            $ticket,
            'پاسخ شما ثبت شد - '.$ticket->tracking_number,
            "سلام {$ticket->name}،\n\nپاسخ شما برای درخواست «{$ticket->subject}» ثبت شد.\nشمارهٔ پیگیری: {$ticket->tracking_number}\n\nمتن پاسخ:\n{$reply}",
        );
    }

    public function sendStaffReply(ContactMessage $ticket, string $reply): bool
    {
        return $this->queueEmail(
            $ticket,
            'پاسخ به درخواست شما - '.$ticket->tracking_number,
            "سلام {$ticket->name}،\n\nبرای درخواست «{$ticket->subject}» پاسخ تازه‌ای ثبت شده است.\nشمارهٔ پیگیری: {$ticket->tracking_number}\n\nمتن پاسخ:\n{$reply}\n\nبرای ادامهٔ گفتگو از بخش پیگیری تیکت استفاده کنید.",
        );
    }

    private function queueEmail(ContactMessage $ticket, string $subject, string $body): bool
    {
        $setting = EmailSetting::query()->first();
        if (! $setting
            || blank($setting->smtp_host)
            || blank($setting->from_address)
            || blank($setting->from_name)) {
            Log::warning('Customer ticket email was not queued because SMTP settings are incomplete.', [
                'tracking_number' => $ticket->tracking_number,
            ]);

            return false;
        }

        SendConfiguredNotificationJob::dispatch(
            NotificationChannelEnum::EMAIL,
            $ticket->email,
            $subject,
            $body,
        );

        return true;
    }
}
