<?php

namespace App\Http\Requests\AdminContent;

use App\Models\ContentCategory;
use App\Models\Department;
use App\Models\TeamMember;
use App\Support\AdminContentRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

abstract class AdminContentRecordRequest extends FormRequest
{
    abstract protected function ability(): string;

    protected function ignoreId(): ?int
    {
        return null;
    }

    public function authorize(): bool
    {
        $resource = (string) $this->route('resource');
        $modelClass = AdminContentRegistry::modelClass($resource);

        return $this->user()?->can($this->ability(), [$modelClass, $resource]) ?? false;
    }

    public function rules(): array
    {
        $resource = (string) $this->route('resource');
        $model = new (AdminContentRegistry::modelClass($resource));
        $ignoreId = $this->ignoreId();

        if ($resource === 'faqs') {
            return [
                'question_fa' => [$ignoreId === null ? 'required' : 'sometimes', 'string', 'max:500'],
                'question_en' => ['nullable', 'string', 'max:500'],
                'answer_fa' => [$ignoreId === null ? 'required' : 'sometimes', 'string', 'max:10000'],
                'answer_en' => ['nullable', 'string', 'max:10000'],
                'color' => ['sometimes', 'required', 'regex:/^#[0-9a-fA-F]{6}$/'],
                'sort_order' => ['sometimes', 'integer', 'min:0'],
                'is_active' => ['sometimes', 'boolean'],
                'show_in_live_chat' => ['sometimes', 'boolean'],
            ];
        }

        $columns = collect($model->getConnection()->getSchemaBuilder()->getColumns($model->getTable()))->keyBy('name');
        $uniqueFields = match ($resource) {
            'categories', 'product-categories', 'machinery-categories', 'article-categories', 'services', 'products', 'articles', 'pages' => ['slug'],
            'kpis' => ['key'],
            'notification-templates' => ['event_key'],
            default => [],
        };
        $rules = [];

        foreach ($model->getFillable() as $field) {
            $column = $columns->get($field, []);
            $cast = $model->getCasts()[$field] ?? null;
            $columnType = strtolower((string) ($column['type_name'] ?? $column['type'] ?? ''));
            $isRequired = ! ($resource === 'articles' && in_array($field, ['category_fa', 'category_en'], true))
                && (in_array($field, AdminContentRegistry::requiredFields($resource), true)
                || (($column['nullable'] ?? true) === false && ($column['default'] ?? null) === null));
            $fieldRules = $ignoreId === null
                ? [$isRequired ? 'required' : 'sometimes']
                : ($isRequired ? ['sometimes', 'required'] : ['sometimes']);

            if (! $isRequired) {
                $fieldRules[] = 'nullable';
            }

            if (in_array($cast, ['boolean', 'bool'], true) || in_array($columnType, ['boolean', 'bool'], true)) {
                $fieldRules[] = 'boolean';
            } elseif (in_array($cast, ['array', 'json', 'object', 'collection'], true) || in_array($columnType, ['json', 'jsonb'], true)) {
                $fieldRules[] = 'array';
            } elseif (in_array($cast, ['integer', 'int'], true) || preg_match('/int/', $columnType) === 1) {
                $fieldRules[] = 'integer';
            } elseif (preg_match('/decimal|numeric|float|double/', $columnType) === 1 || in_array($cast, ['float', 'double', 'decimal'], true)) {
                $fieldRules[] = 'numeric';
            } else {
                $fieldRules[] = 'string';
                $fieldRules[] = in_array($field, ['content_fa', 'content_en'], true)
                    ? 'max:50000'
                    : 'max:10000';
            }

            if ($field === 'background_color') {
                $fieldRules[] = 'regex:/^#[0-9a-fA-F]{6}$/';
            }
            if ($resource === 'articles' && $field === 'image_fit') {
                $fieldRules[] = Rule::in(['cover', 'fit', 'stretch', 'center']);
            }
            if ($resource === 'banners' && $field === 'height_preset') {
                $fieldRules[] = Rule::in(['micro', 'short', 'compact', 'standard', 'tall', 'hero']);
            }
            if ($resource === 'banners' && in_array($field, ['margin_top_preset', 'margin_bottom_preset'], true)) {
                $fieldRules[] = Rule::in(['none', 'tight', 'standard', 'wide']);
            }

            if (in_array($field, $uniqueFields, true)) {
                $unique = Rule::unique($model->getTable(), $field);
                if ($ignoreId !== null) {
                    $unique->ignore($ignoreId);
                }
                if ($model instanceof ContentCategory) {
                    $unique->where('category_type', $model->categoryType());
                }
                if (isset($columns['deleted_at'])) {
                    $unique->withoutTrashed();
                }
                $fieldRules[] = $unique;
            }

            $rules[$field] = $fieldRules;
        }

        // Apply organization-specific hierarchy, boundary, and format constraints.
        if ($resource === 'departments') {
            $rules['parent_id'][] = Rule::exists('departments', 'id')->whereNull('deleted_at');
            $rules['parent_id'][] = function (string $attribute, mixed $value, \Closure $fail): void {
                $currentDepartment = $this->route('id')
                    ? Department::query()->find($this->route('id'))
                    : null;
                $chartPosition = $this->input('chart_position', $currentDepartment?->chart_position ?? 'department');

                if ($value === null || $value === '') {
                    if ($chartPosition === 'ceo_assistant') {
                        $fail('جایگاه دستیار باید مستقیماً زیرمجموعهٔ مدیریت عامل باشد.');
                    }

                    return;
                }

                if (Department::query()->whereKey($value)->where('chart_position', 'ceo_assistant')->exists()) {
                    $fail('جایگاه دستیار مدیرعامل نمی‌تواند واحد بالادستی باشد.');
                }

                if ($chartPosition === 'ceo_assistant') {
                    $ceoId = Department::query()
                        ->where('source_key', 'source-chart-ceo')
                        ->value('id');

                    if ($ceoId === null || (int) $value !== (int) $ceoId) {
                        $fail('جایگاه دستیار باید مستقیماً زیرمجموعهٔ مدیریت عامل باشد.');
                    }
                }
            };
            $rules['chart_position'][] = Rule::in(['department', 'ceo_assistant']);
            $rules['chart_position'][] = function (string $attribute, mixed $value, \Closure $fail): void {
                if ($value !== 'ceo_assistant') {
                    return;
                }

                $ceoId = Department::query()
                    ->where('source_key', 'source-chart-ceo')
                    ->value('id');
                $currentDepartment = $this->route('id')
                    ? Department::query()->find($this->route('id'))
                    : null;
                $parentId = $this->input('parent_id', $currentDepartment?->parent_id);

                if ($ceoId === null || (int) $parentId !== (int) $ceoId) {
                    $fail('جایگاه دستیار باید مستقیماً زیرمجموعهٔ مدیریت عامل باشد.');
                }

                if (
                    $currentDepartment !== null
                    && $currentDepartment->children()->exists()
                ) {
                    $fail('واحد دارای زیرمجموعه را نمی‌توان به جایگاه دستیار تبدیل کرد.');
                }
            };
            $rules['head_member_id'][] = function (string $attribute, mixed $value, \Closure $fail): void {
                if ($value === null || $value === '') {
                    return;
                }

                $departmentId = $this->route('id');
                if (
                    $departmentId === null
                    || ! TeamMember::query()
                        ->whereKey($value)
                        ->where('department_id', (int) $departmentId)
                        ->exists()
                ) {
                    $fail('مدیر باید از اعضای همان واحد سازمانی انتخاب شود.');
                }
            };
            $rules['color'][] = 'regex:/^#[0-9a-fA-F]{6}$/';
            $rules['member_count'][] = 'min:0';
            $rules['sort_order'][] = 'min:0';
            if ($ignoreId !== null) {
                $rules['parent_id'][] = Rule::notIn([$ignoreId]);
                $rules['parent_id'][] = function (string $attribute, mixed $value, \Closure $fail) use ($ignoreId): void {
                    if ($value === null || $value === '') {
                        return;
                    }

                    $descendantIds = [];
                    $frontier = [(int) $ignoreId];
                    $visited = $frontier;
                    while ($frontier !== []) {
                        $children = Department::query()
                            ->whereIn('parent_id', $frontier)
                            ->whereNotIn('id', $visited)
                            ->pluck('id')
                            ->map(fn ($id): int => (int) $id)
                            ->all();
                        $descendantIds = [...$descendantIds, ...$children];
                        $visited = [...$visited, ...$children];
                        $frontier = $children;
                    }

                    if (in_array((int) $value, $descendantIds, true)) {
                        $fail('واحد بالادست نمی‌تواند یکی از زیرواحدهای همین واحد باشد.');
                    }
                };
            }
        } elseif ($resource === 'team') {
            $rules['department_id'][] = Rule::exists('departments', 'id')->whereNull('deleted_at');
            $rules['experience_years'][] = 'min:0';
            $rules['experience_years'][] = 'max:100';
            $rules['sort_order'][] = 'min:0';
            $rules['email'][] = 'email';
            $rules['phone'][] = 'max:30';
        } elseif ($resource === 'articles') {
            $rules['article_category_id'][] = Rule::exists('categories', 'id')->where('category_type', 'articles');
        } elseif ($resource === 'machinery') {
            $rules['category_id'][] = Rule::exists('categories', 'id')->where('category_type', 'machinery');
        }

        return $rules;
    }
}
