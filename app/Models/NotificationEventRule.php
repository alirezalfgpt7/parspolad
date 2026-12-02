<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotificationEventRule extends Model
{
    protected $fillable = [
        'event_key',
        'email_enabled',
        'sms_enabled',
        'email_subject',
        'email_body',
        'sms_body',
        'recipient_ids',
    ];

    protected function casts(): array
    {
        return [
            'email_enabled' => 'boolean',
            'sms_enabled' => 'boolean',
            'recipient_ids' => 'array',
        ];
    }
}
