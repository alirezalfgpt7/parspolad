<?php

use App\Models\Department;
use Database\Seeders\DatabaseSeeder;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('manages organization units and members with a validated ordered hierarchy', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()->json('token');
    $root = Department::query()->whereNull('parent_id')->firstOrFail();

    $parent = $this->withToken($token)->postJson('/api/v1/admin/departments', [
        'parent_id' => $root->id,
        'name_fa' => 'واحد آزمایشی',
        'name_en' => 'Test Unit',
        'head_name_fa' => 'مدیر آزمایشی',
        'head_name_en' => 'Test Manager',
        'head_title_fa' => 'مدیر',
        'head_title_en' => 'Manager',
        'color' => '#123456',
        'member_count' => 1,
        'sort_order' => 20,
    ])->assertCreated()->json('data');

    $child = $this->withToken($token)->postJson('/api/v1/admin/departments', [
        'parent_id' => $parent['id'],
        'name_fa' => 'زیرواحد آزمایشی',
        'name_en' => 'Test Subunit',
        'head_name_fa' => 'مسئول آزمایشی',
        'head_name_en' => 'Test Lead',
        'head_title_fa' => 'مسئول',
        'head_title_en' => 'Lead',
        'sort_order' => 30,
    ])->assertCreated()->json('data');

    $this->withToken($token)->putJson("/api/v1/admin/departments/{$parent['id']}", [
        'parent_id' => $child['id'],
    ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');

    $firstMember = $this->withToken($token)->postJson('/api/v1/admin/team', [
        'department_id' => $child['id'],
        'name_fa' => 'کارمند اول',
        'name_en' => 'First Employee',
        'role_fa' => 'کارشناس',
        'role_en' => 'Specialist',
        'avatar_url' => '/storage/team/manager.webp',
        'sort_order' => 10,
    ])->assertCreated()->json('data');

    $secondMember = $this->withToken($token)->postJson('/api/v1/admin/team', [
        'department_id' => $child['id'],
        'name_fa' => 'کارمند دوم',
        'name_en' => 'Second Employee',
        'role_fa' => 'مهندس',
        'role_en' => 'Engineer',
        'sort_order' => 20,
    ])->assertCreated()->json('data');

    $this->withToken($token)->putJson("/api/v1/admin/departments/{$parent['id']}", [
        'head_member_id' => $firstMember['id'],
    ])->assertUnprocessable()->assertJsonValidationErrors('head_member_id');

    $this->withToken($token)->putJson("/api/v1/admin/departments/{$child['id']}", [
        'head_member_id' => $firstMember['id'],
    ])->assertOk()
        ->assertJsonPath('data.head_member_id', $firstMember['id'])
        ->assertJsonPath('data.head_name_fa', 'کارمند اول')
        ->assertJsonPath('data.head_title_fa', 'کارشناس');

    $this->withToken($token)->putJson("/api/v1/admin/team/{$firstMember['id']}", [
        'name_fa' => 'کارمند اول به‌روزشده',
        'role_fa' => 'کارشناس ارشد',
    ])->assertOk()
        ->assertJsonPath('data.name_fa', 'کارمند اول به‌روزشده')
        ->assertJsonPath('data.role_fa', 'کارشناس ارشد');

    $this->assertDatabaseHas('departments', [
        'id' => $child['id'],
        'head_member_id' => $firstMember['id'],
        'head_name_fa' => 'کارمند اول به‌روزشده',
        'head_title_fa' => 'کارشناس ارشد',
    ]);

    $this->withToken($token)->putJson("/api/v1/admin/team/{$firstMember['id']}", [
        'department_id' => $parent['id'],
    ])->assertOk();

    $this->assertDatabaseHas('departments', [
        'id' => $child['id'],
        'head_member_id' => null,
        'head_name_fa' => 'تخصیص‌نیافته',
    ]);

    $publicDepartments = $this->getJson('/api/v1/departments')
        ->assertOk()->json('data.departments');
    $departmentIds = collect($publicDepartments)->pluck('id')->all();
    expect(array_search($parent['id'], $departmentIds, true))
        ->toBeLessThan(array_search($child['id'], $departmentIds, true));

    $publicTeam = $this->getJson('/api/v1/departments')
        ->assertOk()->json('data.team');
    $memberIds = collect($publicTeam)->pluck('id')->all();
    expect(array_search($firstMember['id'], $memberIds, true))
        ->toBeLessThan(array_search($secondMember['id'], $memberIds, true))
        ->and(collect($publicTeam)->firstWhere('id', $firstMember['id'])['avatar_url'])
        ->toBe('/storage/team/manager.webp');
});

it('creates assistant positions only as direct branches under executive management', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()->json('token');
    $ceo = Department::query()->where('source_key', 'source-chart-ceo')->firstOrFail();
    $root = Department::query()->whereNull('parent_id')->firstOrFail();

    $assistant = $this->withToken($token)->postJson('/api/v1/admin/departments', [
        'parent_id' => $ceo->id,
        'chart_position' => 'ceo_assistant',
        'name_fa' => 'دستیار جدید مدیرعامل',
        'name_en' => 'New CEO Assistant',
        'head_name_fa' => 'تخصیص‌نیافته',
        'head_name_en' => 'Unassigned',
        'head_title_fa' => 'دستیار مدیرعامل',
        'head_title_en' => 'CEO Assistant',
        'sort_order' => 50,
    ])->assertCreated()
        ->assertJsonPath('data.chart_position', 'ceo_assistant')
        ->json('data');

    $this->withToken($token)->putJson("/api/v1/admin/departments/{$assistant['id']}", [
        'parent_id' => $root->id,
    ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');

    $this->withToken($token)->postJson('/api/v1/admin/departments', [
        'parent_id' => $root->id,
        'chart_position' => 'ceo_assistant',
        'name_fa' => 'دستیار نامعتبر',
        'name_en' => 'Invalid Assistant',
        'head_name_fa' => 'تخصیص‌نیافته',
        'head_name_en' => 'Unassigned',
        'head_title_fa' => 'دستیار مدیرعامل',
        'head_title_en' => 'CEO Assistant',
    ])->assertUnprocessable()->assertJsonValidationErrors('chart_position');

    $this->withToken($token)->postJson('/api/v1/admin/departments', [
        'parent_id' => $assistant['id'],
        'chart_position' => 'department',
        'name_fa' => 'زیرمجموعهٔ نامعتبر',
        'name_en' => 'Invalid Child',
        'head_name_fa' => 'تخصیص‌نیافته',
        'head_name_en' => 'Unassigned',
        'head_title_fa' => 'مدیر واحد',
        'head_title_en' => 'Department Manager',
    ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');
});

it('preserves team members without a department when their department is deleted', function (): void {
    $token = $this->postJson('/api/v1/auth/login', loginPayloadWithCaptcha($this))
        ->assertOk()->json('token');
    $root = Department::query()->whereNull('parent_id')->firstOrFail();
    $department = $this->withToken($token)->postJson('/api/v1/admin/departments', [
        'parent_id' => $root->id,
        'name_fa' => 'واحد قابل حذف',
        'name_en' => 'Deletable Unit',
        'head_name_fa' => 'تخصیص‌نیافته',
        'head_name_en' => 'Unassigned',
        'head_title_fa' => 'مدیر واحد',
        'head_title_en' => 'Department manager',
    ])->assertCreated()->json('data');
    $member = $this->withToken($token)->postJson('/api/v1/admin/team', [
        'department_id' => $department['id'],
        'name_fa' => 'کارمند محفوظ',
        'name_en' => 'Preserved Employee',
        'role_fa' => 'کارشناس',
        'role_en' => 'Specialist',
    ])->assertCreated()->json('data');
    $this->withToken($token)->putJson("/api/v1/admin/departments/{$department['id']}", [
        'head_member_id' => $member['id'],
    ])->assertOk();

    $this->withToken($token)->deleteJson("/api/v1/admin/departments/{$department['id']}")
        ->assertOk()
        ->assertJsonPath('ok', true);

    $this->assertSoftDeleted('departments', ['id' => $department['id']]);
    $this->assertDatabaseHas('departments', [
        'id' => $department['id'],
        'head_member_id' => null,
        'head_name_fa' => 'تخصیص‌نیافته',
    ]);
    $this->assertDatabaseHas('team_members', [
        'id' => $member['id'],
        'department_id' => null,
        'deleted_at' => null,
    ]);

    $this->withToken($token)->putJson("/api/v1/admin/team/{$member['id']}", [
        'name_fa' => 'کارمند محفوظ و ویرایش‌شده',
    ])->assertOk()
        ->assertJsonPath('data.name_fa', 'کارمند محفوظ و ویرایش‌شده')
        ->assertJsonPath('data.department_id', null);

    $publicTeam = $this->getJson('/api/v1/departments')->assertOk()->json('data.team');
    expect(collect($publicTeam)->firstWhere('id', $member['id']))
        ->toMatchArray(['department_id' => null, 'name_fa' => 'کارمند محفوظ و ویرایش‌شده']);
});
