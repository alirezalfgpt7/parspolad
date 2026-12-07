<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class MobileQuickNavController extends Controller
{
    public function show(): JsonResponse
    {
        $setting = Setting::query()
            ->where('group', 'site')
            ->where('key', 'mobile_quick_nav')
            ->first();

        $items = $setting ? json_decode((string) $setting->value, true) : null;

        return response()->json([
            'data' => is_array($items) ? $items : null,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:12'],
            'items.*' => ['array:id,label_fa,label_en,icon,href,is_active,sort_order'],
            'items.*.id' => ['required', 'string', 'max:40', 'distinct'],
            'items.*.label_fa' => ['sometimes', 'nullable', 'string', 'max:60'],
            'items.*.label_en' => ['sometimes', 'nullable', 'string', 'max:60'],
            'items.*.icon' => ['required', 'string', 'max:60'],
            'items.*.href' => ['required', 'string', 'max:2048'],
            'items.*.is_active' => ['required', 'boolean'],
            'items.*.sort_order' => ['required', 'integer', 'between:0,100'],
        ]);

        if (! collect($data['items'])->contains(
            static fn (array $item): bool => (bool) $item['is_active'],
        )) {
            throw ValidationException::withMessages([
                'items' => 'حداقل یک آیتم از منوی فوری باید فعال باشد.',
            ]);
        }

        $items = collect($data['items'])
            ->values()
            ->map(static fn (array $item, int $index): array => [
                ...$item,
                'sort_order' => $index,
            ])
            ->all();

        Setting::query()->updateOrCreate(
            ['key' => 'mobile_quick_nav'],
            [
                'group' => 'site',
                'value' => json_encode(
                    $items,
                    JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES,
                ),
            ],
        );

        return response()->json([
            'ok' => true,
            'data' => $items,
            'message' => 'منوی فوری موبایل با موفقیت ذخیره شد.',
        ]);
    }
}
