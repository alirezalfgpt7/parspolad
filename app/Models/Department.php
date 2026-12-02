<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Represents a node in the company organizational hierarchy.
 * Supports arbitrary tree depth via self-referencing parent_id and soft deletion.
 */
class Department extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'source_key',
        'parent_id',
        'name_fa',
        'name_en',
        'head_name_fa',
        'head_name_en',
        'head_title_fa',
        'head_title_en',
        'color',
        'member_count',
        'sort_order',
    ];

    protected function casts(): array
    {
        return ['member_count' => 'integer', 'sort_order' => 'integer'];
    }

    /**
     * Direct parent department (null for root/board nodes).
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'parent_id');
    }

    /**
     * Ordered child departments directly reporting to this unit.
     */
    public function children(): HasMany
    {
        return $this->hasMany(Department::class, 'parent_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    /**
     * Ordered personnel/role entries assigned to this department.
     */
    public function members(): HasMany
    {
        return $this->hasMany(TeamMember::class)
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
