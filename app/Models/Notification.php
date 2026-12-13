<?php

namespace App\Models;

use App\Enums\NotificationChannelEnum;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notification extends Model
{
    protected $fillable = ['user_id', 'title_fa', 'title_en', 'body_fa', 'body_en', 'channel', 'is_read'];

    protected function casts(): array
    {
        return [
            'channel' => NotificationChannelEnum::class,
            'is_read' => 'boolean',
        ];
    }

    public function scopeVisibleTo(Builder $query, int $userId): Builder
    {
        return $query
            ->where(fn (Builder $visible): Builder => $visible
                ->whereNull('user_id')
                ->orWhere('user_id', $userId))
            ->whereNotExists(fn ($dismissals) => $dismissals
                ->selectRaw('1')
                ->from('notification_dismissals')
                ->whereColumn('notification_dismissals.notification_id', 'notifications.id')
                ->where('notification_dismissals.user_id', $userId));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
