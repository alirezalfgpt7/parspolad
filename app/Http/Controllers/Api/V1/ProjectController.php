<?php

namespace App\Http\Controllers\Api\V1;

use App\Exports\ProjectsExport;
use App\Enums\ProjectStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Project\StoreProjectRequest;
use App\Http\Requests\Project\UpdateProjectRequest;
use App\Http\Resources\AdminProjectListResource;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\ProjectCategory;
use App\Services\PrivateMediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Facades\Excel;

class ProjectController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Project::query()->with('category');

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->input('category_id'));
        } elseif ($request->filled('category')) {
            $query->whereHas('category', fn ($category) => $category->where('slug', $request->input('category')));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('year')) {
            $query->where('year', (int) $request->input('year'));
        }
        if ($request->filled('client')) {
            $client = $request->string('client')->toString();
            $query->where(fn ($sub) => $sub
                ->where('client_name_fa', $client)
                ->orWhere('client_name_en', $client));
        }
        if ($request->filled('location')) {
            $location = $request->string('location')->toString();
            $query->where(fn ($sub) => $sub
                ->where('location_fa', $location)
                ->orWhere('location_en', $location));
        }
        if ($request->filled('contract_type')) {
            $contractType = $request->string('contract_type')->toString();
            $query->where(fn ($sub) => $sub
                ->where('contract_type_fa', $contractType)
                ->orWhere('contract_type_en', $contractType));
        }
        if ($request->filled('q')) {
            $search = trim($request->string('q')->toString());
            $query->where(fn ($sub) => $sub
                ->where('title_fa', 'like', "%{$search}%")
                ->orWhere('title_en', 'like', "%{$search}%")
                ->orWhere('client_name_fa', 'like', "%{$search}%")
                ->orWhere('client_name_en', 'like', "%{$search}%")
                ->orWhere('contract_number', 'like', "%{$search}%"));
        }

        $perPage = min(max($request->integer('per_page', 15), 1), 100);

        return ProjectResource::collection(
            $query->orderByDesc('year')->paginate($perPage)->withQueryString(),
        );
    }

    public function filters(): JsonResponse
    {
        return response()->json([
            'data' => [
                'categories' => ProjectCategory::query()
                    ->whereHas('projects')
                    ->orderBy('name_fa')
                    ->get(['id', 'slug', 'name_fa', 'name_en']),
                'years' => Project::query()->select('year')->distinct()->orderByDesc('year')->pluck('year'),
                'clients' => Project::query()
                    ->select('client_name_fa', 'client_name_en')
                    ->where(fn ($query) => $query
                        ->whereNotNull('client_name_fa')
                        ->where('client_name_fa', '<>', '')
                        ->orWhere(fn ($sub) => $sub
                            ->whereNotNull('client_name_en')
                            ->where('client_name_en', '<>', '')))
                    ->distinct()
                    ->orderBy('client_name_fa')
                    ->get(),
                'locations' => Project::query()
                    ->select('location_fa', 'location_en')
                    ->where(fn ($query) => $query
                        ->whereNotNull('location_fa')
                        ->where('location_fa', '<>', '')
                        ->orWhere(fn ($sub) => $sub
                            ->whereNotNull('location_en')
                            ->where('location_en', '<>', '')))
                    ->distinct()
                    ->orderBy('location_fa')
                    ->get(),
                'contract_types' => Project::query()
                    ->select('contract_type_fa', 'contract_type_en')
                    ->where(fn ($query) => $query
                        ->whereNotNull('contract_type_fa')
                        ->where('contract_type_fa', '<>', '')
                        ->orWhere(fn ($sub) => $sub
                            ->whereNotNull('contract_type_en')
                            ->where('contract_type_en', '<>', '')))
                    ->distinct()
                    ->orderBy('contract_type_fa')
                    ->get(),
            ],
        ]);
    }

    public function adminIndex(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'category_id' => ['sometimes', 'nullable', 'integer', Rule::exists('categories', 'id')->where('category_type', 'projects')],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'sort_by' => ['sometimes', 'in:title_fa,title_en,client_name_fa,client_name_en,contract_number,year'],
            'sort_order' => ['sometimes', 'in:asc,desc'],
        ]);
        $query = Project::query()->with('category:id,slug,name_fa,name_en,icon,color');

        if (! empty($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }

        if (($search = trim((string) ($filters['q'] ?? ''))) !== '') {
            $query->where(function ($searchQuery) use ($search): void {
                $searchQuery
                    ->where('title_fa', 'like', "%{$search}%")
                    ->orWhere('title_en', 'like', "%{$search}%")
                    ->orWhere('client_name_fa', 'like', "%{$search}%")
                    ->orWhere('client_name_en', 'like', "%{$search}%")
                    ->orWhere('contract_number', 'like', "%{$search}%")
                    ->orWhereHas('category', fn ($categoryQuery) => $categoryQuery
                        ->where('name_fa', 'like', "%{$search}%")
                        ->orWhere('name_en', 'like', "%{$search}%"));
            });
        }

        $perPage = $filters['per_page'] ?? 10;
        $sortBy = $filters['sort_by'] ?? 'year';
        $sortOrder = $filters['sort_order'] ?? 'desc';

        return AdminProjectListResource::collection(
            $query->orderBy($sortBy, $sortOrder)->orderByDesc('id')->paginate($perPage)->withQueryString(),
        );
    }

    public function adminShow(Project $project): ProjectResource
    {
        return new ProjectResource($project->load(['category', 'images', 'videos', 'documents']));
    }

    public function show(string $slug): JsonResponse
    {
        $project = Project::query()->with(['category', 'images', 'videos', 'documents'])->where('slug', $slug)->firstOrFail();

        return response()->json(new ProjectResource($project));
    }

    public function store(StoreProjectRequest $request, PrivateMediaStorageService $storage): JsonResponse
    {
        $data = $this->protectDocumentUrls($request->validated(), $storage);
        if (blank($data['slug'] ?? null)) {
            $suffix = Str::lower((string) Str::ulid());
            $baseSlug = Str::slug($data['title_en']) ?: 'project';
            $data['slug'] = Str::limit($baseSlug, 160 - strlen($suffix) - 1, '').'-'.$suffix;
        }
        $project = DB::transaction(function () use ($data): Project {
            $project = Project::query()->create(Arr::except($data, ['images', 'videos', 'documents']));
            $this->syncProjectRelations($project, $data);

            return $project;
        });

        return response()->json(new ProjectResource($project->load(['category', 'images', 'videos', 'documents'])), 201);
    }

    public function update(UpdateProjectRequest $request, Project $project, PrivateMediaStorageService $storage): JsonResponse
    {
        $data = $this->protectDocumentUrls($request->validated(), $storage);
        DB::transaction(function () use ($project, $data): void {
            $project->update(Arr::except($data, ['images', 'videos', 'documents']));
            $this->syncProjectRelations($project, $data);
        });

        return response()->json(new ProjectResource($project->fresh(['category', 'images', 'videos', 'documents'])));
    }

    private function protectDocumentUrls(array $data, PrivateMediaStorageService $storage): array
    {
        if (array_key_exists('documents', $data)) {
            foreach ($data['documents'] as &$document) {
                $document['file_url'] = $storage->protectUrl(
                    $document['file_url'],
                    (bool) ($document['requires_auth'] ?? false),
                );
            }
            unset($document);
        }

        return $data;
    }

    private function syncProjectRelations(Project $project, array $data): void
    {
        if (array_key_exists('images', $data)) {
            foreach ($project->images()->get() as $image) {
                $image->delete();
            }
            $project->images()->createMany(array_map(
                fn (string $image, int $index): array => ['image_url' => $image, 'sort_order' => $index],
                array_values($data['images']),
                array_keys(array_values($data['images'])),
            ));
        }

        if (array_key_exists('videos', $data)) {
            foreach ($project->videos()->get() as $video) {
                $video->delete();
            }
            $project->videos()->createMany(array_map(
                fn (string $video, int $index): array => ['video_url' => $video, 'sort_order' => $index],
                array_values($data['videos']),
                array_keys(array_values($data['videos'])),
            ));
        }

        if (array_key_exists('documents', $data)) {
            foreach ($project->documents()->get() as $document) {
                $document->delete();
            }
            $project->documents()->createMany($data['documents']);
        }
    }

    public function destroy(Project $project): JsonResponse
    {
        $this->authorize('delete', $project);
        $project->delete();

        return response()->json(['message' => 'پروژه حذف شد.']);
    }

    public function bulkUpdateStatus(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:projects,id'],
            'status' => ['required', Rule::in(array_map(
                static fn (ProjectStatusEnum $status): string => $status->value,
                ProjectStatusEnum::cases(),
            ))],
        ]);
        $projects = Project::query()->whereIn('id', $data['ids'])->get();
        abort_if($projects->count() !== count($data['ids']), 404);

        foreach ($projects as $project) {
            $this->authorize('update', $project);
        }

        $updated = DB::transaction(function () use ($projects, $data): int {
            foreach ($projects as $project) {
                $project->update(['status' => $data['status']]);
            }

            return $projects->count();
        });

        return response()->json(['updated' => $updated]);
    }

    public function bulkDestroy(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:projects,id'],
        ]);
        $projects = Project::query()->whereIn('id', $data['ids'])->get();
        abort_if($projects->count() !== count($data['ids']), 404);

        foreach ($projects as $project) {
            $this->authorize('delete', $project);
        }

        $deleted = DB::transaction(function () use ($projects): int {
            foreach ($projects as $project) {
                $project->delete();
            }

            return $projects->count();
        });

        return response()->json(['deleted' => $deleted]);
    }

    public function export(Request $request)
    {
        abort_unless($request->user()?->can('reports.export'), 403);

        return Excel::download(new ProjectsExport, 'pars-poolad-projects.xlsx');
    }
}
