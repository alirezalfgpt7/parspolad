<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminProductListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name_fa' => $this->name_fa,
            'name_en' => $this->name_en,
            'category_fa' => $this->category?->name_fa ?? $this->category_fa,
            'category_en' => $this->category?->name_en ?? $this->category_en,
            'model_code' => $this->model_code,
            'image_url' => $this->image_url,
            'catalog_url' => $this->catalog_url,
        ];
    }
}
