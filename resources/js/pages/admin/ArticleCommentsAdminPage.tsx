import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';

type CommentStatus = 'pending' | 'approved' | 'rejected';

interface ArticleComment {
  id: number;
  author_name: string;
  body: string;
  status: CommentStatus;
  created_at: string;
  article: { slug: string; title_fa: string; title_en?: string | null } | null;
}

export const ArticleCommentsAdminPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const statusLabels: Record<CommentStatus, string> = {
    pending: text('در انتظار بررسی', 'Pending review'),
    approved: text('منتشرشده', 'Published'),
    rejected: text('ردشده', 'Rejected'),
  };
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<CommentStatus | 'all'>('pending');
  const [deleteTarget, setDeleteTarget] = useState<ArticleComment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async (targetPage = page) => {
    const query = new URLSearchParams({ page: String(targetPage), per_page: '20' });
    if (statusFilter !== 'all') query.set('status', statusFilter);
    const response = await apiRequest<{ data: ArticleComment[]; meta: { last_page: number } }>(`/admin/comments?${query}`);
    if (targetPage > response.meta.last_page) {
      setPage(Math.max(1, response.meta.last_page));
      return;
    }
    setComments(response.data);
    setLastPage(response.meta.last_page);
  };

  useEffect(() => {
    load(page).catch((error: unknown) => {
      addToast('error', error instanceof Error ? error.message : text('دریافت دیدگاه‌ها ناموفق بود.', 'Failed to load comments.'));
    });
  }, [statusFilter, page]);

  const moderate = async (comment: ArticleComment, status: CommentStatus) => {
    try {
      await apiRequest(`/admin/comments/${comment.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await load();
      addToast('success', isEnglish ? `Comment status changed to “${statusLabels[status]}”.` : `وضعیت دیدگاه «${statusLabels[status]}» شد.`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('تغییر وضعیت دیدگاه ناموفق بود.', 'Failed to update comment status.'));
    }
  };

  const deleteComment = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await apiRequest(`/admin/comments/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await load();
      addToast('success', text('دیدگاه حذف شد.', 'Comment deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف دیدگاه ناموفق بود.', 'Failed to delete comment.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={MessageCircle}
        eyebrow="Content moderation"
        title={text('مدیریت دیدگاه‌های مقالات', 'Article comments')}
        description={text('دیدگاه‌ها تا زمان تأیید مدیر برای بازدیدکنندگان نمایش داده نمی‌شوند.', 'Comments remain hidden from visitors until approved by an administrator.')}
        actions={(
          <div className="flex min-w-52 items-center gap-2 text-xs text-(--theme-text)">
            <span className="shrink-0">{text('وضعیت', 'Status')}</span>
            <SearchableSelect
              ariaLabel={text('فیلتر وضعیت دیدگاه‌ها', 'Filter comment status')}
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value as CommentStatus | 'all');
                setPage(1);
              }}
              options={[
                { value: 'pending', label: statusLabels.pending },
                { value: 'approved', label: statusLabels.approved },
                { value: 'rejected', label: statusLabels.rejected },
                { value: 'all', label: text('همه', 'All') },
              ]}
              compact
              className="min-w-0 flex-1"
            />
          </div>
        )}
      />

      {comments.length === 0 ? (
        <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-8 text-center text-sm text-(--theme-text-muted) shadow-(--theme-card-shadow)">
          {text('دیدگاهی در این وضعیت وجود ندارد.', 'No comments with this status.')}
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <article key={comment.id} className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-(--theme-text)">{comment.author_name}</h2>
                    <span className="rounded-full border border-(--theme-border) bg-(--theme-surface-muted) px-2.5 py-0.5 text-[10px] text-(--theme-text-muted)">
                      {statusLabels[comment.status]}
                    </span>
                  </div>
                  <time className="mt-1 block text-[11px] text-(--theme-text-muted)">
                    {new Date(comment.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}
                  </time>
                </div>
                {comment.article && (
                  <Link to={`/news/${comment.article.slug}`} target="_blank" className="text-xs font-semibold text-(--theme-link) hover:underline">
                    {isEnglish ? comment.article.title_en?.trim() || comment.article.title_fa : comment.article.title_fa}
                  </Link>
                )}
              </div>
              <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-7 text-(--theme-text)">
                {comment.body}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {comment.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => moderate(comment, 'approved')}
                    className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    {text('تأیید و انتشار', 'Approve & publish')}
                  </button>
                )}
                {comment.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => moderate(comment, 'rejected')}
                    className="rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-700 dark:text-amber-300"
                  >
                    {text('رد دیدگاه', 'Reject comment')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(comment)}
                  className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900 dark:text-red-400"
                >
                  {text('حذف', 'Delete')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Pagination page={page} lastPage={lastPage} onChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteComment}
        message={text('آیا از حذف این دیدگاه اطمینان دارید؟', 'Are you sure you want to delete this comment?')}
        loading={deleting}
      />
    </div>
  );
};
