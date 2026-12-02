<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotificationRecipientGroup extends Model
{
    protected $fillable = ['slug', 'name_fa', 'name_en', 'sort_order', 'is_active'];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
