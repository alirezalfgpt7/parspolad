<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Models\ProjectCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ProjectCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $data = SeederData::databaseJson('project-catalog.json');

        DB::transaction(function () use ($data): void {
            foreach ($data['categories'] as $categoryData) {
                $category = ProjectCategory::withTrashed()
                    ->firstOrNew(['slug' => $categoryData['slug']]);
                if ($category->exists && $category->trashed()) {
                    $category->restore();
                }

                $category->fill(Arr::only($categoryData, $category->getFillable()));
                $category->save();
            }

            foreach ($data['projects'] as $projectData) {
                $category = ProjectCategory::withTrashed()
                    ->where('slug', $projectData['category_slug'])
                    ->first();

                if ($category === null) {
                    throw new RuntimeException(
                        "Unknown project category [{$projectData['category_slug']}].",
                    );
                }

                if ($category->trashed()) {
                    $category->restore();
                }

                $project = Project::withTrashed()
                    ->where('slug', $projectData['slug'])
                    ->orWhere('contract_number', $projectData['contract_number'])
                    ->first();

                if ($project !== null) {
                    if ($project->trashed()) {
                        $project->restore();
                    }

                    $englishFields = [
                        'title_en' => 'title_fa',
                        'client_name_en' => 'client_name_fa',
                        'location_en' => 'location_fa',
                        'summary_en' => 'summary_fa',
                        'description_en' => 'description_fa',
                    ];
                    $updates = [];
                    foreach ($englishFields as $englishField => $persianField) {
                        if (
                            $project->{$englishField} === $project->{$persianField}
                            && $projectData[$englishField] !== $projectData[$persianField]
                        ) {
                            $updates[$englishField] = $projectData[$englishField];
                        }
                    }
                    if ($updates !== []) {
                        $project->fill($updates);
                        $project->save();
                    }

                    continue;
                }

                $attributes = Arr::only(
                    $projectData,
                    (new Project)->getFillable(),
                );
                $attributes['category_id'] = $category->id;

                Project::query()->create($attributes);
            }
        });
    }
}
