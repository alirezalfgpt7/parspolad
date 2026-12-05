<?php

namespace App\Services;

use App\Models\EmailSetting;
use Illuminate\Support\Facades\Mail;

class SmtpEmailService
{
    public function send(string $recipient, string $subject, string $body): void
    {
        $setting = EmailSetting::query()->first();

        abort_unless(
            $setting
                && filled($setting->smtp_host)
                && filled($setting->from_address)
                && filled($setting->from_name),
            422,
            'تنظیمات SMTP و فرستنده ایمیل کامل نشده است.',
        );

        $mailer = Mail::build([
            'transport' => 'smtp',
            'host' => $setting->smtp_host,
            'port' => $setting->smtp_port,
            'username' => filled($setting->smtp_user) ? $setting->smtp_user : null,
            'password' => $setting->smtp_password_encrypted,
            'scheme' => $setting->smtp_port === 465 ? 'smtps' : 'smtp',
            'timeout' => 15,
        ]);
        $configureMessage = static function ($message) use ($recipient, $subject, $setting): void {
            $message->from($setting->from_address, $setting->from_name)
                ->to($recipient)
                ->subject($subject);
        };

        if ($this->isHtmlBody($body)) {
            $mailer->html($body, $configureMessage);

            return;
        }

        $mailer->raw($body, $configureMessage);
    }

    private function isHtmlBody(string $body): bool
    {
        $tags = [
            'html', 'p', 'div', 'table', 'h[1-6]', 'ul', 'ol', 'blockquote', 'br',
            'span', 'strong', 'em', 'a', 'img', 'li', 'hr', 'code', 'u', 'pre',
            'caption', 'dd', 'dl', 'dt', 'sub', 'sup', 'tbody', 'td', 'th', 'thead', 'tr',
        ];

        return preg_match('/<\s*(?:!doctype\s+html|'.implode('|', $tags).')\b/i', $body) === 1;
    }
}
