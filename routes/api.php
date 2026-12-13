<?php

use App\Http\Controllers\Api\V1\AdminContentController;
use App\Http\Controllers\Api\V1\AdminResourceController;
use App\Http\Controllers\Api\V1\ArticleCommentController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CaptchaChallengeController;
use App\Http\Controllers\Api\V1\ContractController;
use App\Http\Controllers\Api\V1\LicenseController;
use App\Http\Controllers\Api\V1\LiveChatController;
use App\Http\Controllers\Api\V1\MediaDownloadController;
use App\Http\Controllers\Api\V1\MediaPreviewController;
use App\Http\Controllers\Api\V1\MediaThumbnailController;
use App\Http\Controllers\Api\V1\MobileQuickNavController;
use App\Http\Controllers\Api\V1\NotificationEventController;
use App\Http\Controllers\Api\V1\PhotoAlbumController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\ProjectController;
use App\Http\Controllers\Api\V1\PublicController;
use App\Http\Controllers\Api\V1\SettingsController;
use App\Http\Controllers\Api\V1\SliderController;
use App\Http\Controllers\Api\V1\ThemeController;
use App\Http\Controllers\Api\V1\TicketController;
use App\Http\Controllers\Api\V1\VisitAnalyticsController;
use App\Http\Middleware\MaintenanceMode;
use Illuminate\Support\Facades\Route;

