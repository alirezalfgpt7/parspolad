<?php

namespace App\Http\Resources;

use App\Services\PrivateDownloadUrl;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdminRequest = $request->is('api/v1/admin/*');
        $resolvedDocumentUrls = [];
        if ($this->resource->relationLoaded('documents') && ! $isAdminRequest) {
            $documents = $this->resource->getRelation('documents')->values();
            $resolvedDocumentUrls = app(PrivateDownloadUrl::class)->resolveMany(
                $documents->map(fn ($document): array => [
                    'url' => $document->file_url,
                    'requires_auth' => (bool) $document->requires_auth,
                ]),
                $request,
            );
        }

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name_fa' => $this->name_fa,
            'name_en' => $this->name_en,
            'category_id' => $this->category_id,
            'category_fa' => $this->category?->name_fa ?? $this->category_fa,
            'category_en' => $this->category?->name_en ?? $this->category_en,
            'model_code' => $this->model_code,
            'pressure_rating' => $this->pressure_rating,
            'standard' => $this->standard,
            'summary_fa' => $this->summary_fa,
            'summary_en' => $this->summary_en,
            'specs' => $this->specs ?? [],
            'specs_en' => $this->specs_en ?? [],
            'image_url' => $this->image_url,
            'catalog_url' => $this->catalog_url,
            'images' => $this->whenLoaded('images', fn () => $this->images->pluck('image_url')->values()),
            'videos' => $this->whenLoaded('videos', fn () => $this->videos->pluck('video_url')->values()),
            'documents' => $this->whenLoaded(
                'documents',
                fn () => $this->documents->values()->map(fn ($document, int $index): array => [
                    'id' => $document->id,
                    'title_fa' => $document->title_fa,
                    'title_en' => $document->title_en,
                    'file_url' => $request->is('api/v1/admin/*')
                        ? $document->file_url
                        : ($resolvedDocumentUrls[$index] ?? null),
                    'file_type' => $document->file_type,
                    'requires_auth' => (bool) $document->requires_auth,
                ]),
            ),
        ];
    }
}
