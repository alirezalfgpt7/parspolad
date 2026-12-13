<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\License\StoreLicenseRequest;
use App\Http\Resources\AdminLicenseListResource;
use App\Http\Resources\LicenseResource;
use App\Models\License;
use App\Services\PrivateDownloadUrl;
use App\Services\PrivateMediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class LicenseController extends Controller
{
    public function index(Request $request, PrivateDownloadUrl $downloadUrls): AnonymousResourceCollection
    {
        $perPage = min(max($request->integer('per_page', 8), 1), 100);
        $licenses = License::query()->orderBy('id')->paginate($perPage)->withQueryString();
        $resolvedUrls = $downloadUrls->resolveMany(
            $licenses->getCollection()->map(fn (License $license): array => [
                'url' => $license->document_url,
                'requires_auth' => (bool) $license->requires_auth,
            ]),
            $request,
        );
        $licenses->getCollection()->each(
            fn (License $license, int $index) => $license->setAttribute('resolved_document_url', $resolvedUrls[$index] ?? null),
        );

        return LicenseResource::collection($licenses);
    }

    public function adminIndex(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'sort_by' => ['sometimes', 'in:code,title_fa,title_en,issuer_fa,issuer_en,issue_date,category'],
            'sort_dir' => ['sometimes', 'in:asc,desc'],
        ]);
        $query = License::query();
        $search = trim((string) ($filters['q'] ?? ''));
        if ($search !== '') {
            $query->where(fn ($sub) => $sub
                ->where('code', 'like', "%{$search}%")
                ->orWhere('title_fa', 'like', "%{$search}%")
                ->orWhere('title_en', 'like', "%{$search}%")
                ->orWhere('issuer_fa', 'like', "%{$search}%")
                ->orWhere('issuer_en', 'like', "%{$search}%"));
        }

        return AdminLicenseListResource::collection(
            $query
                ->orderBy($filters['sort_by'] ?? 'issue_date', $filters['sort_dir'] ?? 'desc')
                ->orderByDesc('id')
                ->paginate((int) ($filters['per_page'] ?? 10))
                ->withQueryString(),
        );
    }

    public function adminShow(License $license): LicenseResource
    {
        return new LicenseResource($license);
    }

    public function store(StoreLicenseRequest $request, PrivateMediaStorageService $storage): JsonResponse
    {
        $data = $request->validated();
        if (array_key_exists('document_url', $data)) {
            $data['document_url'] = $storage->protectUrl($data['document_url'], (bool) ($data['requires_auth'] ?? false));
        }
        $license = License::query()->create($data);

        return response()->json(new LicenseResource($license), 201);
    }

    public function update(StoreLicenseRequest $request, License $license, PrivateMediaStorageService $storage): JsonResponse
    {
        $data = $request->validated();
        $requiresAuth = (bool) ($data['requires_auth'] ?? $license->requires_auth);
        $documentUrl = array_key_exists('document_url', $data) ? $data['document_url'] : $license->document_url;
        if (array_key_exists('document_url', $data) || array_key_exists('requires_auth', $data)) {
            $data['document_url'] = $storage->protectUrl($documentUrl, $requiresAuth);
        }
        $license->update($data);

        return response()->json(new LicenseResource($license));
    }

    public function destroy(License $license): JsonResponse
    {
        $this->authorize('manage', License::class);
        $license->delete();

        return response()->json(['message' => 'گواهینامه حذف شد.']);
    }

    public function bulkDestroy(Request $request): JsonResponse
    {
        $this->authorize('manage', License::class);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:licenses,id'],
        ]);
        $licenses = License::query()->whereIn('id', $data['ids'])->get();
        abort_if($licenses->count() !== count($data['ids']), 404);

        $deleted = DB::transaction(function () use ($licenses): int {
            foreach ($licenses as $license) {
                $license->delete();
            }

            return $licenses->count();
        });

        return response()->json(['deleted' => $deleted]);
    }
}
