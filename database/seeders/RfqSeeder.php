<?php

namespace Database\Seeders;

use App\Models\ContactMessage;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RfqSeeder extends Seeder
{
    public function run(): void
    {
        $firstNames = ['آرمان', 'پرستو', 'بهنام', 'نگار', 'سینا', 'مهسا', 'مهدی', 'الهام', 'پیمان', 'ندا'];
        $lastNames = ['رضایی', 'محمدی', 'کریمی', 'احمدی', 'حسینی', 'مرادی'];
        $companies = ['پارس‌تجهیز آریا', 'توسعه انرژی سپهر', 'مهندسی راهکار نوین', 'صنایع فنی البرز', 'گروه صنعتی کوهستان'];
        $items = [
            ['name' => 'شیر دروازه‌ای صنعتی', 'specification' => 'سایز ۴ اینچ، کلاس فشاری ۱۵۰۰، بدنه فولادی'],
            ['name' => 'شیر توپی سرچاهی', 'specification' => 'سایز ۳ اینچ، فشار کاری ۱۰٬۰۰۰ PSI، اتصال فلنجی'],
            ['name' => 'مجموعه سرچاهی', 'specification' => 'متناسب با شرایط سرویس و مدارک فنی پروژه'],
            ['name' => 'تجهیزات کنترلی درون‌چاهی', 'specification' => 'با ارائه دیتاشیت و گواهی‌های کیفی مرتبط'],
            ['name' => 'قطعات و اتصالات خطوط فرایندی', 'specification' => 'با اعلام زمان ساخت و شرایط تحویل'],
        ];
        $ticketStatuses = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'];
        $priorities = ['normal', 'high', 'urgent', 'low', 'normal'];
        $assigneeId = User::query()
            ->whereHas('roles', fn ($query) => $query->where('name', 'super_admin'))
            ->orderBy('id')
            ->value('id');

        DB::transaction(function () use (
            $assigneeId,
            $companies,
            $firstNames,
            $items,
            $lastNames,
            $priorities,
            $ticketStatuses,
        ): void {
            for ($index = 1; $index <= 30; $index++) {
                $number = str_pad((string) $index, 2, '0', STR_PAD_LEFT);
                $trackingNumber = sprintf('PPA-RFQ%05d', $index);
                $item = $items[($index - 1) % count($items)];
                $company = $companies[($index - 1) % count($companies)];
                $ticketStatus = $ticketStatuses[($index - 1) % count($ticketStatuses)];
                $priority = $priorities[($index - 1) % count($priorities)];
                $contactStatus = match ($ticketStatus) {
                    'open' => 'new',
                    'in_progress' => 'reviewed',
                    default => 'replied',
                };
                $subject = "استعلام قیمت {$item['name']} - RFQ-{$number}";
                $message = "لطفاً قیمت، زمان ساخت و شرایط تحویل {$item['name']} را برای مشخصات زیر اعلام کنید:\n{$item['specification']}\nتعداد موردنیاز: ".(5 + ($index % 20)).' دستگاه';
                $createdAt = now()->subDays(($index * 7) % 120)->subHours(($index * 5) % 24);
                $name = $firstNames[($index - 1) % count($firstNames)].' '.$lastNames[intdiv($index - 1, count($firstNames)) % count($lastNames)];

                $ticket = ContactMessage::withTrashed()->firstOrCreate(
                    ['tracking_number' => $trackingNumber],
                    [
                        'name' => $name,
                        'email' => "rfq{$number}@example.invalid",
                        'phone' => '+1202555'.str_pad((string) (99 + $index), 4, '0', STR_PAD_LEFT),
                        'company' => $company,
                        'subject' => $subject,
                        'message' => $message,
                        'type' => 'rfq',
                        'status' => $contactStatus,
                        'ticket_status' => $ticketStatus,
                        'priority' => $priority,
                        'assignee_id' => $assigneeId,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ],
                );
                if ($ticket->trashed()) {
                    continue;
                }

                $ticket->ticketMessages()->firstOrCreate(
                    [
                        'author_type' => 'customer',
                        'body' => $message,
                    ],
                    [
                        'author_name' => $name,
                        'is_internal' => false,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ],
                );
                $ticket->ticketHistory()->firstOrCreate(
                    ['action' => 'opened'],
                    [
                        'user_id' => null,
                        'new_value' => ['status' => 'open', 'priority' => 'normal'],
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ],
                );

                if ($ticketStatus !== 'open') {
                    $ticket->ticketHistory()->firstOrCreate(
                        ['action' => 'ticket_status_changed'],
                        [
                            'user_id' => $assigneeId,
                            'old_value' => ['ticket_status' => 'open'],
                            'new_value' => ['ticket_status' => $ticketStatus],
                            'created_at' => $createdAt->copy()->addMinutes(15),
                            'updated_at' => $createdAt->copy()->addMinutes(15),
                        ],
                    );
                }

                if ($priority !== 'normal') {
                    $ticket->ticketHistory()->firstOrCreate(
                        ['action' => 'priority_changed'],
                        [
                            'user_id' => $assigneeId,
                            'old_value' => ['priority' => 'normal'],
                            'new_value' => ['priority' => $priority],
                            'created_at' => $createdAt->copy()->addMinutes(20),
                            'updated_at' => $createdAt->copy()->addMinutes(20),
                        ],
                    );
                }

                if (in_array($ticketStatus, ['waiting_customer', 'resolved', 'closed'], true)) {
                    $reply = "درخواست شما بررسی شد. تیم مربوطه اطلاعات تکمیلی و زمان‌بندی را برای پیگیری در اختیار شما قرار داده است. شماره پیگیری: {$trackingNumber}";
                    $ticket->ticketMessages()->firstOrCreate(
                        [
                            'author_type' => 'staff',
                            'body' => $reply,
                        ],
                        [
                            'user_id' => $assigneeId,
                            'author_name' => 'کارشناس استعلام',
                            'is_internal' => false,
                            'created_at' => $createdAt->copy()->addHours(2),
                            'updated_at' => $createdAt->copy()->addHours(2),
                        ],
                    );
                }
            }
        });
    }
}
