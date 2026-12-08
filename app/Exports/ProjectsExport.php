<?php

namespace App\Exports;

use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class ProjectsExport implements FromQuery, WithHeadings, WithMapping
{
    public function query(): Builder
    {
        return Project::query()->with('category')->orderByDesc('year');
    }

    public function headings(): array
    {
        return ['ID', 'عنوان پروژه', 'دسته‌بندی', 'کارفرما', 'شماره قرارداد', 'سال', 'وضعیت', 'موقعیت'];
    }

    public function map($project): array
    {
        return [
            $project->id,
            $project->title_fa,
            $project->category?->name_fa ?? '',
            $project->client_name_fa,
            $project->contract_number,
            $project->year,
            $project->status->labelFa(),
            $project->location_fa,
        ];
    }
}
