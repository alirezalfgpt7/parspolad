<?php

namespace Database\Seeders;

use App\Models\CustomNotificationHistory;
use App\Models\NotificationRecipient;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class CustomNotificationHistorySeeder extends Seeder
{
    public function run(): void
    {
        $this->call(NotificationRecipientsSeeder::class);

        $recipients = NotificationRecipient::query()
            ->where('email', 'like', 'recipient%@example.invalid')
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name']);
        if ($recipients->isEmpty()) {
            throw new RuntimeException('Run NotificationRecipientsSeeder before creating custom message history.');
        }

        $topics = [
            [
                'subject' => 'برنامه‌ریزی بازدید فنی',
                'email' => 'برنامه بازدید دوره‌ای تجهیزات برای هفته آینده تنظیم شده است. لطفاً زمان پیشنهادی خود را با واحد فنی هماهنگ کنید.',
                'sms' => 'برنامه بازدید دوره‌ای تجهیزات برای هفته آینده آماده شده است.',
            ],
            [
                'subject' => 'به‌روزرسانی درخواست خدمات',
                'email' => 'درخواست خدمات ثبت‌شده بررسی شده و برای اقدام بعدی به واحد مربوط ارجاع شده است.',
                'sms' => 'درخواست خدمات شما بررسی و برای اقدام بعدی ارجاع شد.',
            ],
            [
                'subject' => 'هماهنگی ارسال تجهیزات',
                'email' => 'زمان‌بندی ارسال تجهیزات با توجه به برنامه پروژه به‌روزرسانی شده است. جزئیات هماهنگی در پنل در دسترس است.',
                'sms' => 'زمان‌بندی ارسال تجهیزات به‌روزرسانی شد؛ جزئیات در پنل قابل مشاهده است.',
            ],
            [
                'subject' => 'یادآوری جلسه هماهنگی',
                'email' => 'جلسه هماهنگی واحدها طبق برنامه برگزار می‌شود. لطفاً موارد مرتبط با پروژه را پیش از جلسه آماده کنید.',
                'sms' => 'یادآوری: جلسه هماهنگی واحدها طبق برنامه برگزار می‌شود.',
            ],
            [
                'subject' => 'وضعیت مستندات پروژه',
                'email' => 'مستندات پروژه به‌روزرسانی شده است. لطفاً نسخه جدید را بررسی و در صورت نیاز بازخورد خود را ثبت کنید.',
                'sms' => 'مستندات پروژه به‌روزرسانی شد؛ لطفاً نسخه جدید را بررسی کنید.',
            ],
            [
                'subject' => 'برنامه سرویس تجهیزات',
                'email' => 'برنامه سرویس تجهیزات برای دوره جاری آماده شده است. هماهنگی‌های لازم از طریق مسئول هر واحد انجام می‌شود.',
                'sms' => 'برنامه سرویس تجهیزات آماده شده است؛ هماهنگی با مسئول واحد انجام شود.',
            ],
            [
                'subject' => 'پیگیری وضعیت سفارش',
                'email' => 'وضعیت سفارش در سامانه به‌روزرسانی شده است. برای دریافت جزئیات، شناسه پیگیری را در پنل جست‌وجو کنید.',
                'sms' => 'وضعیت سفارش به‌روزرسانی شد؛ جزئیات با شناسه پیگیری در پنل موجود است.',
            ],
            [
                'subject' => 'آمادگی برای عملیات میدانی',
                'email' => 'لطفاً پیش از شروع برنامه میدانی، هماهنگی تجهیزات و مدارک موردنیاز را با واحد پشتیبانی نهایی کنید.',
                'sms' => 'لطفاً هماهنگی تجهیزات و مدارک برنامه میدانی را نهایی کنید.',
            ],
            [
                'subject' => 'اطلاع‌رسانی تغییر برنامه',
                'email' => 'برنامه زمان‌بندی فعالیت‌ها به‌روزرسانی شده است. نسخه جدید جایگزین برنامه قبلی در پنل شده است.',
                'sms' => 'برنامه زمان‌بندی فعالیت‌ها به‌روزرسانی شد؛ نسخه جدید در پنل است.',
            ],
            [
                'subject' => 'گزارش هفتگی عملیات',
                'email' => 'گزارش هفتگی عملیات آماده شده است. لطفاً موارد مربوط به واحد خود را بررسی و پیگیری کنید.',
                'sms' => 'گزارش هفتگی عملیات آماده بررسی است.',
            ],
        ];
        $statuses = ['queued', 'queued', 'queued', 'queued', 'queued', 'queued', 'queued', 'failed', 'partially_queued', 'queued'];
        $creatorId = User::query()->orderBy('id')->value('id');
        $activeRecipientCount = $recipients->count();

        DB::transaction(function () use (
            $activeRecipientCount,
            $creatorId,
            $recipients,
            $statuses,
            $topics,
        ): void {
            for ($index = 1; $index <= 50; $index++) {
                $number = str_pad((string) $index, 2, '0', STR_PAD_LEFT);
                $channel = $index % 3 === 0 ? 'sms' : 'email';
                $topic = $topics[($index - 1) % count($topics)];
                $recipientCount = min(($index % 5) + 1, $activeRecipientCount);
                $selectedRecipients = $this->selectRecipients($recipients, $index, $recipientCount);
                $recipientIds = $selectedRecipients->pluck('id')->map(fn ($id): int => (int) $id)->values()->all();
                $recipientNames = $selectedRecipients->pluck('name')->values()->all();
                $reference = "OPS-1405-{$number}";
                $subject = $channel === 'email' ? "{$topic['subject']} - {$reference}" : null;
                $body = $channel === 'email'
                    ? "همکار گرامی،\n{$topic['email']}\nلطفاً پیگیری لازم را از مسیر واحد مربوط انجام دهید.\nشناسه پیگیری: {$reference}"
                    : "همکار گرامی، {$topic['sms']} شناسه پیگیری: {$reference}";
                $createdAt = now()->subDays(($index * 13) % 90)->subHours(($index * 7) % 24);

                CustomNotificationHistory::query()->firstOrCreate(
                    [
                        'channel' => $channel,
                        'subject' => $subject,
                        'body' => $body,
                    ],
                    [
                        'created_by' => $creatorId,
                        'recipient_ids' => $recipientIds,
                        'recipient_names' => $recipientNames,
                        'recipient_count' => count($recipientIds),
                        'status' => $statuses[($index - 1) % count($statuses)],
                        'is_sample' => false,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ],
                );
            }
        });
    }

    /**
     * @param  Collection<int, NotificationRecipient>  $recipients
     * @return Collection<int, NotificationRecipient>
     */
    private function selectRecipients(Collection $recipients, int $index, int $count): Collection
    {
        $selected = collect();
        $recipientTotal = $recipients->count();

        for ($offset = 0; $offset < $count; $offset++) {
            $selected->push($recipients[($index * 7 + $offset) % $recipientTotal]);
        }

        return $selected;
    }
}
