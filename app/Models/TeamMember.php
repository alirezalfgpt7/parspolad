<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Represents a key manager, specialist, or role position belonging to a Department.
 */
class TeamMember extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'source_key',
        'department_id',
        'name_fa',
        'name_en',
        'role_fa',
        'role_en',
        'experience_years',
        'email',
        'phone',
        'avatar_url',
        'sort_order',
    ];

    protected function casts(): array
    {
        return ['experience_years' => 'integer', 'sort_order' => 'integer'];
    }

    /**
     * Owning department in the organizational hierarchy.
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }
}
