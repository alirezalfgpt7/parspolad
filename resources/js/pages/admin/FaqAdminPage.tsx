import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CircleHelp, CopyPlus, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { ColorPicker } from '../../components/ui/ColorPicker.tsx';
import { Modal } from '../../components/ui/Modal.tsx';

interface FaqItem {
  id: number;
  question_fa: string;
  question_en?: string | null;
  answer_fa: string;
  answer_en?: string | null;
  color: string;
  sort_order: number;
  is_active: boolean;
  show_in_live_chat: boolean;
}

const emptyFaq = {
  question_fa: '',
  question_en: '',
  answer_fa: '',
  answer_en: '',
  color: '#B91C1C',
  sort_order: 0,
  is_active: true,
  show_in_live_chat: false,
};
const faqSchema = z.object({
  question_fa: z.string().trim().min(1, 'پرسش الزامی است.').max(500, 'پرسش نمی‌تواند بیش از ۵۰۰ نویسه باشد.'),
  question_en: z.string().max(500, 'پرسش انگلیسی نمی‌تواند بیش از ۵۰۰ نویسه باشد.').optional(),
  answer_fa: z.string().trim().min(1, 'پاسخ الزامی است.').max(10000, 'پاسخ بیش از حد طولانی است.'),
  answer_en: z.string().max(10000, 'پاسخ انگلیسی بیش از حد طولانی است.').optional(),
  color: z.string().regex(/^#[\da-fA-F]{6}$/, 'رنگ باید کد هگزادسیمال معتبر باشد.'),
  sort_order: z.number().int().min(0, 'ترتیب نمی‌تواند منفی باشد.'),
  is_active: z.boolean(),
  show_in_live_chat: z.boolean(),
});
type FaqForm = z.infer<typeof faqSchema>;

export const FaqAdminPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [items, setItems] = useState<FaqItem[]>([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<FaqItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const requestId = useRef(0);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FaqForm>({ resolver: zodResolver(faqSchema), defaultValues: emptyFaq });

  const load = useCallback(async (targetPage = page, targetSearch = search, targetPerPage = perPage) => {
    const currentRequestId = ++requestId.current;
    const params = new URLSearchParams({
      page: String(targetPage),
      per_page: String(targetPerPage),
    });
    if (targetSearch.trim()) params.set('search', targetSearch.trim());
    const response = await apiRequest<{ data: FaqItem[]; meta: { last_page: number; total: number } }>(
      `/admin/faqs?${params.toString()}`,
    );
    if (currentRequestId !== requestId.current) return;
    if (targetPage > response.meta.last_page) {
      setPage(Math.max(1, response.meta.last_page));
      return;
    }
    setItems(response.data);
    setLastPage(response.meta.last_page);
    setTotal(response.meta.total);
  }, [page, perPage, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load().catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('بارگذاری سوالات ناموفق بود.', 'Failed to load FAQs.')));
    }, search.trim() ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [addToast, load, search]);

  const save = async (values: FaqForm) => {
    setFormError('');
    try {
      await apiRequest(editing ? `/admin/faqs/${editing}` : '/admin/faqs', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(values),
      });
      reset(emptyFaq);
      setEditing(null);
      setFormOpen(false);
      await load();
      addToast('success', text('سوال متداول ذخیره شد.', 'FAQ saved.'));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : text('ذخیره سوال ناموفق بود.', 'Failed to save FAQ.'));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await apiRequest(`/admin/faqs/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      await load();
      addToast('success', text('سوال متداول حذف نرم شد.', 'FAQ soft-deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف سوال ناموفق بود.', 'Failed to delete FAQ.'));
    }
  };

  const edit = (item: FaqItem) => {
    setFormError('');
    setEditing(item.id);
    reset({
      question_fa: item.question_fa,
      question_en: item.question_en || '',
      answer_fa: item.answer_fa,
      answer_en: item.answer_en || '',
      color: item.color || '#B91C1C',
      sort_order: item.sort_order,
      is_active: item.is_active,
      show_in_live_chat: item.show_in_live_chat,
    });
    setFormOpen(true);
  };

  const duplicate = (item: FaqItem) => {
    setFormError('');
    setEditing(null);
    reset({
      question_fa: item.question_fa,
      question_en: item.question_en || '',
      answer_fa: item.answer_fa,
      answer_en: item.answer_en || '',
      color: item.color || '#B91C1C',
      sort_order: item.sort_order,
      is_active: item.is_active,
      show_in_live_chat: item.show_in_live_chat,
    });
    setFormOpen(true);
  };

  const openCreateForm = () => {
    setFormError('');
    setEditing(null);
    reset(emptyFaq);
    setFormOpen(true);
  };

  const renderFaqActions = (item: FaqItem) => (
    <div className="flex items-center justify-end gap-2">
      <Link
        to="/faq"
        target="_blank"
        rel="noreferrer"
        className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
        aria-label={`${text('مشاهده سوالات در سایت', 'View FAQs on site')} ${isEnglish ? item.question_en?.trim() || item.question_fa : item.question_fa}`}
        title={text('مشاهده در سایت', 'View on site')}
      >
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={() => duplicate(item)}
        className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
        aria-label={`${text('ساخت نسخهٔ جدید از', 'Duplicate')} ${isEnglish ? item.question_en?.trim() || item.question_fa : item.question_fa}`}
        title={text('کپی و ساخت سوال مشابه', 'Duplicate FAQ')}
      >
        <CopyPlus className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => edit(item)}
        className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
        aria-label={`${text('ویرایش', 'Edit')} ${isEnglish ? item.question_en?.trim() || item.question_fa : item.question_fa}`}
        title={text('ویرایش', 'Edit')}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setDeleting(item)}
        className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/40"
        aria-label={`${text('حذف', 'Delete')} ${isEnglish ? item.question_en?.trim() || item.question_fa : item.question_fa}`}
        title={text('حذف', 'Delete')}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  const closeForm = () => {
    if (isSubmitting) return;
    setFormOpen(false);
    setEditing(null);
    setFormError('');
    reset(emptyFaq);
  };

  const columns: Column<FaqItem>[] = [
    {
      key: 'question',
      header: text('پرسش', 'Question'),
      className: 'min-w-52 max-w-80',
      render: (item) => <span className="font-semibold">{isEnglish ? item.question_en?.trim() || item.question_fa : item.question_fa}</span>,
    },
    {
      key: 'answer',
      header: text('پاسخ', 'Answer'),
      className: 'min-w-64 max-w-xl',
      render: (item) => {
        const answer = isEnglish ? item.answer_en?.trim() || item.answer_fa : item.answer_fa;
        return <p className="line-clamp-2 whitespace-pre-wrap text-xs leading-6 text-(--theme-text-muted)" title={answer}>{answer}</p>;
      },
    },
    {
      key: 'status',
      header: text('وضعیت', 'Status'),
      className: 'min-w-32',
      render: (item) => (
        <div className="space-y-1 text-xs">
          <span className={item.is_active ? 'text-emerald-700 dark:text-emerald-400' : 'text-(--theme-text-muted)'}>
            {item.is_active ? text('فعال', 'Active') : text('غیرفعال', 'Inactive')}
          </span>
          <span className="block text-(--theme-text-muted)">
            {item.show_in_live_chat ? text('در گفتگوی زنده', 'Shown in live chat') : text('فقط FAQ', 'FAQ only')}
          </span>
        </div>
      ),
    },
    {
      key: 'order',
      header: text('ترتیب', 'Order'),
      className: 'w-20',
      render: (item) => <span className="tabular-nums">{item.sort_order.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}</span>,
    },
    {
      key: 'actions',
      header: text('عملیات', 'Actions'),
      align: 'end',
      className: 'whitespace-nowrap',
      hideable: false,
      render: renderFaqActions,
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={CircleHelp}
        eyebrow="FAQ workspace"
        title={text('مدیریت سوالات متداول', 'Manage FAQs')}
        description={text('پرسش‌ها و پاسخ‌های منتشرشده در صفحهٔ سوالات متداول را مدیریت کنید.', 'Manage questions and answers published on the FAQ page.')}
        actions={(
          <button type="button" onClick={openCreateForm} className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-3 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {text('افزودن سوال', 'Add FAQ')}
          </button>
        )}
      />
      <div className="space-y-5">
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? text('ویرایش سوال متداول', 'Edit FAQ') : text('افزودن سوال متداول', 'Add FAQ')}
        size="lg"
        mobileFullHeight
      >
      <form onSubmit={handleSubmit(save)} className="space-y-4">
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">{text('پرسش فارسی *', 'Question (Persian) *')}</span>
          <input maxLength={500} {...register('question_fa')} placeholder={text('پرسش فارسی', 'Question (Persian)')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.question_fa && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.question_fa.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">{text('پاسخ فارسی *', 'Answer (Persian) *')}</span>
          <textarea maxLength={10000} rows={6} {...register('answer_fa')} placeholder={text('پاسخ فارسی', 'Answer (Persian)')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.answer_fa && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.answer_fa.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">{text('پرسش انگلیسی', 'Question (English)')}</span>
          <input maxLength={500} dir="ltr" {...register('question_en')} placeholder="Question" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.question_en && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.question_en.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">{text('پاسخ انگلیسی', 'Answer (English)')}</span>
          <textarea maxLength={10000} rows={6} dir="ltr" {...register('answer_en')} placeholder="Answer" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.answer_en && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.answer_en.message}</span>}
        </label>
        <ColorPicker
          label={text('رنگ نمایش پرسش', 'Question display color')}
          value={watch('color')}
          onChange={(color) => setValue('color', color, { shouldDirty: true, shouldValidate: true })}
        />
        <div className="flex flex-wrap items-center gap-4 text-(--theme-text)">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('is_active')} className="accent-(--theme-primary)" />{text('فعال', 'Active')}</label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('show_in_live_chat')} className="accent-(--theme-primary)" />
            {text('نمایش در گفتگوی زنده', 'Show in live chat')}
          </label>
          <label className="flex items-center gap-2 text-sm">{text('ترتیب', 'Order')}
            <input type="number" min={0} {...register('sort_order', { valueAsNumber: true })} className="w-24 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-2 py-1 text-(--theme-input-text)" />
          </label>
          {errors.sort_order && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.sort_order.message}</span>}
        </div>
        {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{formError}</p>}
        <div className="flex gap-2">
          <button disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-60"><Save className="h-4 w-4" />{text('ذخیره', 'Save')}</button>
          <button type="button" onClick={closeForm} disabled={isSubmitting} className="rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-sm text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-60">{text('انصراف', 'Cancel')}</button>
        </div>
      </form>
      </Modal>

        <DataTable
          data={items}
          columns={columns}
          rowKey={(item) => item.id}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            if (page !== 1) setPage(1);
          }}
          searchPlaceholder={text('جست‌وجو در پرسش‌ها و پاسخ‌ها...', 'Search questions and answers...')}
          searchLabel={text('جست‌وجو در سوالات متداول', 'Search FAQs')}
          pageSize={perPage}
          onPageSizeChange={(value) => {
            setPerPage(value);
            setPage(1);
          }}
          currentPage={page}
          lastPage={lastPage}
          total={total}
          onPageChange={setPage}
          emptyText={text('سوالی برای نمایش وجود ندارد.', 'No FAQs to display.')}
          tableLabel={text('سوالات متداول ثبت‌شده', 'Registered FAQs')}
          columnVisibilityKey="admin-faqs"
          mobileRenderer={(item) => (
            <article className="space-y-3 rounded-xl border border-(--theme-border) border-s-4 bg-(--theme-card-surface) p-3" style={{ borderInlineStartColor: item.color || '#B91C1C' }}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-(--theme-text)">{isEnglish ? item.question_en?.trim() || item.question_fa : item.question_fa}</h3>
                <span className="shrink-0 text-[11px] text-(--theme-text-muted)">{item.is_active ? text('فعال', 'Active') : text('غیرفعال', 'Inactive')}</span>
              </div>
              <p className="line-clamp-3 whitespace-pre-wrap text-xs leading-6 text-(--theme-text-muted)">{isEnglish ? item.answer_en?.trim() || item.answer_fa : item.answer_fa}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--theme-border) pt-2">
                <span className="text-[11px] text-(--theme-text-muted)">
                  {text('ترتیب', 'Order')} {item.sort_order.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} · {item.show_in_live_chat ? text('در گفتگوی زنده', 'Shown in live chat') : text('فقط FAQ', 'FAQ only')}
                </span>
                {renderFaqActions(item)}
              </div>
            </article>
          )}
        />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} message={text('این سوال نرم حذف می‌شود و از سایت عمومی نمایش داده نخواهد شد. ادامه می‌دهید؟', 'This FAQ will be soft-deleted and hidden from the public site. Continue?')} />
      </div>
    </div>
  );
};
