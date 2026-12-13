<?php

namespace App\Http\Controllers\Api\V1;

use App\Exports\ActivityLogsExport;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\ContactMessage;
use App\Models\MediaCategory;
use App\Models\MediaFile;
use App\Models\Notification;
use App\Models\User;
use App\Services\ActivityLogRetentionService;
use App\Services\MediaContentValidator;
use App\Services\PrivateDownloadUrl;
use App\Services\PrivateMediaStorageService;
use App\Services\TicketService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Facades\Excel;
use Spatie\Activitylog\Models\Activity;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class AdminResourceController extends Controller
{
    private const MEDIA_UPLOAD_CHUNK_BYTES = 1048576;

    public function users(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'users.view');
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'sort_by' => ['sometimes', 'in:id,name,email'],
            'sort_order' => ['sometimes', 'in:asc,desc'],
        ]);
        $query = User::query()->with(['permissions', 'roles.permissions']);
        $search = trim((string) ($filters['q'] ?? ''));
        if ($search !== '') {
            $query->where(fn ($sub) => $sub
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%"));
        }
        $users = $query
            ->orderBy($filters['sort_by'] ?? 'id', $filters['sort_order'] ?? 'asc')
            ->paginate($filters['per_page'] ?? 10);
        $userRows = $users->getCollection()
            ->map(fn (User $user): array => (new UserResource($user))->resolve())
            ->values();
        $roleUserCounts = DB::table('model_has_roles')
            ->where('model_type', (new User)->getMorphClass())
            ->select('role_id')
            ->selectRaw('COUNT(*) as aggregate')
            ->groupBy('role_id')
            ->pluck('aggregate', 'role_id');
        $roles = Role::query()->with('permissions')->orderBy('id')->get()
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'name' => $this->frontendRoleName($role->name),
                'label_fa' => $role->label_fa,
                'label_en' => $role->label_en,
                'permissions' => $role->permissions->pluck('name')->values(),
                'users_count' => (int) ($roleUserCounts[$role->id] ?? 0),
            ]);
        $permissions = Permission::query()
            ->where('guard_name', 'web')
            ->orderBy('name')
            ->pluck('name')
            ->values();

        return response()->json([
            'users' => $userRows,
            'users_meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
            'roles' => $roles,
            'permissions' => $permissions,
        ]);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'users.manage');
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'avatar' => ['nullable', 'string', 'max:255'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'string'],
        ]);
        $roleName = $this->storedRoleName($data['role']);
        abort_unless(Role::query()->where('name', $roleName)->where('guard_name', 'web')->exists(), 422, 'نقش انتخاب‌شده معتبر نیست.');

        $user = DB::transaction(function () use ($data, $roleName): User {
            $user = User::query()->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'avatar' => $data['avatar'] ?? '/storage/logos/logo-small.png',
                'password' => Hash::make($data['password']),
                'is_active' => true,
            ]);
            $user->assignRole($roleName);

            return $user;
        });

        return response()->json(new UserResource($user), 201);
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $this->ensurePermission($request, 'users.manage');
        abort_unless(! $user->hasRole('super_admin') || $request->user()->hasRole('super_admin'), 403);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'email' => ['sometimes', 'required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'avatar' => ['sometimes', 'nullable', 'string', 'max:255'],
            'password' => ['sometimes', 'required', 'string', 'min:8'],
            'role' => ['sometimes', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        abort_if($user->is($request->user()) && array_key_exists('is_active', $data) && ! $data['is_active'], 422, 'حساب کاربری خودتان را نمی‌توانید غیرفعال کنید.');
        if (array_key_exists('is_active', $data) && ! $data['is_active'] && $user->hasRole('super_admin')) {
            abort_if(User::role('super_admin')->where('is_active', true)->count() <= 1, 409, 'آخرین حساب سوپر ادمین را نمی‌توان غیرفعال کرد.');
        }

        DB::transaction(function () use ($data, $user, $request): void {
            if (isset($data['role'])) {
                $roleName = $this->storedRoleName($data['role']);
                $role = Role::query()->where('name', $roleName)->where('guard_name', 'web')->firstOrFail();
                if ($user->hasRole('super_admin') && $roleName !== 'super_admin') {
                    abort_if($user->is($request->user()), 422, 'حساب سوپر ادمین خودتان را نمی‌توانید تنزل دهید.');
                    abort_if(User::role('super_admin')->count() <= 1, 409, 'آخرین حساب سوپر ادمین را نمی‌توان تنزل داد.');
                }
                $user->syncRoles([$role]);
            }

            if (isset($data['password'])) {
                $data['password'] = Hash::make($data['password']);
            }
            $user->update(Arr::except($data, ['role']));
            if (array_key_exists('is_active', $data) && ! $data['is_active']) {
                $user->tokens()->delete();
            }
        });

        return response()->json(['data' => new UserResource($user->fresh())]);
    }

    public function destroyUser(Request $request, User $user): JsonResponse
    {
        $this->ensurePermission($request, 'users.manage');
        abort_if($user->is($request->user()), 422, 'نمی‌توانید حساب کاربری خودتان را حذف کنید.');
        abort_if($user->hasRole('super_admin'), 403, 'حساب سوپر ادمین قابل حذف نیست.');
        DB::transaction(function () use ($user): void {
            $user->tokens()->delete();
            $user->delete();
        });

        return response()->json(['ok' => true]);
    }

    public function storeRole(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'users.manage');
        $data = $request->validate([
            'name' => ['required', 'string', 'max:64', 'regex:/^[a-z][a-z0-9_-]*$/', Rule::unique('roles', 'name')->where('guard_name', 'web')],
            'label_fa' => ['required', 'string', 'max:120'],
            'label_en' => ['required', 'string', 'max:120'],
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')->where('guard_name', 'web')],
        ]);
        abort_if(in_array($data['name'], [
            'super_admin', 'admin', 'editor', 'project_manager', 'client',
            'super-admin', 'content-manager', 'operator', 'user',
        ], true), 422, 'نام این نقش برای نقش‌های سیستمی رزرو شده است.');

        $role = DB::transaction(function () use ($data): Role {
            $role = Role::query()->create([
                'name' => $data['name'],
                'guard_name' => 'web',
                'label_fa' => $data['label_fa'],
                'label_en' => $data['label_en'],
            ]);
            $role->syncPermissions($data['permissions']);

            return $role;
        });

        return response()->json([
            'data' => [
                'id' => $role->id,
                'name' => $role->name,
                'label_fa' => $role->label_fa,
                'label_en' => $role->label_en,
                'permissions' => $role->permissions()->pluck('name')->values(),
            ],
        ], 201);
    }

    public function updateRole(Request $request, Role $role): JsonResponse
    {
        $this->ensurePermission($request, 'users.manage');
        abort_unless($role->guard_name === 'web', 404);
        abort_unless($role->name !== 'super_admin', 403);
        $data = $request->validate([
            'label_fa' => ['sometimes', 'required', 'string', 'max:120'],
            'label_en' => ['sometimes', 'required', 'string', 'max:120'],
            'permissions' => ['sometimes', 'required', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')->where('guard_name', 'web')],
        ]);
        abort_if($data === [], 422, 'حداقل یک فیلد برای بروزرسانی ارسال کنید.');
        DB::transaction(function () use ($data, $role): void {
            foreach (Arr::only($data, ['label_fa', 'label_en']) as $field => $value) {
                $role->{$field} = $value;
            }
            $role->save();
            if (array_key_exists('permissions', $data)) {
                $role->syncPermissions($data['permissions']);
            }
        });

        return response()->json([
            'data' => [
                'id' => $role->id,
                'name' => $this->frontendRoleName($role->name),
                'label_fa' => $role->label_fa,
                'label_en' => $role->label_en,
                'permissions' => $role->permissions()->pluck('name')->values(),
                'users_count' => DB::table('model_has_roles')
                    ->where('role_id', $role->id)
                    ->where('model_type', (new User)->getMorphClass())
                    ->count(),
            ],
        ]);
    }

    public function destroyRole(Request $request, Role $role): JsonResponse
    {
        $this->ensurePermission($request, 'users.manage');
        abort_unless($role->guard_name === 'web', 404);
        abort_if(in_array($role->name, [
            'super_admin', 'admin', 'editor', 'project_manager', 'client',
            'super-admin', 'content-manager', 'operator', 'user',
        ], true), 403, 'نقش سیستمی قابل حذف نیست.');
        abort_if(
            DB::table('model_has_roles')
                ->where('role_id', $role->id)
                ->where('model_type', (new User)->getMorphClass())
                ->exists(),
            409,
            'ابتدا کاربران این نقش را به نقش دیگری منتقل کنید.',
        );
        DB::transaction(fn () => $role->delete());

        return response()->json(['ok' => true]);
    }

    public function messages(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'messages.view');
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'sort_by' => ['sometimes', 'in:name,subject,status,created_at'],
            'sort_order' => ['sometimes', 'in:asc,desc'],
            'type' => ['sometimes', Rule::in(['contact', 'rfq', 'ticket'])],
        ]);
        $query = ContactMessage::query();
        if (isset($filters['type'])) {
            $query->where('type', $filters['type']);
        }
        $search = trim((string) ($filters['q'] ?? ''));
        if ($search !== '') {
            $query->where(fn ($sub) => $sub
                ->where('name', 'like', "%{$search}%")
                ->orWhere('subject', 'like', "%{$search}%")
                ->orWhere('company', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('tracking_number', 'like', "%{$search}%"));
        }

        return $this->paginatedResponse(
            $query
                ->orderBy($filters['sort_by'] ?? 'created_at', $filters['sort_order'] ?? 'desc')
                ->orderByDesc('id')
                ->paginate($filters['per_page'] ?? 10)
                ->withQueryString(),
        );
    }

    public function updateMessageStatus(Request $request, ContactMessage $message): JsonResponse
    {
        $this->ensurePermission($request, 'messages.manage');
        $data = $request->validate([
            'status' => ['required', 'in:new,reviewed,replied'],
            'admin_note' => ['nullable', 'string'],
        ]);
        $message->update($data);

        return response()->json($message);
    }

    public function destroyMessage(Request $request, ContactMessage $message): JsonResponse
    {
        $this->ensurePermission($request, 'messages.manage');
        $message->delete();

        return response()->json(['ok' => true]);
    }

    public function updateMessages(Request $request, TicketService $tickets): JsonResponse
    {
        $this->ensurePermission($request, 'messages.manage');
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:contact_messages,id'],
            'status' => ['sometimes', 'required', Rule::in(['new', 'reviewed', 'replied'])],
            'ticket_status' => ['sometimes', 'required', Rule::in(['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'])],
            'priority' => ['sometimes', 'required', Rule::in(['low', 'normal', 'high', 'urgent'])],
        ]);
        $updates = Arr::except($data, ['ids']);
        abort_if($updates === [], 422, 'حداقل یک وضعیت یا اولویت برای بروزرسانی انتخاب کنید.');

        $messages = ContactMessage::query()->whereIn('id', $data['ids'])->get();
        abort_unless($messages->count() === count($data['ids']), 404);

        $ticketUpdates = Arr::only($updates, ['ticket_status', 'priority']);
        if ($ticketUpdates !== []) {
            abort_unless(
                $messages->every(fn (ContactMessage $message): bool => in_array($message->type, ['ticket', 'rfq'], true)
                    && filled($message->tracking_number)),
                422,
                'وضعیت تیکت و اولویت فقط برای تیکت‌ها و استعلام‌های دارای شمارهٔ پیگیری قابل تغییر است.',
            );
        }

        DB::transaction(function () use ($messages, $request, $tickets, $updates, $ticketUpdates): void {
            foreach ($messages as $message) {
                if (array_key_exists('status', $updates)) {
                    $message->update(['status' => $updates['status']]);
                }
                if ($ticketUpdates !== []) {
                    $tickets->update($message, $ticketUpdates, $request->user()->id);
                }
            }
        });

        return response()->json(['updated' => $messages->count()]);
    }

    public function destroyMessages(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'messages.manage');
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:contact_messages,id'],
        ]);
        $messages = ContactMessage::query()->whereIn('id', $data['ids'])->get();
        abort_unless($messages->count() === count($data['ids']), 404);

        $deleted = DB::transaction(fn (): int => ContactMessage::query()
            ->whereIn('id', $data['ids'])
            ->delete());

        return response()->json(['ok' => true, 'deleted' => $deleted]);
    }

    public function notifications(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'notifications.view');

        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        return $this->paginatedResponse(
            Notification::query()
                ->visibleTo($request->user()->id)
                ->latest()
                ->paginate($perPage)
                ->withQueryString(),
        );
    }

    public function media(
        Request $request,
        PrivateDownloadUrl $downloadUrls,
        PrivateMediaStorageService $storage,
    ): JsonResponse {
        $this->ensurePermission($request, 'media.manage');

        $filters = $request->validate([
            'type' => ['sometimes', Rule::in(['all', 'images', 'gifs', 'videos', 'documents', 'other'])],
            'sort' => ['sometimes', Rule::in(['newest', 'largest'])],
            'category_id' => ['sometimes', 'integer', 'exists:media_categories,id'],
            'unassigned' => ['sometimes', 'boolean'],
            'source_only' => ['sometimes', 'boolean'],
            'thumbnail_scan' => ['sometimes', 'boolean'],
            'public_only' => ['sometimes', 'boolean'],
        ]);
        $perPage = min(max($request->integer('per_page', 12), 1), 100);

        $query = MediaFile::query()
            ->whereNull('source_media_id')
            ->with([
                'variants' => fn ($variants) => $variants->whereIn('variant', ['thumbnail', 'poster']),
                'category',
            ]);
        match ($filters['type'] ?? 'all') {
            'images' => $query->where('mime_type', 'like', 'image/%'),
            'gifs' => $query->where('mime_type', 'image/gif'),
            'videos' => $query->where('mime_type', 'like', 'video/%'),
            'documents' => $query->whereIn('extension', ['pdf', 'docx', 'xlsx', 'zip', 'dwg']),
            'other' => $query
                ->where('mime_type', 'not like', 'image/%')
                ->where('mime_type', 'not like', 'video/%')
                ->whereNotIn('extension', ['pdf', 'docx', 'xlsx', 'zip', 'dwg']),
            default => null,
        };
        if ($request->boolean('thumbnail_scan')) {
            $query->whereIn('mime_type', ['image/jpeg', 'image/png', 'image/webp']);
        }
        if ($request->boolean('public_only')) {
            $query->where('requires_auth', false);
        }
        if (isset($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        } elseif ($request->boolean('unassigned')) {
            $query->whereNull('category_id');
        }
        $query
            ->when(
                ($filters['sort'] ?? 'newest') === 'largest',
                fn ($builder) => $builder->orderByDesc('size_bytes')->orderByDesc('id'),
                fn ($builder) => $builder->orderByDesc('created_at')->orderByDesc('id'),
            );
        $media = $query->paginate($perPage)->withQueryString();
        $checkSourceAvailability = $request->boolean('source_only');
        $checkThumbnailAvailability = $request->boolean('thumbnail_scan');
        $checkPublicAvailability = $request->boolean('public_only');
        $media->getCollection()->each(function (MediaFile $file) use ($downloadUrls, $request, $storage, $checkSourceAvailability, $checkThumbnailAvailability, $checkPublicAvailability): void {
            if ($checkSourceAvailability) {
                $file->setAttribute(
                    'source_available',
                    $checkPublicAvailability
                        ? $storage->isAvailableOnPublicDisk($file)
                        : $storage->isAvailable($file),
                );
            }
            if ($checkThumbnailAvailability) {
                $thumbnail = $file->variants->first(
                    fn (MediaFile $variant): bool => $variant->variant === 'thumbnail',
                );
                $file->setAttribute(
                    'thumbnail_available',
                    $thumbnail !== null && $storage->isAvailable($thumbnail),
                );
            }
            $file->url = $downloadUrls->resolve($file->url, (bool) $file->requires_auth, $request, $file);
            $file->setAttribute('preview_url', $downloadUrls->preview($file, $request));
            $file->setAttribute('thumbnail_url', $downloadUrls->thumbnail($file, $request));
            $thumbnailVariants = $file->variants->map(function (MediaFile $variant) use ($downloadUrls, $request): MediaFile {
                $variant->url = $downloadUrls->resolve($variant->url, (bool) $variant->requires_auth, $request, $variant);
                $variant->setAttribute('preview_url', $downloadUrls->preview($variant, $request));
                $variant->setAttribute('thumbnail_url', $downloadUrls->thumbnail($variant, $request));

                return $variant;
            })->values();
            $file->setAttribute('derived_files', $thumbnailVariants);
            $file->unsetRelation('variants');
        });

        return $this->paginatedResponse($media);
    }

    public function mediaCategories(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'media.manage');

        return response()->json([
            'data' => MediaCategory::query()
                ->withCount('mediaFiles')
                ->orderBy('sort_order')
                ->orderBy('name_fa')
                ->get(),
        ]);
    }

    public function storeMediaCategory(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'media.manage');
        $data = $request->validate([
            'name_fa' => ['required', 'string', 'max:100', 'unique:media_categories,name_fa'],
            'name_en' => ['nullable', 'string', 'max:100'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65535'],
        ]);
        $category = MediaCategory::query()->create($data);

        return response()->json(['data' => $category], 201);
    }

    public function updateMediaCategory(Request $request, MediaCategory $category): JsonResponse
    {
        $this->ensurePermission($request, 'media.manage');
        $data = $request->validate([
            'name_fa' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('media_categories', 'name_fa')->ignore($category->id)],
            'name_en' => ['sometimes', 'nullable', 'string', 'max:100'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65535'],
        ]);
        $category->update($data);

        return response()->json(['data' => $category->fresh()->loadCount('mediaFiles')]);
    }

    public function destroyMediaCategory(Request $request, MediaCategory $category): JsonResponse
    {
        $this->ensurePermission($request, 'media.manage');
        if ($category->mediaFiles()->exists()) {
            return response()->json([
                'message' => 'ابتدا گروه این فایل‌ها را تغییر دهید؛ گروه دارای فایل قابل حذف نیست.',
            ], 422);
        }
        $category->delete();

        return response()->json(['message' => 'گروه رسانه حذف شد.']);
    }

    public function updateMedia(Request $request, MediaFile $media, PrivateMediaStorageService $storage): JsonResponse
    {
        $this->ensurePermission($request, 'media.manage');
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'requires_auth' => ['sometimes', 'boolean'],
            'alt_text' => ['sometimes', 'nullable', 'string', 'max:255'],
            'alt_text_en' => ['sometimes', 'nullable', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'remove_white_background' => ['sometimes', 'boolean'],
            'category_id' => ['sometimes', 'nullable', 'integer', 'exists:media_categories,id'],
        ]);
        if (array_key_exists('requires_auth', $data)) {
            $requiresAuth = (bool) $data['requires_auth'];
            $storage->setVisibility($media, $requiresAuth);
            unset($data['requires_auth']);
        }
        $media->update($data);

        return response()->json(['data' => $media->fresh()]);
    }

    public function destroyMedia(Request $request, MediaFile $media): JsonResponse
    {
        $this->ensurePermission($request, 'media.manage');
        DB::transaction(function () use ($media): void {
            foreach ($media->variants()->get() as $variant) {
                $variant->delete();
            }
            $media->delete();
        });

        return response()->json(['ok' => true]);
    }

    public function uploadMedia(
        Request $request,
        PrivateMediaStorageService $storage,
        MediaContentValidator $contentValidator,
    ): JsonResponse {
        $this->ensurePermission($request, 'media.manage');
        $request->validate([
            'file' => ['required_without:content_base64', 'file', 'max:25600'],
            'filename' => ['required_with:content_base64', 'string', 'max:255'],
            'content_base64' => ['required_without:file', 'string', 'max:35000000'],
            'folder' => ['nullable', 'string', 'max:60'],
            'requires_auth' => ['sometimes', 'boolean'],
        ]);

        $file = $request->file('file');
        $filename = $file?->getClientOriginalName() ?? $request->string('filename')->toString();
        $filename = basename(str_replace('\\', '/', $filename));

        $content = $file?->get();
        if ($content === null) {
            $encoded = preg_replace('/^data:[^;]+;base64,/', '', $request->string('content_base64')->toString());
            $content = base64_decode($encoded, true);
            abort_unless($content !== false, 422, 'محتوای فایل معتبر نیست.');
        }
        abort_unless(is_string($content), 422, 'خواندن فایل بارگذاری‌شده ناموفق بود.');
        $mimeType = $contentValidator->validate($filename, $content);

        $record = $storage->store(
            (string) $request->input('folder', 'uploads'),
            $filename,
            $content,
            $mimeType,
            $request->boolean('requires_auth'),
        );

        return response()->json(['data' => $record], 201);
    }

    public function uploadMediaChunk(
        Request $request,
        PrivateMediaStorageService $storage,
        MediaContentValidator $contentValidator,
    ): JsonResponse {
        $this->ensurePermission($request, 'media.manage');
        $data = $request->validate([
            'upload_id' => ['required', 'uuid'],
            'chunk_index' => ['required', 'integer', 'min:0', 'max:24'],
            'chunk_count' => ['required', 'integer', 'min:1', 'max:25'],
            'filename' => ['required', 'string', 'max:255'],
            'folder' => ['nullable', 'string', 'max:60'],
            'total_bytes' => ['required', 'integer', 'min:1', 'max:26214400'],
            'requires_auth' => ['sometimes', 'boolean'],
            'file' => ['required', 'file', 'max:1024'],
        ]);
        $chunkIndex = (int) $data['chunk_index'];
        $chunkCount = (int) $data['chunk_count'];
        $totalBytes = (int) $data['total_bytes'];
        abort_unless(
            $chunkIndex < $chunkCount
                && $chunkCount === (int) ceil($totalBytes / self::MEDIA_UPLOAD_CHUNK_BYTES),
            422,
            'اطلاعات بخش‌های فایل بارگذاری‌شده معتبر نیست.',
        );

        $userRoot = 'media-upload-chunks/'.$request->user()->getAuthIdentifier();
        $this->cleanupStaleMediaUploadChunks($userRoot);
        $directory = $userRoot.'/'.$data['upload_id'];
        $disk = Storage::disk('local');
        $manifestPath = $directory.'/manifest.json';
        $manifest = [
            'filename' => $data['filename'],
            'folder' => $data['folder'] ?? 'uploads',
            'total_bytes' => $totalBytes,
            'chunk_count' => $chunkCount,
            'requires_auth' => (bool) ($data['requires_auth'] ?? false),
        ];

        if ($chunkIndex === 0 && ! $disk->exists($manifestPath)) {
            $disk->put($manifestPath, json_encode($manifest, JSON_THROW_ON_ERROR));
        } else {
            abort_unless($disk->exists($manifestPath), 409, 'بخش آغازین این فایل پیدا نشد؛ بارگذاری را از ابتدا شروع کنید.');
            $storedManifest = json_decode($disk->get($manifestPath), true, flags: JSON_THROW_ON_ERROR);
            abort_unless($storedManifest === $manifest, 409, 'مشخصات بخش‌های فایل با یکدیگر مطابقت ندارند.');
        }

        $chunk = $request->file('file')->get();
        abort_unless(is_string($chunk), 422, 'خواندن بخش بارگذاری‌شده ناموفق بود.');
        $expectedBytes = min(
            self::MEDIA_UPLOAD_CHUNK_BYTES,
            $totalBytes - ($chunkIndex * self::MEDIA_UPLOAD_CHUNK_BYTES),
        );
        abort_unless(strlen($chunk) === $expectedBytes, 422, 'اندازهٔ بخش بارگذاری‌شده معتبر نیست.');
        abort_unless(
            $disk->put($directory.'/'.sprintf('%02d', $chunkIndex), $chunk),
            500,
            'ذخیرهٔ موقت بخش فایل ناموفق بود.',
        );

        if ($chunkIndex < $chunkCount - 1) {
            return response()->json(['data' => ['received_chunks' => $chunkIndex + 1]], 202);
        }

        for ($index = 0; $index < $chunkCount; $index++) {
            abort_unless($disk->exists($directory.'/'.sprintf('%02d', $index)), 409, 'بخشی از فایل دریافت نشده است.');
        }

        try {
            $contents = '';
            for ($index = 0; $index < $chunkCount; $index++) {
                $part = $disk->get($directory.'/'.sprintf('%02d', $index));
                abort_unless(is_string($part), 500, 'خواندن بخش موقت فایل ناموفق بود.');
                $contents .= $part;
            }

            abort_unless(strlen($contents) === $totalBytes, 422, 'اندازهٔ فایل نهایی با اطلاعات بارگذاری مطابقت ندارد.');
            $filename = basename(str_replace('\\', '/', $manifest['filename']));
            $mimeType = $contentValidator->validate($filename, $contents);
            $record = $storage->store(
                $manifest['folder'],
                $filename,
                $contents,
                $mimeType,
                $manifest['requires_auth'],
            );

            return response()->json(['data' => $record], 201);
        } finally {
            $disk->deleteDirectory($directory);
        }
    }

    private function cleanupStaleMediaUploadChunks(string $userRoot): void
    {
        $disk = Storage::disk('local');
        $expiredBefore = now()->subDay()->timestamp;

        foreach ($disk->directories($userRoot) as $directory) {
            if ($disk->lastModified($directory) < $expiredBefore) {
                $disk->deleteDirectory($directory);
            }
        }
    }

    public function activityLogs(Request $request): JsonResponse
    {
        $this->ensurePermission($request, 'logs.view');
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'sort_by' => ['sometimes', 'in:created_at,description'],
            'sort_order' => ['sometimes', 'in:asc,desc'],
        ]);
        $query = Activity::query()->with(['causer', 'subject']);
        $search = trim((string) ($filters['q'] ?? ''));
        if ($search !== '') {
            $query->where(fn ($sub) => $sub
                ->where('description', 'like', "%{$search}%")
                ->orWhereHas('causer', fn ($causer) => $causer->where('name', 'like', "%{$search}%")));
        }
        $logs = $query
            ->orderBy($filters['sort_by'] ?? 'created_at', $filters['sort_order'] ?? 'desc')
            ->orderByDesc('id')
            ->paginate($filters['per_page'] ?? 50)
            ->withQueryString();
        $rows = $logs->getCollection()
            ->map(fn (Activity $activity): array => [
                'id' => $activity->id,
                'user_name' => $activity->causer?->name ?? 'سامانه',
                'action' => $activity->description,
                'subject_type' => class_basename($activity->subject_type ?? ''),
                'subject_label' => $activity->subject?->title_fa ?? $activity->subject?->name ?? '',
                'ip_address' => $activity->properties['ip_address'] ?? '',
                'created_at' => $activity->created_at,
            ])->values();

        return response()->json([
            'data' => $rows,
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    public function pruneActivityLogs(Request $request, ActivityLogRetentionService $retention): JsonResponse
    {
        abort_unless($request->user()?->hasRole('super_admin'), 403);
        $deleted = $retention->pruneExpired();

        return response()->json([
            'ok' => true,
            'deleted' => $deleted,
            'retention_months' => $retention->retentionMonths(),
        ]);
    }

    public function resetActivityLogs(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasRole('super_admin'), 403);
        $deleted = Activity::query()->delete();

        return response()->json(['ok' => true, 'deleted' => $deleted]);
    }

    public function exportLogs(Request $request)
    {
        $this->ensurePermission($request, 'reports.export');

        return Excel::download(new ActivityLogsExport, 'pars-poolad-activity-logs.xlsx');
    }

    private function ensurePermission(Request $request, string $permission): void
    {
        abort_unless($request->user()?->can($permission), 403);
    }

    private function frontendRoleName(string $role): string
    {
        return [
            'super_admin' => 'super-admin',
            'editor' => 'content-manager',
            'project_manager' => 'operator',
            'client' => 'user',
        ][$role] ?? $role;
    }

    private function storedRoleName(string $role): string
    {
        return [
            'super-admin' => 'super_admin',
            'content-manager' => 'editor',
            'operator' => 'project_manager',
            'user' => 'client',
        ][$role] ?? $role;
    }
}
