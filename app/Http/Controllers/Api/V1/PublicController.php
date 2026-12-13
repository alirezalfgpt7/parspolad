<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Contact\StoreContactMessageRequest;
use App\Http\Resources\ProductResource;
use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\ContactMessage;
use App\Models\Contract;
use App\Models\Department;
use App\Models\Faq;
use App\Models\License;
use App\Models\MachineryAsset;
use App\Models\Notification;
use App\Models\Page;
use App\Models\Partner;
use App\Models\PhotoAlbum;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Project;
use App\Models\Service;
use App\Models\TeamMember;
use App\Services\BootstrapService;
use App\Services\ContactMessageNotificationService;
use App\Services\HomepageSectionsService;
use App\Services\PrivateDownloadUrl;
use App\Services\SitemapService;
use App\Services\TicketCustomerEmailService;
use App\Services\TicketService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PublicController extends Controller
{
    public function homepageSections(HomepageSectionsService $sections): JsonResponse
    {
        return response()->json(['data' => $sections->get()]);
    }

    public function bootstrap(
        BootstrapService $service,
        PrivateDownloadUrl $downloadUrls,
        Request $request,
    ): JsonResponse
    {
        $data = $service->getPublicBootstrap($request, $downloadUrls);

        return response()->json($data + [
            'theme' => $data['theme_settings'],
            'presets' => $data['theme_presets'],
            'categories' => $data['project_categories'],
            'company' => $data['settings']['company'] ?? [],
            'map' => $data['settings']['map'] ?? [],
            'seo' => $data['settings']['seo'] ?? [],
            'site' => $data['settings']['site'] ?? [],
            'login' => $data['settings']['login'] ?? [],
            'appearance' => $data['settings']['appearance'] ?? [],
            'logos' => $data['settings']['logos'] ?? [],
            'pages_config' => $data['settings']['pages_config'] ?? [],
            'preloader' => $data['settings']['preloader'] ?? [],
            'media' => $data['settings']['media'] ?? [],
            'is_authenticated' => $request->user('sanctum') !== null,
        ])->header('Cache-Control', 'no-store, private, max-age=0');
    }

    public function sitemap(SitemapService $sitemap): JsonResponse
    {
        return response()->json(['data' => $sitemap->entries()]);
    }

    /**
     * Global site search across public catalog, content, and repository entities.
     */
    public function search(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
        ]);
        $q = trim((string) ($validated['q'] ?? ''));
        if ($q === '') {
            return response()->json([
                'projects' => [],
                'products' => [],
                'services' => [],
                'articles' => [],
                'licenses' => [],
                'pages' => [],
                'machinery' => [],
                'contracts' => [],
                'albums' => [],
                'faqs' => [],
            ]);
        }

        $projects = Project::query()
            ->with('category')
            ->where(fn ($query) => $query
                ->where('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%")
                ->orWhere('client_name_fa', 'like', "%{$q}%")
                ->orWhere('contract_number', 'like', "%{$q}%"))
            ->limit(15)
            ->get();

        $products = Product::query()
            ->where(fn ($query) => $query
                ->where('name_fa', 'like', "%{$q}%")
                ->orWhere('name_en', 'like', "%{$q}%")
                ->orWhere('model_code', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        // Group OR clauses inside a closure so SoftDeletes (deleted_at IS NULL) applies to every branch.
        $services = Service::query()
            ->where(fn ($query) => $query
                ->where('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        $articles = Article::query()
            ->whereNotNull('published_at')
            ->where(fn ($query) => $query
                ->where('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        $licenses = License::query()
            ->where(fn ($query) => $query
                ->where('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%")
                ->orWhere('code', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        $pages = Page::query()
            ->where(fn ($query) => $query
                ->where('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%")
                ->orWhere('slug', 'like', "%{$q}%")
                ->orWhere('content_fa', 'like', "%{$q}%")
                ->orWhere('content_en', 'like', "%{$q}%"))
            ->limit(10)
            ->get();
        $machinery = MachineryAsset::query()
            ->where(fn ($query) => $query
                ->where('name_fa', 'like', "%{$q}%")
                ->orWhere('name_en', 'like', "%{$q}%")
                ->orWhere('asset_code', 'like', "%{$q}%")
                ->orWhere('model', 'like', "%{$q}%")
                ->orWhere('serial_number', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        $contracts = Contract::query()
            ->where(fn ($query) => $query
                ->where('contract_number', 'like', "%{$q}%")
                ->orWhere('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%")
                ->orWhere('client_fa', 'like', "%{$q}%")
                ->orWhere('client_en', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        $albums = PhotoAlbum::query()
            ->with('cover')
            ->where('is_active', true)
            ->where(fn ($query) => $query
                ->where('title_fa', 'like', "%{$q}%")
                ->orWhere('title_en', 'like', "%{$q}%")
                ->orWhere('slug', 'like', "%{$q}%")
                ->orWhere('description_fa', 'like', "%{$q}%")
                ->orWhere('description_en', 'like', "%{$q}%"))
            ->limit(15)
            ->get();
        $faqs = Faq::query()
            ->where('is_active', true)
            ->where(fn ($query) => $query
                ->where('question_fa', 'like', "%{$q}%")
                ->orWhere('question_en', 'like', "%{$q}%")
                ->orWhere('answer_fa', 'like', "%{$q}%")
                ->orWhere('answer_en', 'like', "%{$q}%"))
            ->limit(15)
            ->get();

        $projects = $projects->map(function ($item) {
            $item->image_url = $item->cover_image ?: null;

            return $item;
        });
        $products = $products->map(function ($item) {
            $item->image_url = $item->image_url ?: null;

            return $item;
        });
        $services = $services->map(function ($item) {
            $item->image_url = $item->image_url ?: null;

            return $item;
        });
        $licenses = $licenses->map(function ($item) {
            $item->image_url = $item->image_url ?: null;

            return $item;
        });
        $articles = $articles->map(function ($item) {
            $item->image_url = $item->cover_image ?: null;

            return $item;
        });
        $pages = $pages->map(function ($item) {
            $item->image_url = $item->meta_image ?: null;

            return $item;
        });
        $albums = $albums->map(function ($item) {
            $item->image_url = $item->cover?->thumbnail_url
                ?: $item->cover?->preview_url
                ?: $item->cover?->url
                ?: null;
            unset($item->cover);

            return $item;
        });
        $contracts = $contracts->map(function ($item) {
            $item->image_url = null;

            return $item;
        });
        $faqs = $faqs->map(function ($item) {
            $item->image_url = null;

            return $item;
        });
        $machinery = $machinery->map(function ($item) {
            $item->image_url = $item->image_url ?: null;

            return $item;
        });

        return response()->json(compact(
            'projects',
            'products',
            'services',
            'articles',
            'licenses',
            'pages',
            'machinery',
            'contracts',
            'albums',
            'faqs',
        ));
    }

    public function products(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 9), 1), 100);
        $category = trim($request->string('category')->toString());
        $query = Product::query()->with('category');
        if ($category !== '') {
            $query->where(fn ($sub) => $sub
                ->whereHas('category', fn ($query) => $query
                    ->where('name_fa', $category)
                    ->orWhere('name_en', $category))
                ->orWhere(fn ($legacy) => $legacy
                    ->whereNull('category_id')
                    ->where(fn ($query) => $query
                        ->where('category_fa', $category)
                        ->orWhere('category_en', $category))));
        }

        return $this->paginatedResponse(
            $query->orderBy('id')->paginate($perPage)->withQueryString(),
        );
    }

    public function product(string $slug): JsonResponse
    {
        return response()->json([
            'data' => new ProductResource(
                Product::query()
                    ->with(['category', 'images', 'videos', 'documents'])
                    ->where('slug', $slug)
                    ->firstOrFail(),
            ),
        ]);
    }

    public function machinery(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'sort_by' => [
                'sometimes',
                'string',
                Rule::in([
                    'name_fa',
                    'name_en',
                    'asset_code',
                    'model',
                    'year',
                    'location_fa',
                    'location_en',
                    'manufacturer_fa',
                    'manufacturer_en',
                    'serial_number',
                    'notes_fa',
                    'notes_en',
                ]),
            ],
            'sort_order' => ['sometimes', Rule::in(['asc', 'desc'])],
        ]);
        $query = MachineryAsset::query()
            ->with('category')
            ->select(['id', ...(new MachineryAsset)->getFillable()])
            ->where(fn ($query) => $query->whereNotNull('name_fa')->orWhereNotNull('name_en'));
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $query->where(function ($query) use ($search): void {
                foreach ([
                    'name_fa',
                    'name_en',
                    'asset_code',
                    'model',
                    'year',
                    'location_fa',
                    'location_en',
                    'manufacturer_fa',
                    'manufacturer_en',
                    'serial_number',
                    'notes_fa',
                    'notes_en',
                ] as $field) {
                    $query->orWhere($field, 'like', '%'.$search.'%');
                }
            });
        }

        $perPage = min(max((int) ($filters['per_page'] ?? 12), 1), 100);
        $sortBy = $filters['sort_by'] ?? 'id';
        $sortOrder = $filters['sort_order'] ?? 'asc';

        return $this->paginatedResponse(
            $query
                ->orderBy($sortBy, $sortOrder)
                ->when($sortBy !== 'id', fn ($query) => $query->orderBy('id'))
                ->paginate($perPage)
                ->withQueryString(),
        );
    }

    public function productFilters(): JsonResponse
    {
        return response()->json([
            'data' => ProductCategory::query()
                ->whereHas('products')
                ->orderBy('name_fa')
                ->get(['name_fa as category_fa', 'name_en as category_en']),
        ]);
    }

    public function services(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 8), 1), 100);

        return $this->paginatedResponse(
            Service::query()->orderBy('sort_order')->paginate($perPage)->withQueryString(),
        );
    }

    public function contracts(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 8), 1), 100);

        return $this->paginatedResponse(
            Contract::query()->orderByDesc('start_year')->paginate($perPage)->withQueryString(),
        );
    }

    public function licenses(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 8), 1), 100);

        return $this->paginatedResponse(
            License::query()->orderBy('id')->paginate($perPage)->withQueryString(),
        );
    }

    public function partners(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 12), 1), 100);

        return $this->paginatedResponse(
            Partner::query()->where('is_active', true)->orderBy('id')->paginate($perPage)->withQueryString(),
        );
    }

    /**
     * Public organizational chart hierarchy and team directory ordered deterministically.
     */
    public function departments(): JsonResponse
    {
        return response()->json([
            'data' => [
                'departments' => Department::query()
                    ->with(['children' => fn ($query) => $query->orderBy('sort_order')->orderBy('id')])
                    ->withCount('members')
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(),
                'team' => TeamMember::query()
                    ->with('department')
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(),
            ],
        ]);
    }

    public function faqs(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $query = Faq::query()->where('is_active', true);
        if ($request->boolean('live_chat')) {
            $query->where('show_in_live_chat', true);
        }

        return $this->paginatedResponse(
            $query->orderBy('sort_order')->orderBy('id')->paginate($perPage)->withQueryString(),
        );
    }

    public function articles(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'category' => ['sometimes', 'nullable', 'string', Rule::exists('categories', 'slug')->where('category_type', 'articles')],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $query = Article::query()->whereNotNull('published_at');
        $search = trim((string) ($filters['q'] ?? ''));

        if ($search !== '') {
            $query->where(function ($query) use ($search): void {
                foreach ([
                    'title_fa',
                    'title_en',
                    'excerpt_fa',
                    'excerpt_en',
                    'content_fa',
                    'content_en',
                    'category_fa',
                    'category_en',
                    'author_fa',
                ] as $field) {
                    $query->orWhere($field, 'like', '%'.$search.'%');
                }
            });
        }

        if (! empty($filters['category'])) {
            $category = ArticleCategory::query()->where('slug', $filters['category'])->firstOrFail();
            $query->where(function ($query) use ($category): void {
                $query->where('article_category_id', $category->id)
                    ->orWhere(function ($query) use ($category): void {
                        $query->whereNull('article_category_id')
                            ->where(fn ($query) => $query
                                ->where('category_fa', $category->name_fa)
                                ->orWhere('category_en', $category->name_en));
                    });
            });
        }

        $perPage = min(max((int) ($filters['per_page'] ?? 9), 1), 100);

        return $this->paginatedResponse($query->orderByDesc('published_at')->paginate($perPage)->withQueryString());
    }

    public function articleFilters(): JsonResponse
    {
        return response()->json([
            'data' => ArticleCategory::query()
                ->orderBy('name_fa')
                ->get(['id', 'slug', 'name_fa', 'name_en']),
        ]);
    }

    public function article(string $slug): JsonResponse
    {
        $article = Article::query()->whereNotNull('published_at')->where('slug', $slug)->firstOrFail();

        return response()->json(['data' => $article]);
    }

    public function page(string $slug): JsonResponse
    {
        $page = Page::query()->where('slug', $slug)->firstOrFail();

        return response()->json(['data' => $page]);
    }

    public function notifications(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $notifications = Notification::query()
            ->visibleTo($userId)
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return $this->paginatedResponse($notifications);
    }

    public function markNotificationRead(Request $request, Notification $notification): JsonResponse
    {
        abort_unless(
            Notification::query()->visibleTo($request->user()->id)->whereKey($notification->id)->exists(),
            404,
        );
        $notification->update(['is_read' => true]);

        return response()->json(['ok' => true]);
    }

    public function deleteNotification(Request $request, Notification $notification): JsonResponse
    {
        $userId = $request->user()->id;
        abort_unless(
            Notification::query()
                ->whereKey($notification->id)
                ->where(fn ($query) => $query->whereNull('user_id')->orWhere('user_id', $userId))
                ->exists(),
            404,
        );

        $dismissed = $this->dismissNotifications($userId, [$notification->id]);

        return response()->json(['ok' => true, 'dismissed' => $dismissed]);
    }

    public function deleteNotifications(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:notifications,id'],
        ]);
        $userId = $request->user()->id;
        $ids = $data['ids'];
        $accessibleIds = Notification::query()
            ->whereIn('id', $ids)
            ->where(fn ($query) => $query->whereNull('user_id')->orWhere('user_id', $userId))
            ->pluck('id')
            ->all();
        abort_unless(count($accessibleIds) === count($ids), 404);

        $dismissed = $this->dismissNotifications($userId, $accessibleIds);

        return response()->json(['ok' => true, 'dismissed' => $dismissed]);
    }

    public function clearNotifications(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $dismissed = 0;

        Notification::query()
            ->visibleTo($userId)
            ->select('id')
            ->chunkById(500, function ($notifications) use ($userId, &$dismissed): void {
                $dismissed += $this->dismissNotifications($userId, $notifications->pluck('id')->all());
            });

        return response()->json(['ok' => true, 'dismissed' => $dismissed]);
    }

    /**
     * @param  list<int>  $notificationIds
     */
    private function dismissNotifications(int $userId, array $notificationIds): int
    {
        if ($notificationIds === []) {
            return 0;
        }

        $now = now();
        $rows = array_map(fn (int $notificationId): array => [
            'user_id' => $userId,
            'notification_id' => $notificationId,
            'created_at' => $now,
            'updated_at' => $now,
        ], $notificationIds);

        return DB::table('notification_dismissals')->insertOrIgnore($rows);
    }

    public function submitContact(
        StoreContactMessageRequest $request,
        TicketService $tickets,
        ContactMessageNotificationService $contactNotifications,
        TicketCustomerEmailService $customerEmails,
    ): JsonResponse {
        $data = $request->safe()->except(['captcha', 'captcha_key', 'website']);
        $isTrackable = in_array($data['type'], ['ticket', 'rfq'], true);
        $message = $isTrackable
            ? $tickets->open($data + ['status' => 'new'])
            : ContactMessage::query()->create($data + ['status' => 'new']);

        $contactNotifications->newSubmission($message);
        if ($isTrackable) {
            $customerEmails->sendSubmissionConfirmation($message);
        }

        return response()->json([
            'message' => 'درخواست شما با موفقیت ثبت شد.',
            'data' => $message,
            'tracking_number' => $message->tracking_number,
        ], 201);
    }
}
