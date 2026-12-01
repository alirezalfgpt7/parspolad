<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProductRecordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('pages.manage') ?? false;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $required = $creating ? 'required' : 'sometimes|required';

        return [
            'slug' => [
                'sometimes',
                'nullable',
                'string',
                'max:120',
                Rule::unique('products', 'slug')->ignore($this->route('product')?->id),
            ],
            'name_fa' => [$required, 'string', 'max:255'],
            'name_en' => [$required, 'string', 'max:255'],
            'category_id' => ['sometimes', 'nullable', 'integer', Rule::exists('categories', 'id')->where('category_type', 'products')],
            'category_fa' => [$required, 'string', 'max:255'],
            'category_en' => [$required, 'string', 'max:255'],
            'model_code' => [$required, 'string', 'max:80'],
            'pressure_rating' => ['sometimes', 'nullable', 'string', 'max:60'],
            'standard' => [$required, 'string', 'max:120'],
            'summary_fa' => [$required, 'string', 'max:10000'],
            'summary_en' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'specs' => ['sometimes', 'nullable', 'array'],
            'specs_en' => ['sometimes', 'nullable', 'array'],
            'image_url' => [$required, 'string', 'max:255'],
            'catalog_url' => ['sometimes', 'nullable', 'string', 'max:255'],
            'images' => ['sometimes', 'array', 'max:30'],
            'images.*' => ['required', 'string', 'max:500', 'distinct'],
            'videos' => ['sometimes', 'array', 'max:10'],
            'videos.*' => ['required', 'string', 'max:500', 'distinct'],
            'documents' => ['sometimes', 'array', 'max:30'],
            'documents.*.title_fa' => ['required', 'string', 'max:255'],
            'documents.*.title_en' => ['required', 'string', 'max:255'],
            'documents.*.file_url' => ['required', 'string', 'max:500'],
            'documents.*.file_type' => ['sometimes', 'string', 'max:20'],
            'documents.*.requires_auth' => ['sometimes', 'boolean'],
        ];
    }
}
