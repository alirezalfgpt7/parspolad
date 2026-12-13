<?php

namespace Database\Seeders;

use App\Models\Menu;
use App\Models\MenuItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class PortalMenuSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('portal-menus.json')['menus'] as $menuData) {
            $menu = SeederData::upsert(Menu::class, 'key', $menuData);

            foreach ($menuData['items'] as $item) {
                $this->seedMenuItem($menu, $item, null);
            }
        }
    }

    private function seedMenuItem(Menu $menu, array $itemData, ?int $parentId): void
    {
        $attributes = Arr::only($itemData, (new MenuItem)->getFillable());
        unset($attributes['menu_id'], $attributes['parent_id']);

        $item = MenuItem::query()->updateOrCreate(
            [
                'menu_id' => $menu->id,
                'parent_id' => $parentId,
                'title_fa' => $itemData['title_fa'],
                'url' => $itemData['url'],
            ],
            $attributes,
        );

        foreach ($itemData['children'] ?? [] as $child) {
            $this->seedMenuItem($menu, $child, $item->id);
        }
    }
}
