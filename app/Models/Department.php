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
        'chart_position',
        'name_fa',
        'name_en',
        'head_name_fa',
        'head_name_en',
        'head_title_fa',
        'head_title_en',
        'head_member_id',
        'color',
        'member_count',
        'sort_order',
    ];

    protected function casts(): array
    {
        return ['member_count' => 'integer', 'sort_order' => 'integer'];
    }

    protected static function booted(): void
    {
        static::saving(function (Department $department): void {
            if ($department->isDirty('head_member_id') && $department->head_member_id !== null) {
                $member = TeamMember::query()
                    ->where('department_id', $department->id)
                    ->find($department->head_member_id);
                if ($member !== null) {
                    $department->head_name_fa = $member->name_fa;
                    $department->head_name_en = $member->name_en;
                    $department->head_title_fa = $member->role_fa;
                    $department->head_title_en = $member->role_en;
                }
            } elseif ($department->isDirty('head_member_id') && $department->getOriginal('head_member_id') !== null) {
                $department->head_name_fa = 'تخصیص‌نیافته';
                $department->head_name_en = 'Unassigned';
                $department->head_title_fa = 'مدیر واحد';
                $department->head_title_en = 'Department manager';
            }
        });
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

    public function headMember(): BelongsTo
    {
        return $this->belongsTo(TeamMember::class, 'head_member_id');
    }
}
