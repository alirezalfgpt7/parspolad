<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomNotificationHistory extends Model
{
    protected $fillable = [
        'created_by',
        'channel',
        'subject',
        'body',
        'recipient_names',
        'recipient_ids',
        'recipient_count',
        'status',
        'is_sample',
    ];

    protected function casts(): array
    {
        return [
            'created_by' => 'integer',
            'recipient_names' => 'array',
            'recipient_ids' => 'array',
            'recipient_count' => 'integer',
            'is_sample' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
