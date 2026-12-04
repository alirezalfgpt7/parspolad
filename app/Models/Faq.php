<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Faq extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'question_fa',
        'question_en',
        'answer_fa',
        'answer_en',
        'color',
        'sort_order',
        'is_active',
        'show_in_live_chat',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
            'show_in_live_chat' => 'boolean',
        ];
    }
}
