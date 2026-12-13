<?php

namespace Database\Seeders;

use App\Models\NotificationRecipient;
use App\Models\NotificationRecipientGroup;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class NotificationRecipientsSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(NotificationRecipientGroupsSeeder::class);
        $groupSlugs = ['management', 'sales', 'support', 'technical'];
        $groupIds = NotificationRecipientGroup::query()
            ->whereIn('slug', $groupSlugs)
            ->pluck('id', 'slug')
            ->all();
        if (count($groupIds) !== count($groupSlugs)) {
            throw new RuntimeException('One or more notification recipient groups could not be seeded.');
        }

        DB::transaction(function () use ($groupIds, $groupSlugs): void {
            $firstNames = ['آرمان', 'پرستو', 'بهنام', 'نگار', 'سینا', 'مهسا', 'مهدی', 'الهام', 'پیمان', 'ندا'];
            $lastNames = ['رضایی', 'محمدی', 'کریمی', 'احمدی', 'حسینی'];
            $inactiveContactNumbers = [13, 25, 38, 47];

            for ($index = 0; $index < 50; $index++) {
                $number = $index + 1;
                $email = sprintf('recipient%02d@example.invalid', $number);
                $groupSlug = $groupSlugs[$index % count($groupSlugs)];
                $name = $firstNames[$index % count($firstNames)].' '.$lastNames[intdiv($index, count($firstNames))];

                NotificationRecipient::query()->updateOrCreate(
                    ['email' => $email],
                    [
                        'name' => $name,
                        'phone' => '+1202555'.str_pad((string) (99 + $number), 4, '0', STR_PAD_LEFT),
                        'group_id' => $groupIds[$groupSlug],
                        'is_active' => ! in_array($number, $inactiveContactNumbers, true),
                    ],
                );
            }
        });
    }
}
