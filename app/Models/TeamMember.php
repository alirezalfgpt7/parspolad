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

    protected static function booted(): void
    {
        static::saved(function (TeamMember $member): void {
            Department::query()
                ->where('head_member_id', $member->id)
                ->where('id', $member->department_id)
                ->update([
                    'head_name_fa' => $member->name_fa,
                    'head_name_en' => $member->name_en,
                    'head_title_fa' => $member->role_fa,
                    'head_title_en' => $member->role_en,
                ]);
        });

        static::updated(function (TeamMember $member): void {
            if ($member->wasChanged('department_id')) {
                self::clearHeadAssignments($member, $member->department_id);
            }
        });

        static::deleting(function (TeamMember $member): void {
            self::clearHeadAssignments($member);
        });
    }

    /**
     * Owning department in the organizational hierarchy.
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    private static function clearHeadAssignments(TeamMember $member, ?int $exceptDepartmentId = null): void
    {
        Department::query()
            ->where('head_member_id', $member->id)
            ->when(
                $exceptDepartmentId !== null,
                fn ($query) => $query->where('id', '!=', $exceptDepartmentId),
            )
            ->get()
            ->each(function (Department $department): void {
                $department->head_member_id = null;
                $department->head_name_fa = 'تخصیص‌نیافته';
                $department->head_name_en = 'Unassigned';
                $department->head_title_fa = 'مدیر واحد';
                $department->head_title_en = 'Department manager';
                $department->save();
            });
    }
}
