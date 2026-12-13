import React, { useEffect, useRef, useState } from 'react';
import { Award, ArrowUpRight, CalendarDays, CopyPlus, FileBadge, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { apiRequest, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { License } from '../../types/index.ts';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { PersianDatePicker } from '../../components/ui/PersianDatePicker.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { InlineLoader } from '../../components/common/InlineLoader.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { localizedText } from '../../utils/i18n.ts';
import { Link } from 'react-router-dom';

const licenseFormSchema = z.object({
  code: z.string().trim().min(1, 'کد استاندارد الزامی است.').max(80),
  title_fa: z.string().trim().min(1, 'عنوان فارسی الزامی است.').max(255),
  title_en: z.string().trim().min(1, 'عنوان انگلیسی الزامی است.').max(255),
  issuer_fa: z.string().trim().min(1, 'مرجع فارسی الزامی است.').max(255),
  issuer_en: z.string().trim().min(1, 'مرجع انگلیسی الزامی است.').max(255),
  issue_date: z.string().trim().max(30).nullable().optional(),
  expiry_date: z.string().max(30).nullable().optional(),
  category: z.enum(['iso', 'api', 'knowledge_based', 'association']),
  image_url: z.string().trim().min(1, 'تصویر گواهینامه الزامی است.').max(255),
  document_url: z.string().max(255).nullable().optional(),
  requires_auth: z.boolean().optional(),
});

type PaginatedResponse<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
};
type LicenseListRow = Pick<
  License,
  'id' | 'code' | 'title_fa' | 'title_en' | 'issuer_fa' | 'issuer_en' | 'issue_date' | 'expiry_date' | 'category' | 'image_url'
>;
const PAGE_SIZES = [5, 10, 20, 50] as const;

export const LicensesAdminPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const categoryLabels: Record<License['category'], string> = {
    iso: 'ISO',
    api: 'API',
    knowledge_based: text('دانش‌بنیان', 'Knowledge-based'),
    association: text('انجمن‌ها', 'Associations'),
  };
  const [licenses, setLicenses] = useState<LicenseListRow[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [perPage, setPerPage] = useState<number>(10);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('issue_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [editorLoading, setEditorLoading] = useState(false);
  const [licenseModal, setLicenseModal] = useState<Partial<License> | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedLicenseIds, setSelectedLicenseIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const editRequest = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      sort_by: sortBy,
      sort_dir: sortDir,
    });
    if (appliedSearch) params.set('q', appliedSearch);

    setLoading(true);
    apiRequest<PaginatedResponse<LicenseListRow>>(`/admin/licenses?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        if (page > response.meta.last_page) {
          setPage(Math.max(1, response.meta.last_page));
          return;
        }
        setLicenses(response.data);
        setLastPage(response.meta.last_page);
        setTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : text('بارگذاری گواهینامه‌ها ناموفق بود.', 'Failed to load certificates.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, perPage, appliedSearch, sortBy, sortDir, refresh, addToast]);

  const openEditor = async (license: LicenseListRow) => {
    const requestId = ++editRequest.current;
    setLicenseModal(null);
    setEditorLoading(true);
    try {
      const response = await apiRequest<{ data: License }>(`/admin/licenses/${license.id}`);
      if (editRequest.current === requestId) setLicenseModal(response.data);
    } catch (error) {
      if (editRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری جزئیات گواهینامه ناموفق بود.', 'Failed to load certificate details.'));
      }
    } finally {
      if (editRequest.current === requestId) setEditorLoading(false);
    }
  };

  const closeEditor = () => {
    editRequest.current += 1;
    setLicenseModal(null);
    setEditorLoading(false);
  };

  const duplicateLicense = async (license: LicenseListRow) => {
    const requestId = ++editRequest.current;
    setLicenseModal(null);
    setEditorLoading(true);
    try {
      const response = await apiRequest<{ data: License }>(`/admin/licenses/${license.id}`);
      if (editRequest.current === requestId) {
        setLicenseModal({
          ...response.data,
          id: undefined,
          code: '',
          document_url: response.data.requires_auth ? undefined : response.data.document_url,
        });
        if (response.data.requires_auth && response.data.document_url) {
          addToast('info', text(
            'فایل محدود به دسترسی در نسخهٔ جدید کپی نشد؛ برای حفظ امنیت، آن را دوباره بارگذاری کنید.',
            'The restricted file was not copied; re-upload it to preserve access controls.',
          ));
        }
      }
    } catch (error) {
      if (editRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری اطلاعات برای کپی گواهینامه ناموفق بود.', 'Failed to load certificate for duplication.'));
      }
    } finally {
      if (editRequest.current === requestId) setEditorLoading(false);
    }
  };

  const saveLicense = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!licenseModal) return;
    const parsed = licenseFormSchema.safeParse(licenseModal);
    if (!parsed.success) {
      addToast('error', parsed.error.issues[0]?.message ?? text('اطلاعات گواهینامه معتبر نیست.', 'Certificate information is invalid.'));
      return;
    }
    try {
      await apiRequest(
        licenseModal.id ? `/admin/licenses/${licenseModal.id}` : '/admin/licenses',
        { method: licenseModal.id ? 'PUT' : 'POST', body: JSON.stringify(parsed.data) },
      );
      setLicenseModal(null);
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('گواهینامه ذخیره شد.', 'Certificate saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره گواهینامه ناموفق بود.', 'Failed to save certificate.'));
    }
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/licenses/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      setSelectedLicenseIds((ids) => ids.filter((id) => id !== deleteId));
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('گواهینامه حذف شد.', 'Certificate deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گواهینامه ناموفق بود.', 'Failed to delete certificate.'));
    } finally {
      setDeleting(false);
    }
  };

  const deleteSelectedLicenses = async () => {
    if (selectedLicenseIds.length === 0) return;
    setBulkDeleting(true);
    try {
      await apiRequest('/admin/licenses/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedLicenseIds }),
      });
      setSelectedLicenseIds([]);
      setBulkDeleteOpen(false);
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('گواهینامه‌های انتخاب‌شده حذف شدند.', 'Selected certificates were deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی گواهینامه‌ها ناموفق بود.', 'Failed to delete selected certificates.'));
    } finally {
      setBulkDeleting(false);
    }
  };

  const renderLicenseActions = (row: LicenseListRow) => (
    <div className="flex items-center justify-end gap-2">
      <Link to="/licenses" target="_blank" rel="noreferrer" aria-label={`${text('مشاهده گواهینامه‌ها در سایت', 'View certificates on site')} ${localizedText(language, row.title_fa, row.title_en)}`} title={text('مشاهده در سایت', 'View on site')} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)">
        <ArrowUpRight className="h-4 w-4" />
      </Link>
      <button type="button" onClick={() => void duplicateLicense(row)} aria-label={`${text('ساخت نسخهٔ جدید از', 'Duplicate')} ${localizedText(language, row.title_fa, row.title_en)}`} title={text('کپی و ساخت گواهینامه مشابه', 'Duplicate certificate')} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300">
        <CopyPlus className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => openEditor(row)} aria-label={`${text('ویرایش', 'Edit')} ${localizedText(language, row.title_fa, row.title_en)}`} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-text)">
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => setDeleteId(row.id)} aria-label={`${text('حذف', 'Delete')} ${localizedText(language, row.title_fa, row.title_en)}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const columns: Column<LicenseListRow>[] = [
    {
      key: 'image',
      header: text('تصویر', 'Image'),
      className: 'whitespace-nowrap',
      render: (row) => row.image_url ? (
        <img
          src={mediaUrl(row.image_url)}
          alt={`${text('تصویر', 'Image')} ${localizedText(language, row.title_fa, row.title_en)}`}
          loading="lazy"
          className="h-12 w-16 rounded-lg border border-(--theme-border) object-cover"
        />
      ) : <span className="text-xs text-(--theme-text-muted)">—</span>,
    },
    { key: 'code', sortKey: 'code', header: text('کد استاندارد', 'Standard code'), className: 'min-w-[130px]', render: (row) => <span dir="ltr" className="font-mono text-xs font-semibold">{row.code}</span> },
    { key: 'title', sortKey: isEnglish ? 'title_en' : 'title_fa', header: text('عنوان گواهینامه', 'Certificate title'), className: 'min-w-[180px]', render: (row) => <span className="font-semibold">{localizedText(language, row.title_fa, row.title_en)}</span> },
    { key: 'issuer', sortKey: isEnglish ? 'issuer_en' : 'issuer_fa', hideable: true, header: text('مرجع صادرکننده', 'Issuer'), className: 'hidden md:table-cell min-w-[150px]', render: (row) => localizedText(language, row.issuer_fa, row.issuer_en) },
    { key: 'category', sortKey: 'category', hideable: true, header: text('دسته', 'Category'), className: 'whitespace-nowrap', render: (row) => <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-xs">{categoryLabels[row.category]}</span> },
    { key: 'issue', sortKey: 'issue_date', hideable: true, header: text('تاریخ صدور', 'Issue date'), className: 'hidden sm:table-cell whitespace-nowrap', render: (row) => row.issue_date || '—' },
    { key: 'expiry', hideable: true, header: text('انقضا', 'Expiry'), className: 'hidden lg:table-cell whitespace-nowrap', render: (row) => row.expiry_date || text('بدون انقضا', 'No expiry') },
    {
      key: 'actions',
      header: text('عملیات', 'Actions'),
      align: 'end',
      className: 'whitespace-nowrap',
      render: renderLicenseActions,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Award}
        eyebrow="Licenses workspace"
        title={text('مدیریت گواهینامه‌ها و استانداردها', 'Certificates & standards')}
        description={text('فهرست جدولی، جست‌وجو و بارگذاری صفحه‌ای؛ نمایش کارتی گواهینامه‌ها در سایت عمومی باقی می‌ماند.', 'Search and manage certificates in a paginated table; the public certificate cards are unchanged.')}
        actions={(
          <button
            type="button"
            onClick={() => setLicenseModal({
              code: 'ISO-9001',
              title_fa: '',
              title_en: '',
              issuer_fa: '',
              issuer_en: '',
              issue_date: null,
              category: 'iso',
              image_url: '/storage/certificates/iso-9001.jpg',
              requires_auth: false,
            })}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-5 py-2.5 text-sm font-bold text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover)"
          >
            <Plus className="h-4 w-4" />
            {text('افزودن گواهینامه', 'Add certificate')}
          </button>
        )}
      />

      <DataTable
        data={licenses}
        columns={columns}
        rowKey={(row) => row.id}
        selectedRowKeys={selectedLicenseIds}
        onSelectedRowKeysChange={(keys) => setSelectedLicenseIds(keys.map(Number))}
        selectionLabel={(row) => `${text('انتخاب گواهینامه', 'Select certificate')} ${localizedText(language, row.title_fa, row.title_en)}`}
        selectAllLabel={text('انتخاب گواهینامه‌های این صفحه', 'Select certificates on this page')}
        actions={selectedLicenseIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-(--theme-text-muted)">
              {text(`${selectedLicenseIds.length} گواهینامه انتخاب شده`, `${selectedLicenseIds.length} certificates selected`)}
            </span>
            <button type="button" onClick={() => setBulkDeleteOpen(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">
              <Trash2 className="h-4 w-4" />
              {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
            </button>
          </div>
        ) : null}
        tableLabel={text('فهرست گواهینامه‌ها', 'Certificates list')}
        pageSize={perPage}
        pageSizeOptions={PAGE_SIZES}
        onPageSizeChange={(size) => {
          setPerPage(size);
          setPage(1);
        }}
        currentPage={page}
        lastPage={lastPage}
        total={total}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(value) => {
          setSelectedLicenseIds([]);
          setSearch(value);
        }}
        searchPlaceholder={text('جست‌وجوی عنوان، کد یا مرجع...', 'Search title, code, or issuer...')}
        searchLabel={text('جست‌وجوی گواهینامه‌ها', 'Search certificates')}
        sortBy={sortBy}
        sortDirection={sortDir}
        onSortChange={(field, direction) => {
          setSortBy(field);
          setSortDir(direction);
          setPage(1);
        }}
        loading={loading}
        emptyText={appliedSearch
          ? text('گواهینامه‌ای با این جست‌وجو پیدا نشد.', 'No certificates match this search.')
          : text('هنوز گواهینامه‌ای ثبت نشده است.', 'No certificates have been added yet.')}
        mobileRenderer={(row, visibleColumnKeys) => {
          const visibleColumns = new Set(visibleColumnKeys);

          return (
            <AdminMobileRecordCard
              title={visibleColumns.has('title') ? localizedText(language, row.title_fa, row.title_en) : undefined}
              subtitle={visibleColumns.has('code') && (
                <span dir="ltr" className="block text-start font-mono font-semibold">{row.code}</span>
              )}
              image={visibleColumns.has('image') ? (
                row.image_url ? (
                  <img
                    src={mediaUrl(row.image_url)}
                    alt={`${text('تصویر', 'Image')} ${localizedText(language, row.title_fa, row.title_en)}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : <span className="text-xs text-(--theme-text-muted)">—</span>
              ) : undefined}
              badge={visibleColumns.has('category') && (
                <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-xs text-(--theme-text)">
                  {categoryLabels[row.category]}
                </span>
              )}
              actions={visibleColumns.has('actions') && renderLicenseActions(row)}
              fields={[
                ...(visibleColumns.has('issuer') ? [{ key: 'issuer', label: text('مرجع صادرکننده', 'Issuer'), value: localizedText(language, row.issuer_fa, row.issuer_en) }] : []),
                ...(visibleColumns.has('issue') ? [{ key: 'issue', label: text('تاریخ صدور', 'Issue date'), value: row.issue_date || '—' }] : []),
                ...(visibleColumns.has('expiry') ? [{ key: 'expiry', label: text('انقضا', 'Expiry'), value: row.expiry_date || text('بدون انقضا', 'No expiry') }] : []),
              ]}
            />
          );
        }}
      />

      <TabbedFormModal
        open={Boolean(licenseModal) || editorLoading}
        onClose={closeEditor}
        title={editorLoading ? text('بارگذاری گواهینامه', 'Loading certificate') : licenseModal?.id ? text('ویرایش گواهینامه', 'Edit certificate') : text('افزودن گواهینامه', 'Add certificate')}
        tabs={[
          { id: 'details', label: text('اطلاعات گواهینامه', 'Certificate details'), icon: <FileText className="h-4 w-4" /> },
          { id: 'classification', label: text('دسته و تاریخ', 'Category & dates'), icon: <CalendarDays className="h-4 w-4" /> },
          { id: 'files', label: text('مدارک', 'Files'), icon: <FileBadge className="h-4 w-4" /> },
        ]}
        onSubmit={saveLicense}
        submitLabel={text('ذخیره گواهینامه', 'Save certificate')}
        loadingContent={editorLoading ? <InlineLoader label={text('در حال دریافت جزئیات گواهینامه...', 'Loading certificate details...')} /> : undefined}
      >
        {licenseModal && !editorLoading && (
          <>
            <TabbedFormPanel id="details">
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('کد استاندارد *', 'Standard code *')}</span>
              <input required placeholder={text('مثل API 6A', 'e.g. API 6A')} value={licenseModal.code || ''} onChange={(event) => setLicenseModal({ ...licenseModal, code: event.target.value })} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('عنوان فارسی *', 'Title (Persian) *')}</span>
              <input required value={licenseModal.title_fa || ''} onChange={(event) => setLicenseModal({ ...licenseModal, title_fa: event.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('عنوان انگلیسی *', 'Title (English) *')}</span>
              <input required value={licenseModal.title_en || ''} onChange={(event) => setLicenseModal({ ...licenseModal, title_en: event.target.value })} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('مرجع صادرکننده (فارسی) *', 'Issuer (Persian) *')}</span>
              <input required value={licenseModal.issuer_fa || ''} onChange={(event) => setLicenseModal({ ...licenseModal, issuer_fa: event.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('مرجع صادرکننده (انگلیسی) *', 'Issuer (English) *')}</span>
              <input required value={licenseModal.issuer_en || ''} onChange={(event) => setLicenseModal({ ...licenseModal, issuer_en: event.target.value })} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            </TabbedFormPanel>
            <TabbedFormPanel id="classification">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block min-w-0 text-xs text-(--theme-text)">
                <span className="mb-1.5 block">{text('تاریخ صدور (اختیاری)', 'Issue date (optional)')}</span>
                <PersianDatePicker value={licenseModal.issue_date || ''} onChange={(issue_date) => setLicenseModal({ ...licenseModal, issue_date: issue_date || null })} />
              </label>
              <label className="block min-w-0 text-xs text-(--theme-text)">
                <span className="mb-1.5 block">{text('تاریخ انقضا (اختیاری)', 'Expiry date (optional)')}</span>
                <PersianDatePicker value={licenseModal.expiry_date || ''} onChange={(expiry_date) => setLicenseModal({ ...licenseModal, expiry_date: expiry_date || null })} />
              </label>
            </div>
            <SearchableSelect
              label={text('دسته', 'Category')}
              options={[
                { value: 'iso', label: 'ISO' },
                { value: 'api', label: 'API' },
                { value: 'knowledge_based', label: text('دانش‌بنیان', 'Knowledge-based') },
                { value: 'association', label: text('انجمن‌ها', 'Associations') },
              ]}
              value={licenseModal.category || 'iso'}
              onChange={(value) => setLicenseModal({ ...licenseModal, category: value as License['category'] })}
            />
            </TabbedFormPanel>
            <TabbedFormPanel id="files">
            <FileUploader
              folder="certificates"
              currentUrl={licenseModal.image_url || licenseModal.document_url || undefined}
              label={text('تصویر یا PDF گواهینامه', 'Certificate image or PDF')}
              requiresAuth={licenseModal.requires_auth ?? false}
              onUploaded={(url) => setLicenseModal({
                ...licenseModal,
                document_url: url,
                image_url: url.endsWith('.pdf') ? (licenseModal.image_url || '/storage/certificates/iso-9001.jpg') : url,
              })}
            />
            <label className="flex items-center gap-2 text-xs text-(--theme-text)">
              <input type="checkbox" checked={licenseModal.requires_auth ?? false} onChange={(event) => setLicenseModal({ ...licenseModal, requires_auth: event.target.checked })} />
              {text('فایل گواهینامه فقط برای کاربران مجاز قابل دریافت باشد', 'Restrict the certificate file to authorized users')}
            </label>
            </TabbedFormPanel>
          </>
        )}
      </TabbedFormModal>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        message={text('آیا از حذف این گواهینامه اطمینان دارید؟', 'Are you sure you want to delete this certificate?')}
        loading={deleting}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={deleteSelectedLicenses}
        message={text(
          `${selectedLicenseIds.length} گواهینامه انتخاب‌شده حذف نرم خواهند شد. ادامه می‌دهید؟`,
          `${selectedLicenseIds.length} selected certificates will be soft-deleted. Continue?`,
        )}
        loading={bulkDeleting}
      />
    </div>
  );
};
