<?php

namespace Database\Seeders;

use App\Models\ContactMessage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ContactMessagesSeeder extends Seeder
{
    public function run(): void
    {
        $firstNames = ['آرمان', 'پرستو', 'بهنام', 'نگار', 'سینا', 'مهسا', 'مهدی', 'الهام', 'پیمان', 'ندا'];
        $lastNames = ['رضایی', 'محمدی', 'کریمی', 'احمدی', 'حسینی', 'مرادی'];
        $companies = ['پارس‌تجهیز آریا', 'توسعه انرژی سپهر', 'مهندسی راهکار نوین', 'صنایع فنی البرز', 'گروه صنعتی کوهستان'];
        $subjects = [
            'درخواست معرفی محصولات',
            'هماهنگی جلسه کارشناسی',
            'پیگیری همکاری صنعتی',
            'درخواست اطلاعات خدمات',
            'هماهنگی بازدید از مجموعه',
            'درخواست ارتباط با واحد فروش',
        ];
        $statuses = ['new', 'reviewed', 'replied'];

        DB::transaction(function () use ($companies, $firstNames, $lastNames, $statuses, $subjects): void {
            for ($index = 1; $index <= 24; $index++) {
                $number = str_pad((string) $index, 2, '0', STR_PAD_LEFT);
                $reference = "MSG-1405-{$number}";
                $subject = $subjects[($index - 1) % count($subjects)]." - {$reference}";
                $message = "برای {$companies[($index - 1) % count($companies)]}، لطفاً دربارهٔ ظرفیت همکاری، مشخصات خدمات مرتبط و زمان مناسب برای گفت‌وگو راهنمایی بفرمایید. شناسه پیگیری: {$reference}";
                $status = $statuses[($index - 1) % count($statuses)];
                $createdAt = now()->subDays(($index * 5) % 60)->subHours(($index * 3) % 24);

                ContactMessage::withTrashed()->firstOrCreate(
                    [
                        'email' => "contact{$number}@example.invalid",
                        'subject' => $subject,
                        'message' => $message,
                    ],
                    [
                        'name' => $firstNames[($index - 1) % count($firstNames)].' '.$lastNames[intdiv($index - 1, count($firstNames)) % count($lastNames)],
                        'phone' => '+1202555'.str_pad((string) (99 + $index), 4, '0', STR_PAD_LEFT),
                        'company' => $companies[($index - 1) % count($companies)],
                        'type' => 'contact',
                        'status' => $status,
                        'admin_note' => $status === 'new' ? null : 'پیگیری در پنل مدیریت ثبت شده است.',
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ],
                );
            }
        });
    }
}
