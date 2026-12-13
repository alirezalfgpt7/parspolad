<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRecordRequest;
use App\Http\Resources\AdminProductListResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Services\PrivateMediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    public function adminIndex(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'sort_by' => ['sometimes', Rule::in(['name_fa', 'name_en', 'category_fa', 'category_en', 'model_code', 'id'])],
            'sort_order' => ['sometimes', Rule::in(['asc', 'desc'])],
        ]);
        $query = Product::query()->with('category');

        if (($search = trim((string) ($filters['q'] ?? ''))) !== '') {
            $query->where(fn ($sub) => $sub
                ->where('name_fa', 'like', "%{$search}%")
                ->orWhere('name_en', 'like', "%{$search}%")
                ->orWhere('category_fa', 'like', "%{$search}%")
                ->orWhere('category_en', 'like', "%{$search}%")
                ->orWhereHas('category', fn ($category) => $category
                    ->where('name_fa', 'like', "%{$search}%")
                    ->orWhere('name_en', 'like', "%{$search}%"))
                ->orWhere('model_code', 'like', "%{$search}%"));
        }

        return AdminProductListResource::collection(
            $query->orderBy($filters['sort_by'] ?? 'id', $filters['sort_order'] ?? 'asc')
                ->paginate($filters['per_page'] ?? 10)
                ->withQueryString(),
        );
    }

    public function adminShow(Product $product): ProductResource
    {
        return new ProductResource($product->load(['category', 'images', 'videos', 'documents']));
    }

    public function store(ProductRecordRequest $request, PrivateMediaStorageService $storage): JsonResponse
    {
        $data = $this->protectDocumentUrls($this->applyCategory($request->validated()), $storage);
        if (blank($data['slug'] ?? null)) {
            $suffix = Str::lower((string) Str::ulid());
            $baseSlug = Str::slug($data['name_en']) ?: 'product';
            $data['slug'] = Str::limit($baseSlug, 120 - strlen($suffix) - 1, '').'-'.$suffix;
        }

        $product = DB::transaction(function () use ($data): Product {
            $product = Product::query()->create(Arr::except($data, ['images', 'videos', 'documents']));
            $this->syncMediaRelations($product, $data);

            return $product;
        });

        return response()->json([
            'data' => new ProductResource($product->load(['category', 'images', 'videos', 'documents'])),
        ], 201);
    }

    public function update(ProductRecordRequest $request, Product $product, PrivateMediaStorageService $storage): JsonResponse
    {
        $data = $this->protectDocumentUrls($this->applyCategory($request->validated()), $storage);

        DB::transaction(function () use ($product, $data): void {
            $product->update(Arr::except($data, ['images', 'videos', 'documents']));
            $this->syncMediaRelations($product, $data);
        });

        return response()->json([
            'data' => new ProductResource($product->fresh(['category', 'images', 'videos', 'documents'])),
        ]);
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

    private function applyCategory(array $data): array
    {
        if (isset($data['category_id'])) {
            $category = ProductCategory::query()->findOrFail($data['category_id']);
            $data['category_fa'] = $category->name_fa;
            $data['category_en'] = $category->name_en;
        } elseif (isset($data['category_fa'], $data['category_en'])) {
            $category = ProductCategory::query()
                ->where('name_fa', $data['category_fa'])
                ->where('name_en', $data['category_en'])
                ->first();
            $data['category_id'] = $category?->id;
        }

        return $data;
    }

    private function syncMediaRelations(Product $product, array $data): void
    {
        if (array_key_exists('images', $data)) {
            foreach ($product->images()->get() as $image) {
                $image->delete();
            }
            $product->images()->createMany(array_map(
                fn (string $image, int $index): array => ['image_url' => $image, 'sort_order' => $index],
                array_values($data['images']),
                array_keys(array_values($data['images'])),
            ));
        }

        if (array_key_exists('videos', $data)) {
            foreach ($product->videos()->get() as $video) {
                $video->delete();
            }
            $product->videos()->createMany(array_map(
                fn (string $video, int $index): array => ['video_url' => $video, 'sort_order' => $index],
                array_values($data['videos']),
                array_keys(array_values($data['videos'])),
            ));
        }

        if (array_key_exists('documents', $data)) {
            foreach ($product->documents()->get() as $document) {
                $document->delete();
            }
            $product->documents()->createMany(array_map(
                fn (array $document, int $index): array => [
                    ...$document,
                    'file_type' => $document['file_type'] ?? 'pdf',
                    'requires_auth' => $document['requires_auth'] ?? false,
                    'sort_order' => $index,
                ],
                array_values($data['documents']),
                array_keys(array_values($data['documents'])),
            ));
        }
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return response()->json(['message' => 'محصول حذف شد.']);
    }

    public function bulkDestroy(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:products,id'],
        ]);
        $products = Product::query()->whereIn('id', $data['ids'])->get();
        abort_if($products->count() !== count($data['ids']), 404);

        $deleted = DB::transaction(function () use ($products): int {
            foreach ($products as $product) {
                $product->delete();
            }

            return $products->count();
        });

        return response()->json(['deleted' => $deleted]);
    }
}
