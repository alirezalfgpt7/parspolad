import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CircleHelp, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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
  const { addToast } = useAppStore();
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
      load().catch((error: unknown) => addToast('error', error instanceof Error ? error.message : 'بارگذاری سوالات ناموفق بود.'));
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
      addToast('success', 'سوال متداول ذخیره شد.');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'ذخیره سوال ناموفق بود.');
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await apiRequest(`/admin/faqs/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      await load();
      addToast('success', 'سوال متداول حذف نرم شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف سوال ناموفق بود.');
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

  const openCreateForm = () => {
    setFormError('');
    setEditing(null);
    reset(emptyFaq);
    setFormOpen(true);
  };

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
      header: 'پرسش',
      className: 'min-w-52 max-w-80',
      render: (item) => <span className="font-semibold">{item.question_fa}</span>,
    },
    {
      key: 'answer',
      header: 'پاسخ',
      className: 'min-w-64 max-w-xl',
      render: (item) => <p className="line-clamp-2 whitespace-pre-wrap text-xs leading-6 text-(--theme-text-muted)" title={item.answer_fa}>{item.answer_fa}</p>,
    },
    {
      key: 'status',
      header: 'وضعیت',
      className: 'min-w-32',
      render: (item) => (
        <div className="space-y-1 text-xs">
          <span className={item.is_active ? 'text-emerald-700 dark:text-emerald-400' : 'text-(--theme-text-muted)'}>
            {item.is_active ? 'فعال' : 'غیرفعال'}
          </span>
          <span className="block text-(--theme-text-muted)">
            {item.show_in_live_chat ? 'در گفتگوی زنده' : 'فقط FAQ'}
          </span>
        </div>
      ),
    },
    {
      key: 'order',
      header: 'ترتیب',
      className: 'w-20',
      render: (item) => <span className="tabular-nums">{item.sort_order.toLocaleString('fa-IR')}</span>,
    },
    {
      key: 'actions',
      header: 'عملیات',
      className: 'w-36',
      hideable: false,
      render: (item) => (
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => edit(item)} className="inline-flex items-center gap-1 rounded-lg border border-(--theme-border) px-2.5 py-1.5 text-xs text-(--theme-text) hover:bg-(--theme-surface-muted)">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />ویرایش
          </button>
          <button type="button" onClick={() => setDeleting(item)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-700 dark:border-red-900 dark:text-red-400">
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />حذف
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={CircleHelp}
        eyebrow="FAQ workspace"
        title="مدیریت سوالات متداول"
        description="پرسش‌ها و پاسخ‌های منتشرشده در صفحهٔ سوالات متداول را مدیریت کنید."
        actions={(
          <button type="button" onClick={openCreateForm} className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-3 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)">
            <Plus className="h-4 w-4" aria-hidden="true" />
            افزودن سوال
          </button>
        )}
      />
      <div className="space-y-5">
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'ویرایش سوال متداول' : 'افزودن سوال متداول'}
        size="lg"
        mobileFullHeight
      >
      <form onSubmit={handleSubmit(save)} className="space-y-4">
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">پرسش *</span>
          <input maxLength={500} {...register('question_fa')} placeholder="پرسش" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.question_fa && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.question_fa.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">پاسخ *</span>
          <textarea maxLength={10000} rows={6} {...register('answer_fa')} placeholder="پاسخ" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.answer_fa && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.answer_fa.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">پرسش انگلیسی</span>
          <input maxLength={500} dir="ltr" {...register('question_en')} placeholder="Question" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.question_en && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.question_en.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-(--theme-text)">پاسخ انگلیسی</span>
          <textarea maxLength={10000} rows={6} dir="ltr" {...register('answer_en')} placeholder="Answer" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
          {errors.answer_en && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.answer_en.message}</span>}
        </label>
        <ColorPicker
          label="رنگ نمایش پرسش"
          value={watch('color')}
          onChange={(color) => setValue('color', color, { shouldDirty: true, shouldValidate: true })}
        />
        <div className="flex flex-wrap items-center gap-4 text-(--theme-text)">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('is_active')} className="accent-(--theme-primary)" />فعال</label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('show_in_live_chat')} className="accent-(--theme-primary)" />
            نمایش در گفتگوی زنده
          </label>
          <label className="flex items-center gap-2 text-sm">ترتیب
            <input type="number" min={0} {...register('sort_order', { valueAsNumber: true })} className="w-24 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-2 py-1 text-(--theme-input-text)" />
          </label>
          {errors.sort_order && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.sort_order.message}</span>}
        </div>
        {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{formError}</p>}
        <div className="flex gap-2">
          <button disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-60"><Save className="h-4 w-4" />ذخیره</button>
          <button type="button" onClick={closeForm} disabled={isSubmitting} className="rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-sm text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-60">انصراف</button>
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
          searchPlaceholder="جست‌وجو در پرسش‌ها و پاسخ‌ها..."
          searchLabel="جست‌وجو در سوالات متداول"
          pageSize={perPage}
          onPageSizeChange={(value) => {
            setPerPage(value);
            setPage(1);
          }}
          currentPage={page}
          lastPage={lastPage}
          total={total}
          onPageChange={setPage}
          emptyText="سوالی برای نمایش وجود ندارد."
          tableLabel="سوالات متداول ثبت‌شده"
          columnVisibilityKey="admin-faqs"
          mobileRenderer={(item) => (
            <article className="space-y-3 rounded-xl border border-(--theme-border) border-s-4 bg-(--theme-card-surface) p-3" style={{ borderInlineStartColor: item.color || '#B91C1C' }}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-(--theme-text)">{item.question_fa}</h3>
                <span className="shrink-0 text-[11px] text-(--theme-text-muted)">{item.is_active ? 'فعال' : 'غیرفعال'}</span>
              </div>
              <p className="line-clamp-3 whitespace-pre-wrap text-xs leading-6 text-(--theme-text-muted)">{item.answer_fa}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--theme-border) pt-2">
                <span className="text-[11px] text-(--theme-text-muted)">
                  ترتیب {item.sort_order.toLocaleString('fa-IR')} · {item.show_in_live_chat ? 'در گفتگوی زنده' : 'فقط FAQ'}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => edit(item)} className="inline-flex items-center gap-1 rounded-lg border border-(--theme-border) px-2.5 py-1.5 text-xs text-(--theme-text)">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />ویرایش
                  </button>
                  <button type="button" onClick={() => setDeleting(item)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-700 dark:border-red-900 dark:text-red-400">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />حذف
                  </button>
                </div>
              </div>
            </article>
          )}
        />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} message="این سوال نرم حذف می‌شود و از سایت عمومی نمایش داده نخواهد شد. ادامه می‌دهید؟" />
      </div>
    </div>
  );
};
