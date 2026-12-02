<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotificationRecipient extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'email', 'phone', 'group_id', 'is_active'];

    public function group(): BelongsTo
    {
        return $this->belongsTo(NotificationRecipientGroup::class, 'group_id');
    }

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }
}
