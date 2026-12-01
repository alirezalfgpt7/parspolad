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
            'category_fa' => $this->category?->name_fa ?? $this->category_fa,
            'model_code' => $this->model_code,
            'image_url' => $this->image_url,
            'catalog_url' => $this->catalog_url,
        ];
    }
}