// همهٔ مسیرهای API نسخهٔ یک هستند و از حالت تعمیرات پیروی می‌کنند
Route::prefix('v1')->middleware(MaintenanceMode::class)->group(function (): void {
    // مسیرهای عمومی و اطلاعات پایهٔ سایت
    Route::get('/bootstrap', [PublicController::class, 'bootstrap']);
    Route::get('/homepage-sections', [PublicController::class, 'homepageSections']);
    Route::get('/sitemap', [PublicController::class, 'sitemap']);
    Route::get('/search', [PublicController::class, 'search'])->middleware('throttle:30,1');
    Route::post('/contact', [PublicController::class, 'submitContact'])->middleware('throttle:5,1');
    Route::post('/page-views', [VisitAnalyticsController::class, 'record'])->middleware('throttle:120,1');

    // مسیرهای پیگیری پیام و گفت‌وگو
    Route::prefix('tickets')->group(function (): void {
        Route::get('/{trackingNumber}', [TicketController::class, 'show'])->middleware('throttle:10,1');
        Route::post('/{trackingNumber}/messages', [TicketController::class, 'reply'])->middleware('throttle:5,1');
    });
    Route::prefix('live-chat')->group(function (): void {
        Route::post('/conversations', [LiveChatController::class, 'start'])->middleware('throttle:5,1');
        Route::get('/conversations/{conversation}/messages', [LiveChatController::class, 'visitorMessages'])
            ->middleware('throttle:120,1')
            ->whereNumber('conversation');
        Route::post('/conversations/{conversation}/messages', [LiveChatController::class, 'visitorReply'])
            ->middleware('throttle:20,1')
            ->whereNumber('conversation');
    });

    // مسیرهای فهرست و جزئیات پروژه‌ها
    Route::prefix('projects')->group(function (): void {
        Route::get('/', [ProjectController::class, 'index']);
        Route::get('/filters', [ProjectController::class, 'filters']);
        Route::get('/{slug}', [ProjectController::class, 'show']);
    });
    // مسیرهای فهرست و جزئیات محصولات
    Route::prefix('products')->group(function (): void {
        Route::get('/filters', [PublicController::class, 'productFilters']);
        Route::get('/{slug}', [PublicController::class, 'product']);
        Route::get('/', [PublicController::class, 'products']);
    });

    // مسیرهای عمومی محتوا و اطلاعات سازمان
    Route::get('/machinery', [PublicController::class, 'machinery']);
    Route::get('/services', [PublicController::class, 'services']);
    Route::get('/contracts', [ContractController::class, 'index']);
    Route::get('/licenses', [LicenseController::class, 'index']);
    Route::get('/partners', [PublicController::class, 'partners']);
    Route::get('/departments', [PublicController::class, 'departments']);
    Route::get('/faqs', [PublicController::class, 'faqs']);
    Route::get('/pages/{slug}', [PublicController::class, 'page']);
    Route::get('/sliders', [SliderController::class, 'index']);

    // مسیرهای مقاله و دیدگاه‌های عمومی
    Route::prefix('articles')->group(function (): void {
        Route::get('/filters', [PublicController::class, 'articleFilters']);
        Route::get('/', [PublicController::class, 'articles']);
        Route::get('/{slug}/comments', [ArticleCommentController::class, 'publicIndex'])->middleware('throttle:60,1');
        Route::post('/{slug}/comments', [ArticleCommentController::class, 'store'])->middleware('throttle:10,1');
        Route::get('/{slug}', [PublicController::class, 'article']);
    });

    // مسیرهای گالری تصاویر و فایل‌های رسانه‌ای
    Route::prefix('albums')->group(function (): void {
        Route::get('/', [PhotoAlbumController::class, 'index']);
        Route::get('/{slug}', [PhotoAlbumController::class, 'show'])->where('slug', '[a-z0-9-]+');
        Route::get('/{slug}/media/{media}/thumbnail', [PhotoAlbumController::class, 'thumbnail'])
            ->where('slug', '[a-z0-9-]+')
            ->whereNumber('media')
            ->middleware('throttle:120,1');
        Route::get('/{slug}/media/{media}/original', [PhotoAlbumController::class, 'original'])
            ->where('slug', '[a-z0-9-]+')
            ->whereNumber('media')
            ->middleware('throttle:120,1');
    });
    Route::prefix('media')->group(function (): void {
        Route::get('/{media}/download', MediaDownloadController::class)->middleware('throttle:120,1')->name('media.download');
        Route::get('/{media}/preview', MediaPreviewController::class)->middleware('throttle:120,1')->name('media.preview');
        Route::get('/{media}/thumbnail', MediaThumbnailController::class)->middleware('throttle:120,1')->name('media.thumbnail');
    });
    Route::get('/theme', [ThemeController::class, 'show']);

    // مسیرهای ورود و ثبت‌نام
    Route::prefix('auth')->group(function (): void {
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:20,1');
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    });
    Route::get('/captcha/challenge', CaptchaChallengeController::class)->middleware('throttle:60,1');

    // مسیرهای نیازمند ورود کاربر
    Route::middleware('auth:sanctum')->group(function (): void {
        // پروفایل و نشست کاربر
        Route::prefix('auth')->group(function (): void {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::post('/2fa', [AuthController::class, 'toggleTwoFactor']);
            Route::put('/profile', [AuthController::class, 'updateProfile']);
        });

        // اعلان‌های شخصی کاربر
        Route::prefix('notifications')->group(function (): void {
            Route::get('/', [PublicController::class, 'notifications']);
            Route::delete('/', [PublicController::class, 'clearNotifications']);
            Route::post('/bulk-delete', [PublicController::class, 'deleteNotifications']);
            Route::delete('/{notification}', [PublicController::class, 'deleteNotification'])->whereNumber('notification');
            Route::post('/{notification}/read', [PublicController::class, 'markNotificationRead']);
        });

        // مسیرهای مدیریت؛ همه به ورود و سطح دسترسی نیاز دارند
        Route::prefix('admin')->group(function (): void {
            Route::get('/dashboard', [AdminContentController::class, 'dashboard'])->middleware('permission:dashboard.view');
            Route::get('/analytics', [VisitAnalyticsController::class, 'analytics'])->middleware('permission:analytics.view');

            // مدیریت محصولات
            Route::prefix('products')->group(function (): void {
                Route::get('/', [ProductController::class, 'adminIndex'])->middleware('permission:pages.manage');
                Route::get('/{product}', [ProductController::class, 'adminShow'])
                    ->whereNumber('product')
                    ->middleware('permission:pages.manage');
                Route::post('/', [ProductController::class, 'store'])->middleware('permission:pages.manage');
                Route::delete('/bulk', [ProductController::class, 'bulkDestroy'])->middleware('permission:pages.manage');
                Route::put('/{product}', [ProductController::class, 'update'])
                    ->whereNumber('product')
                    ->middleware('permission:pages.manage');
                Route::delete('/{product}', [ProductController::class, 'destroy'])
                    ->whereNumber('product')
                    ->middleware('permission:pages.manage');
            });
            // مدیریت پروژه‌ها
            Route::prefix('projects')->group(function (): void {
                Route::get('/', [ProjectController::class, 'adminIndex'])->middleware('permission:projects.view');
                Route::get('/{project}', [ProjectController::class, 'adminShow'])
                    ->whereNumber('project')
                    ->middleware('permission:projects.view');
                Route::post('/', [ProjectController::class, 'store']);
                Route::patch('/bulk/status', [ProjectController::class, 'bulkUpdateStatus']);
                Route::delete('/bulk', [ProjectController::class, 'bulkDestroy']);
                Route::put('/{project}', [ProjectController::class, 'update']);
                Route::delete('/{project}', [ProjectController::class, 'destroy']);
            });
            // مدیریت قراردادها و گواهینامه‌ها
            Route::prefix('contracts')->group(function (): void {
                Route::get('/', [ContractController::class, 'adminIndex'])->middleware('permission:contracts.view');
                Route::get('/{contract}', [ContractController::class, 'adminShow'])
                    ->whereNumber('contract')
                    ->middleware('permission:contracts.view');
                Route::post('/', [ContractController::class, 'store']);
                Route::patch('/bulk/status', [ContractController::class, 'bulkUpdateStatus']);
                Route::delete('/bulk', [ContractController::class, 'bulkDestroy']);
                Route::put('/{contract}', [ContractController::class, 'update']);
                Route::delete('/{contract}', [ContractController::class, 'destroy']);
            });
            Route::prefix('licenses')->group(function (): void {
                Route::get('/', [LicenseController::class, 'adminIndex'])->middleware('permission:licenses.view');
                Route::get('/{license}', [LicenseController::class, 'adminShow'])
                    ->whereNumber('license')
                    ->middleware('permission:licenses.view');
                Route::post('/', [LicenseController::class, 'store']);
                Route::delete('/bulk', [LicenseController::class, 'bulkDestroy']);
                Route::put('/{license}', [LicenseController::class, 'update']);
                Route::delete('/{license}', [LicenseController::class, 'destroy']);
            });

            // تنظیمات قالب؛ هر دو پیشوند موجود برای سازگاری حفظ شده‌اند
            Route::prefix('themes')->group(function (): void {
                Route::get('/', [ThemeController::class, 'show'])->middleware('permission:themes.manage');
                Route::put('/', [ThemeController::class, 'update']);
                Route::post('/presets', [ThemeController::class, 'storePreset'])->middleware('permission:themes.manage');
            });
            Route::prefix('theme')->group(function (): void {
                Route::put('/', [ThemeController::class, 'update']);
                Route::post('/presets', [ThemeController::class, 'storePreset'])->middleware('permission:themes.manage');
            });
            // مدیریت اسلایدرها و منوها
            Route::prefix('sliders')->group(function (): void {
                Route::get('/', [AdminContentController::class, 'sliders'])->middleware('permission:slider.manage');
                Route::post('/', [SliderController::class, 'store']);
                Route::put('/{slider}', [SliderController::class, 'update']);
                Route::delete('/{slider}', [SliderController::class, 'destroy']);
                Route::put('/{slider}/slides', [AdminContentController::class, 'updateSlides']);
                Route::post('/slides', [SliderController::class, 'storeSlide']);
                Route::put('/slides/{slide}', [SliderController::class, 'updateSlide']);
                Route::post('/reorder', [SliderController::class, 'reorder'])->middleware('permission:slider.manage');
                Route::delete('/slides/{slide}', [SliderController::class, 'destroySlide'])
                    ->middleware('permission:slider.manage');
            });
            Route::prefix('menus')->group(function (): void {
                Route::get('/', [AdminContentController::class, 'menus'])->middleware('permission:menus.manage');
                Route::put('/{menu}', [AdminContentController::class, 'updateMenu']);
            });
            Route::get('/mobile-quick-nav', [MobileQuickNavController::class, 'show'])->middleware('permission:menus.manage');
            Route::put('/mobile-quick-nav', [MobileQuickNavController::class, 'update'])->middleware('permission:menus.manage');

            // مدیریت تنظیمات سایت
            Route::prefix('settings')->group(function (): void {
                Route::get('/', [SettingsController::class, 'show'])->middleware('permission:settings.manage');
                Route::put('/', [SettingsController::class, 'updateGeneral']);
                Route::put('/email', [SettingsController::class, 'updateEmail']);
                Route::post('/email/test', [SettingsController::class, 'testEmail']);
                Route::put('/sms', [SettingsController::class, 'updateSms']);
                Route::post('/sms/test', [SettingsController::class, 'testSms']);
            });

            // مدیریت رسانه‌ها و دسته‌بندی آن‌ها
            Route::prefix('media')->group(function (): void {
                Route::get('/', [AdminResourceController::class, 'media'])->middleware('permission:media.manage');
                Route::get('/categories', [AdminResourceController::class, 'mediaCategories'])->middleware('permission:media.manage');
                Route::post('/categories', [AdminResourceController::class, 'storeMediaCategory'])->middleware('permission:media.manage');
                Route::put('/categories/{category}', [AdminResourceController::class, 'updateMediaCategory'])
                    ->whereNumber('category')
                    ->middleware('permission:media.manage');
                Route::delete('/categories/{category}', [AdminResourceController::class, 'destroyMediaCategory'])
                    ->whereNumber('category')
                    ->middleware('permission:media.manage');
                Route::post('/{media}/thumbnail', [MediaThumbnailController::class, 'store'])
                    ->whereNumber('media')
                    ->middleware(['permission:media.manage', 'throttle:30,1']);
                Route::put('/{media}', [AdminResourceController::class, 'updateMedia']);
                Route::delete('/{media}', [AdminResourceController::class, 'destroyMedia']);
                Route::post('/upload', [AdminResourceController::class, 'uploadMedia'])->middleware('throttle:30,1');
                Route::post('/upload-chunk', [AdminResourceController::class, 'uploadMediaChunk'])->middleware('throttle:60,1');
            });

            // مدیریت آلبوم‌های عکس
            Route::prefix('albums')->group(function (): void {
                Route::get('/', [PhotoAlbumController::class, 'adminIndex'])->middleware('permission:media.manage');
                Route::get('/{album}', [PhotoAlbumController::class, 'adminShow'])->middleware('permission:media.manage');
                Route::post('/', [PhotoAlbumController::class, 'store'])->middleware('permission:media.manage');
                Route::put('/{album}', [PhotoAlbumController::class, 'update'])->middleware('permission:media.manage');
                Route::delete('/{album}', [PhotoAlbumController::class, 'destroy'])->middleware('permission:media.manage');
            });

            // پشتیبان‌گیری و بازیابی اطلاعات
            Route::prefix('backup')->group(function (): void {
                Route::get('/tables', [AdminContentController::class, 'backupTables'])
                    ->middleware(['role:super_admin', 'throttle:5,1']);
                Route::get('/', [AdminContentController::class, 'backup'])
                    ->middleware(['role:super_admin', 'throttle:5,1']);
                Route::post('/inspect', [AdminContentController::class, 'inspectBackup'])
                    ->middleware(['role:super_admin', 'throttle:5,1']);
            });
            Route::post('/restore', [AdminContentController::class, 'restoreBackup'])
                ->middleware(['role:super_admin', 'throttle:5,1']);

            // خروجی‌های مدیریتی گزارش‌ها
            Route::prefix('reports')->group(function (): void {
                Route::get('/export/{entity}', [AdminContentController::class, 'exportReport'])
                    ->middleware(['permission:reports.export', 'throttle:10,1']);
            });
            // گزارش‌های اختصاصی پروژه و قرارداد
            Route::get('/projects-export', [ProjectController::class, 'export'])->middleware('permission:reports.export');
            Route::get('/contracts-export', [ContractController::class, 'export'])->middleware('permission:reports.export');

            // رویدادهای اعلان و گیرندگان آن‌ها
            Route::prefix('events')->group(function (): void {
                Route::get('/', [NotificationEventController::class, 'index']);
                Route::get('/history', [NotificationEventController::class, 'history']);
                Route::delete('/history/bulk-delete', [NotificationEventController::class, 'destroyHistories']);
                Route::post('/history/bulk-requeue', [NotificationEventController::class, 'requeueHistories']);
                Route::delete('/history/{history}', [NotificationEventController::class, 'destroyHistory'])
                    ->whereNumber('history');
                Route::post('/history/{history}/requeue', [NotificationEventController::class, 'requeueHistory'])
                    ->whereNumber('history');
                Route::put('/{eventKey}', [NotificationEventController::class, 'updateEvent'])
                    ->where('eventKey', '[a-z_]+');
                Route::post('/send', [NotificationEventController::class, 'sendCustom']);
            });
            Route::prefix('notification-recipients')->group(function (): void {
                Route::get('/', [NotificationEventController::class, 'recipients']);
                Route::post('/', [NotificationEventController::class, 'storeRecipient']);
                Route::put('/{recipient}', [NotificationEventController::class, 'updateRecipient'])->whereNumber('recipient');
                Route::delete('/{recipient}', [NotificationEventController::class, 'destroyRecipient'])->whereNumber('recipient');
                Route::post('/bulk', [NotificationEventController::class, 'bulkRecipients']);
            });

            // کاربران و نقش‌های مدیریتی
            Route::prefix('users')->group(function (): void {
                Route::get('/', [AdminResourceController::class, 'users'])->middleware('permission:users.view');
                Route::post('/', [AdminResourceController::class, 'storeUser']);
                Route::put('/{user}', [AdminResourceController::class, 'updateUser']);
                Route::delete('/{user}', [AdminResourceController::class, 'destroyUser']);
            });
            Route::prefix('roles')->group(function (): void {
                Route::post('/', [AdminResourceController::class, 'storeRole']);
                Route::put('/{role}', [AdminResourceController::class, 'updateRole']);
                Route::delete('/{role}', [AdminResourceController::class, 'destroyRole']);
            });

            // گفت‌وگوهای پشتیبانی و تیکت‌ها
            Route::prefix('live-chat/conversations')->group(function (): void {
                Route::get('/', [LiveChatController::class, 'adminIndex'])->middleware('permission:messages.view');
                Route::get('/{conversation}/messages', [LiveChatController::class, 'adminMessages'])
                    ->middleware('permission:messages.view')
                    ->whereNumber('conversation');
                Route::post('/{conversation}/messages', [LiveChatController::class, 'adminReply'])
                    ->middleware('permission:messages.manage')
                    ->whereNumber('conversation');
                Route::put('/{conversation}', [LiveChatController::class, 'updateStatus'])
                    ->middleware('permission:messages.manage')
                    ->whereNumber('conversation');
                Route::delete('/bulk', [LiveChatController::class, 'bulkDestroy'])
                    ->middleware('permission:messages.manage');
            });
            Route::prefix('tickets')->group(function (): void {
                Route::get('/', [TicketController::class, 'adminIndex'])->middleware('permission:messages.view');
                Route::get('/{ticket}', [TicketController::class, 'adminShow'])->middleware('permission:messages.view');
                Route::put('/{ticket}', [TicketController::class, 'update'])->middleware('permission:messages.manage');
                Route::post('/{ticket}/messages', [TicketController::class, 'adminReply'])->middleware('permission:messages.manage');
            });

            // پیام‌های دریافتی و دیدگاه‌ها
            Route::get('/messages', [AdminResourceController::class, 'messages'])->middleware('permission:messages.view');
            Route::prefix('messages')->group(function (): void {
                Route::patch('/bulk', [AdminResourceController::class, 'updateMessages']);
                Route::delete('/bulk', [AdminResourceController::class, 'destroyMessages']);
                Route::put('/{message}', [AdminResourceController::class, 'updateMessageStatus']);
                Route::delete('/{message}', [AdminResourceController::class, 'destroyMessage']);
            });
            Route::prefix('comments')->group(function (): void {
                Route::get('/', [ArticleCommentController::class, 'adminIndex'])->middleware('permission:comments.manage');
                Route::put('/{comment}', [ArticleCommentController::class, 'updateStatus'])->middleware('permission:comments.manage');
                Route::delete('/{comment}', [ArticleCommentController::class, 'destroy'])->middleware('permission:comments.manage');
            });
            Route::get('/notifications', [AdminResourceController::class, 'notifications'])
                ->middleware('permission:notifications.view');
            Route::get('/activity-logs', [AdminResourceController::class, 'activityLogs'])
                ->middleware('permission:logs.view');
            Route::prefix('activity-logs')->group(function (): void {
                Route::post('/prune', [AdminResourceController::class, 'pruneActivityLogs']);
                Route::delete('/', [AdminResourceController::class, 'resetActivityLogs']);
            });
            Route::get('/activity-logs-export', [AdminResourceController::class, 'exportLogs'])
                ->middleware(['permission:reports.export', 'throttle:10,1']);

            // محتواهای پویا که با نام منبع در مسیر مشخص می‌شوند
            Route::get('/content-resources', [AdminContentController::class, 'resources']);
            Route::get('/content-schema/{resource}', [AdminContentController::class, 'schema'])
                ->where('resource', 'categories|product-categories|machinery-categories|faqs|services|machinery|departments|team|partners|articles|article-categories|pages|banners|kpis|notification-templates|notification-groups');
            Route::get('/{resource}', [AdminContentController::class, 'index'])
                ->where('resource', 'categories|product-categories|machinery-categories|faqs|services|machinery|departments|team|partners|articles|article-categories|pages|banners|kpis|notification-templates|notification-groups');
            Route::patch('/{resource}/bulk', [AdminContentController::class, 'bulkUpdate'])
                ->where('resource', 'articles|machinery');
            Route::delete('/{resource}/bulk', [AdminContentController::class, 'bulkDestroy'])
                ->where('resource', 'articles|machinery');
            Route::get('/{resource}/{id}', [AdminContentController::class, 'show'])
                ->where('resource', 'categories|product-categories|machinery-categories|faqs|services|machinery|departments|team|partners|articles|article-categories|pages|banners|kpis|notification-templates|notification-groups')
                ->whereNumber('id');
            Route::post('/{resource}', [AdminContentController::class, 'store'])
                ->where('resource', 'categories|product-categories|machinery-categories|faqs|services|machinery|departments|team|partners|articles|article-categories|pages|banners|kpis|notification-templates|notification-groups');
            Route::put('/{resource}/{id}', [AdminContentController::class, 'update'])
                ->where('resource', 'categories|product-categories|machinery-categories|faqs|services|machinery|departments|team|partners|articles|article-categories|pages|banners|kpis|notification-templates|notification-groups')
                ->whereNumber('id');
            Route::delete('/{resource}/{id}', [AdminContentController::class, 'destroy'])
                ->where('resource', 'categories|product-categories|machinery-categories|faqs|services|machinery|departments|team|partners|articles|article-categories|pages|banners|kpis|notification-templates|notification-groups')
                ->whereNumber('id');
        });
    });
});
