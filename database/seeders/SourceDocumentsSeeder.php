<?php

namespace Database\Seeders;

use App\Models\MachineryAsset;
use App\Models\Department;
use App\Models\Page;
use App\Models\TeamMember;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class SourceDocumentsSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('seeders/data/source-documents.json');
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read source document seed data at [{$path}].");
        }

        $data = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);
        $sourcePagesPath = database_path('seeders/data/source-pages.json');
        $sourcePagesContents = file_get_contents($sourcePagesPath);

        if ($sourcePagesContents === false) {
            throw new RuntimeException("Unable to read source page seed data at [{$sourcePagesPath}].");
        }

        $sourcePages = json_decode($sourcePagesContents, true, flags: JSON_THROW_ON_ERROR);

        foreach ($data['machinery'] as $index => $assetData) {
            $sourceKey = sprintf('site-machinery-%02d', $index + 1);
            $asset = MachineryAsset::withTrashed()->where('source_key', $sourceKey)->first();

            if ($asset !== null) {
                continue;
            }

            $asset = new MachineryAsset;
            $asset->source_key = $sourceKey;
            $asset->fill(Arr::only($assetData, (new MachineryAsset)->getFillable()));
            $asset->save();
        }

        $this->seedAboutSourceDocuments($sourcePages);

        $this->seedOrganizationChart($data['organization_chart']);
    }

    private function seedAboutSourceDocuments(array $sourcePages): void
    {
        $page = Page::query()->where('slug', 'about')->first();
        if ($page === null) {
            throw new RuntimeException('The source document appendix requires the seeded [about] page.');
        }

        $changed = false;
        foreach (['fa', 'en'] as $language) {
            $field = "content_{$language}";
            $content = (string) $page->{$field};
            $legacyStart = $sourcePages["about_legacy_start_{$language}"];
            $legacyEnd = $sourcePages["about_legacy_end_{$language}"];
            $startPosition = strpos($content, $legacyStart);
            $endPosition = $startPosition === false
                ? false
                : strpos($content, $legacyEnd, $startPosition);

            if ($startPosition !== false && $endPosition !== false) {
                $content = substr($content, 0, $startPosition)
                    .substr($content, $endPosition + strlen($legacyEnd));
            }

            $marker = $sourcePages["about_appendix_marker_{$language}"];
            if (! str_contains($content, $marker)) {
                $content = rtrim($content).implode('', $sourcePages["about_appendix_{$language}"]);
            }

            if ($content !== (string) $page->{$field}) {
                $page->{$field} = $content;
                $changed = true;
            }
        }

        if ($changed) {
            $page->save();
        }
    }

    private function seedOrganizationChart(array $chart): void
    {
        $hasSourceChart = Department::withTrashed()
            ->where('source_key', 'like', 'source-chart-%')
            ->exists();

        DB::transaction(function () use ($chart, $hasSourceChart): void {
            if (! $hasSourceChart) {
                TeamMember::query()->delete();
                Department::query()->delete();
            }

            $departmentIds = [];
            $newDepartments = [];

            foreach ($chart['departments'] as $departmentData) {
                $department = Department::withTrashed()
                    ->where('source_key', $departmentData['source_key'])
                    ->first();

                if ($department !== null) {
                    $updates = [];
                    foreach (['head_title_fa', 'head_title_en'] as $field) {
                        $legacyField = 'legacy_'.$field;
                        if (
                            isset($departmentData[$legacyField])
                            && $department->{$field} === $departmentData[$legacyField]
                        ) {
                            $updates[$field] = $departmentData[$field];
                        }
                    }

                    $isLegacyRolePlaceholder = isset($departmentData['legacy_head_name_fa'])
                        && $department->head_name_fa === $departmentData['legacy_head_name_fa']
                        && $department->head_name_en === $departmentData['legacy_head_name_en']
                        && $department->head_title_fa === 'سمت مدیریتی؛ نام شخص در سند منبع درج نشده'
                        && $department->head_title_en === 'Management role; no individual name in the source';
                    if ($isLegacyRolePlaceholder) {
                        $updates = array_merge($updates, Arr::only($departmentData, [
                            'head_name_fa',
                            'head_name_en',
                            'head_title_fa',
                            'head_title_en',
                        ]));
                    }

                    if ($updates !== []) {
                        $department->fill($updates);
                        $department->save();
                    }
                }

                if ($department === null) {
                    $department = new Department;
                    $department->fill(Arr::only($departmentData, [
                        'source_key',
                        'name_fa',
                        'name_en',
                        'head_name_fa',
                        'head_name_en',
                        'head_title_fa',
                        'head_title_en',
                        'color',
                        'member_count',
                        'sort_order',
                    ]));
                    $department->save();
                    $newDepartments[$departmentData['source_key']] = $departmentData['parent_key'];
                }

                $departmentIds[$departmentData['source_key']] = $department->id;
            }

            foreach ($newDepartments as $sourceKey => $parentKey) {
                $department = Department::query()->where('source_key', $sourceKey)->firstOrFail();
                if ($parentKey !== null) {
                    if (! isset($departmentIds[$parentKey])) {
                        throw new RuntimeException("Unknown organization-chart parent key [{$parentKey}].");
                    }

                    $department->parent_id = $departmentIds[$parentKey];
                    $department->save();
                }
            }

            foreach (array_merge($chart['members'], $chart['key_people'] ?? []) as $memberData) {
                $existingMember = TeamMember::withTrashed()
                    ->where('source_key', $memberData['source_key'])
                    ->first();

                if ($existingMember !== null) {
                    continue;
                }

                if (! isset($departmentIds[$memberData['department_key']])) {
                    throw new RuntimeException(
                        "Unknown organization-chart department key [{$memberData['department_key']}].",
                    );
                }

                $member = new TeamMember;
                $member->fill(Arr::only($memberData, [
                    'source_key',
                    'name_fa',
                    'name_en',
                    'role_fa',
                    'role_en',
                    'experience_years',
                    'email',
                    'phone',
                    'avatar_url',
                    'sort_order',
                ]));
                $member->department_id = $departmentIds[$memberData['department_key']];
                $member->save();
            }

            foreach ($chart['departments'] as $departmentData) {
                $department = Department::query()
                    ->where('source_key', $departmentData['source_key'])
                    ->firstOrFail();
                $sourceKeySuffix = str_replace('source-chart-', '', $departmentData['source_key']);
                $manager = TeamMember::query()
                    ->where('source_key', 'prior-key-person-'.$sourceKeySuffix)
                    ->where('department_id', $department->id)
                    ->first();

                if (
                    $manager !== null
                    && $department->head_member_id === null
                    && $department->head_name_fa === $departmentData['head_name_fa']
                    && $department->head_name_en === $departmentData['head_name_en']
                    && $department->head_title_fa === $departmentData['head_title_fa']
                    && $department->head_title_en === $departmentData['head_title_en']
                ) {
                    $department->head_member_id = $manager->id;
                    $department->saveQuietly();
                }
            }
        });
    }
}
