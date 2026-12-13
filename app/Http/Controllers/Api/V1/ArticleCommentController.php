<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreArticleCommentRequest;
use App\Models\Article;
use App\Models\ArticleComment;
use App\Services\InAppNotificationService;
use App\Services\NotificationEventDispatcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ArticleCommentController extends Controller
{
    public function publicIndex(Request $request, string $slug): JsonResponse
    {
        $article = Article::query()->whereNotNull('published_at')->where('slug', $slug)->firstOrFail();
        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $comments = $article->comments()
            ->where('status', 'approved')
            ->whereNull('parent_id')
            ->with(['replies' => fn ($query) => $query
                ->where('status', 'approved')
                ->select(['id', 'parent_id', 'author_name', 'body', 'created_at'])])
            ->oldest()
            ->paginate($perPage, ['id', 'article_id', 'parent_id', 'author_name', 'body', 'created_at'])
            ->withQueryString();

        return $this->paginatedResponse($comments);
    }

    public function store(
        StoreArticleCommentRequest $request,
        string $slug,
        InAppNotificationService $inAppNotifications,
        NotificationEventDispatcher $events,
    ): JsonResponse {
        $article = Article::query()->whereNotNull('published_at')->where('slug', $slug)->firstOrFail();
        $data = $request->safe()->except(['captcha', 'captcha_key', 'website']);
        if (! empty($data['parent_id'])) {
            $validParent = $article->comments()
                ->whereKey($data['parent_id'])
                ->whereNull('parent_id')
                ->where('status', 'approved')
                ->exists();
            if (! $validParent) {
                throw ValidationException::withMessages([
                    'parent_id' => 'پاسخ فقط برای دیدگاه منتشرشده همین مقاله امکان‌پذیر است.',
                ]);
            }
        }

        $comment = $article->comments()->create($data + ['status' => 'pending']);
        $inAppNotifications->notifyUsersWithPermissions(
            eventKey: 'article_comment_received',
            permissions: ['comments.manage'],
            titleFa: 'دیدگاه تازه برای بررسی',
            titleEn: 'New comment awaiting review',
            bodyFa: "دیدگاه تازه‌ای برای مقالهٔ «{$article->title_fa}» از {$comment->author_name} ثبت شد.",
            bodyEn: "A new comment on \"{$article->title_en}\" from {$comment->author_name} is awaiting review.",
        );
        $events->dispatch('article_comment_received', [
            'author_name' => $comment->author_name,
            'article_title' => $article->title_fa,
            'article_slug' => $article->slug,
            'comment_id' => (string) $comment->id,
        ]);

        return response()->json([
            'message' => 'نظر شما پس از بررسی مدیر منتشر خواهد شد.',
        ], 201);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['nullable', 'in:pending,approved,rejected'],
        ]);
        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $comments = ArticleComment::query()
            ->with('article:id,slug,title_fa,title_en')
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status))
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return $this->paginatedResponse($comments);
    }

    public function updateStatus(Request $request, ArticleComment $comment): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,approved,rejected'],
        ]);
        $comment->update([
            'status' => $data['status'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return response()->json(['data' => $comment->fresh()->load('article:id,slug,title_fa,title_en')]);
    }

    public function destroy(ArticleComment $comment): JsonResponse
    {
        $comment->delete();

        return response()->json(['ok' => true]);
    }
}
