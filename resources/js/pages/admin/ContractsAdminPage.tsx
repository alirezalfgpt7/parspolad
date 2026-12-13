import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CopyPlus, FileSpreadsheet, FileText, Paperclip, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Contract } from '../../types/index.ts';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { InlineLoader } from '../../components/common/InlineLoader.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { localizedText } from '../../utils/i18n.ts';
import { Link } from 'react-router-dom';

const contractFormSchema = z.object({
  contract_number: z.string().trim().min(1, 'شماره قرارداد الزامی است.').max(120),
  title_fa: z.string().trim().min(1, 'عنوان فارسی الزامی است.').max(255),
  title_en: z.string().trim().min(1, 'عنوان انگلیسی الزامی است.').max(255),
  client_fa: z.string().trim().min(1, 'نام فارسی کارفرما الزامی است.').max(255),
  client_en: z.string().trim().min(1, 'نام انگلیسی کارفرما الزامی است.').max(255),
  amount_billion_irr: z.number().min(0, 'مبلغ نمی‌تواند منفی باشد.'),
  start_year: z.number().int().min(1348).max(1450).nullable().optional(),
  end_year: z.number().int().min(1348).max(1450).nullable().optional(),
  status: z.enum(['active', 'completed', 'pending', 'archived']),
  scope_fa: z.string().nullable().optional(),
  scope_en: z.string().nullable().optional(),
  document_url: z.string().max(255).nullable().optional(),
  requires_auth: z.boolean().optional(),
}).superRefine((contract, context) => {
  if (
    contract.start_year !== null
    && contract.start_year !== undefined
    && contract.end_year !== null
    && contract.end_year !== undefined
    && contract.end_year < contract.start_year
  ) {
    context.addIssue({
      code: 'custom',
      path: ['end_year'],
      message: 'سال پایان نمی‌تواند پیش از سال آغاز باشد.',
    });
  }
});

type PaginatedResponse<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
};
type ContractListRow = Pick<
  Contract,
  'id' | 'contract_number' | 'title_fa' | 'title_en' | 'client_fa' | 'client_en' | 'amount_billion_irr' | 'start_year' | 'end_year' | 'status'
>;
const PAGE_SIZES = [5, 10, 20, 50] as const;

export const ContractsAdminPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const statusLabels: Record<Contract['status'], string> = {
    active: text('فعال', 'Active'),
    completed: text('تکمیل‌شده', 'Completed'),
    pending: text('در انتظار', 'Pending'),
    archived: text('بایگانی', 'Archived'),
  };
  const [contracts, setContracts] = useState<ContractListRow[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [perPage, setPerPage] = useState<number>(10);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('start_year');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [editorLoading, setEditorLoading] = useState(false);
  const [contractModal, setContractModal] = useState<Partial<Contract> | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedContractIds, setSelectedContractIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<Contract['status']>('active');
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const editRequest = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = search.trim();
      if (nextSearch !== appliedSearch) setPage(1);
      setAppliedSearch(nextSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, appliedSearch]);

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
    apiRequest<PaginatedResponse<ContractListRow>>(`/admin/contracts?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        if (page > response.meta.last_page) {
          setPage(Math.max(1, response.meta.last_page));
          return;
        }
        setContracts(response.data);
        setLastPage(response.meta.last_page);
        setTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : text('بارگذاری قراردادها ناموفق بود.', 'Failed to load contracts.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, perPage, appliedSearch, sortBy, sortDir, refresh, addToast]);

  const openEditor = async (contract: ContractListRow) => {
    const requestId = ++editRequest.current;
    setContractModal(null);
    setEditorLoading(true);
    try {
      const response = await apiRequest<{ data: Contract }>(`/admin/contracts/${contract.id}`);
      if (editRequest.current === requestId) setContractModal(response.data);
    } catch (error) {
      if (editRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری جزئیات قرارداد ناموفق بود.', 'Failed to load contract details.'));
      }
    } finally {
      if (editRequest.current === requestId) setEditorLoading(false);
    }
  };

  const closeEditor = () => {
    editRequest.current += 1;
    setContractModal(null);
    setEditorLoading(false);
  };

  const duplicateContract = async (contract: ContractListRow) => {
    const requestId = ++editRequest.current;
    setContractModal(null);
    setEditorLoading(true);
    try {
      const response = await apiRequest<{ data: Contract }>(`/admin/contracts/${contract.id}`);
      if (editRequest.current === requestId) {
        setContractModal({
          ...response.data,
          id: undefined,
          contract_number: '',
          document_url: response.data.requires_auth ? undefined : response.data.document_url,
        });
        if (response.data.requires_auth && response.data.document_url) {
          addToast('info', text(
            'پیوست محدود به دسترسی در نسخهٔ جدید کپی نشد؛ برای حفظ امنیت، آن را دوباره بارگذاری کنید.',
            'The restricted attachment was not copied; re-upload it to preserve access controls.',
          ));
        }
      }
    } catch (error) {
      if (editRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری اطلاعات برای کپی قرارداد ناموفق بود.', 'Failed to load contract for duplication.'));
      }
    } finally {
      if (editRequest.current === requestId) setEditorLoading(false);
    }
  };

  const saveContract = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!contractModal) return;
    const parsed = contractFormSchema.safeParse(contractModal);
    if (!parsed.success) {
      addToast('error', parsed.error.issues[0]?.message ?? text('اطلاعات قرارداد معتبر نیست.', 'Contract information is invalid.'));
      return;
    }
    try {
      await apiRequest(
        contractModal.id ? `/admin/contracts/${contractModal.id}` : '/admin/contracts',
        { method: contractModal.id ? 'PUT' : 'POST', body: JSON.stringify(parsed.data) },
      );
      setContractModal(null);
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('قرارداد ذخیره شد.', 'Contract saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره قرارداد ناموفق بود.', 'Failed to save contract.'));
    }
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/contracts/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      setSelectedContractIds((ids) => ids.filter((id) => id !== deleteId));
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('قرارداد حذف شد.', 'Contract deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف قرارداد ناموفق بود.', 'Failed to delete contract.'));
    } finally {
      setDeleting(false);
    }
  };

  const updateSelectedStatus = async () => {
    if (selectedContractIds.length === 0) return;
    setBulkBusy(true);
    try {
      await apiRequest('/admin/contracts/bulk/status', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selectedContractIds, status: bulkStatus }),
      });
      setSelectedContractIds([]);
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('وضعیت قراردادهای انتخاب‌شده به‌روزرسانی شد.', 'Selected contract statuses were updated.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی گروهی قراردادها ناموفق بود.', 'Failed to update selected contracts.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const deleteSelectedContracts = async () => {
    if (selectedContractIds.length === 0) return;
    setBulkBusy(true);
    try {
      await apiRequest('/admin/contracts/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedContractIds }),
      });
      setSelectedContractIds([]);
      setBulkDeleteOpen(false);
      setPage(1);
      setRefresh((current) => current + 1);
      addToast('success', text('قراردادهای انتخاب‌شده حذف شدند.', 'Selected contracts were deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی قراردادها ناموفق بود.', 'Failed to delete selected contracts.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const renderContractActions = (row: ContractListRow) => (
    <div className="flex items-center justify-end gap-2">
      <Link to="/contracts" target="_blank" rel="noreferrer" aria-label={`${text('مشاهده قراردادها در سایت', 'View contracts on site')} ${localizedText(language, row.title_fa, row.title_en)}`} title={text('مشاهده در سایت', 'View on site')} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)">
        <ArrowUpRight className="h-4 w-4" />
      </Link>
      <button type="button" onClick={() => void duplicateContract(row)} aria-label={`${text('ساخت نسخهٔ جدید از', 'Duplicate')} ${localizedText(language, row.title_fa, row.title_en)}`} title={text('کپی و ساخت قرارداد مشابه', 'Duplicate contract')} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300">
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

  const columns: Column<ContractListRow>[] = [
    { key: 'number', sortKey: 'contract_number', header: text('شماره قرارداد', 'Contract number'), className: 'min-w-[140px]', render: (row) => <span dir="ltr" className="font-mono text-xs">{row.contract_number}</span> },
    { key: 'title', sortKey: isEnglish ? 'title_en' : 'title_fa', header: text('عنوان قرارداد', 'Contract title'), className: 'min-w-[180px]', render: (row) => <span className="font-semibold">{localizedText(language, row.title_fa, row.title_en)}</span> },
    { key: 'client', sortKey: isEnglish ? 'client_en' : 'client_fa', hideable: true, header: text('کارفرما', 'Client'), className: 'hidden md:table-cell min-w-[140px]', render: (row) => localizedText(language, row.client_fa, row.client_en) },
    { key: 'amount', sortKey: 'amount_billion_irr', hideable: true, header: text('مبلغ (میلیارد ریال)', 'Amount (billion IRR)'), className: 'hidden lg:table-cell whitespace-nowrap', render: (row) => Number(row.amount_billion_irr).toLocaleString(isEnglish ? 'en-US' : 'fa-IR') },
    {
      key: 'years',
      sortKey: 'start_year',
      hideable: true,
      header: text('مدت قرارداد', 'Contract period'),
      className: 'whitespace-nowrap',
      render: (row) => row.start_year === null
        ? row.end_year ? text(`تا ${row.end_year}`, `Through ${row.end_year}`) : text('سال نامشخص', 'Year unspecified')
        : `${row.start_year}${row.end_year ? text(` تا ${row.end_year}`, `–${row.end_year}`) : text(' به بعد', ' onward')}`,
    },
    {
      key: 'status',
      sortKey: 'status',
      hideable: true,
      header: text('وضعیت', 'Status'),
      className: 'hidden sm:table-cell whitespace-nowrap',
      render: (row) => <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-xs">{statusLabels[row.status]}</span>,
    },
    {
      key: 'actions',
      header: text('عملیات', 'Actions'),
      align: 'end',
      className: 'whitespace-nowrap',
      render: renderContractActions,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={FileSpreadsheet}
        eyebrow="Contracts workspace"
        title={text('مدیریت قراردادها', 'Contracts')}
        description={text('جست‌وجو، مرتب‌سازی و مدیریت قراردادها با بارگذاری صفحه‌ای.', 'Search, sort, and manage contracts with paginated loading.')}
        actions={(
          <button
            type="button"
            onClick={() => setContractModal({
              contract_number: '',
              title_fa: '',
              title_en: '',
              client_fa: '',
              client_en: '',
              amount_billion_irr: 0,
              start_year: 1404,
              status: 'active',
              scope_fa: '',
              scope_en: '',
              requires_auth: false,
            })}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-5 py-2.5 text-sm font-bold text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover)"
          >
            <Plus className="h-4 w-4" />
            {text('ثبت قرارداد', 'Add contract')}
          </button>
        )}
      />

      <DataTable
        data={contracts}
        columns={columns}
        rowKey={(row) => row.id}
        selectedRowKeys={selectedContractIds}
        onSelectedRowKeysChange={(keys) => setSelectedContractIds(keys.map(Number))}
        selectionLabel={(row) => `${text('انتخاب قرارداد', 'Select contract')} ${localizedText(language, row.title_fa, row.title_en)}`}
        selectAllLabel={text('انتخاب قراردادهای این صفحه', 'Select contracts on this page')}
        actions={selectedContractIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-(--theme-text-muted)">
              {text(`${selectedContractIds.length} قرارداد انتخاب شده`, `${selectedContractIds.length} contracts selected`)}
            </span>
            <select
              aria-label={text('وضعیت گروهی قراردادها', 'Bulk contract status')}
              value={bulkStatus}
              onChange={(event) => setBulkStatus(event.target.value as Contract['status'])}
              className="min-h-9 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2 text-xs text-(--theme-input-text)"
            >
              {(Object.keys(statusLabels) as Contract['status'][]).map((status) => (
                <option key={status} value={status}>{statusLabels[status]}</option>
              ))}
            </select>
            <button type="button" disabled={bulkBusy} onClick={updateSelectedStatus} className="min-h-9 rounded-lg bg-(--theme-btn-bg) px-3 py-1.5 text-xs font-semibold text-(--theme-btn-text) disabled:opacity-50">
              {text('اعمال وضعیت', 'Apply status')}
            </button>
            <button type="button" disabled={bulkBusy} onClick={() => setBulkDeleteOpen(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">
              <Trash2 className="h-4 w-4" />
              {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
            </button>
          </div>
        ) : null}
        tableLabel={text('فهرست قراردادها', 'Contracts list')}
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
          setSelectedContractIds([]);
          setSearch(value);
        }}
        searchPlaceholder={text('جست‌وجوی عنوان، شماره یا کارفرما...', 'Search title, number, or client...')}
        searchLabel={text('جست‌وجوی قراردادها', 'Search contracts')}
        sortBy={sortBy}
        sortDirection={sortDir}
        onSortChange={(field, direction) => {
          setSortBy(field);
          setSortDir(direction);
          setPage(1);
        }}
        loading={loading}
        emptyText={appliedSearch
          ? text('قراردادی با این جست‌وجو پیدا نشد.', 'No contracts match this search.')
          : text('هنوز قراردادی ثبت نشده است.', 'No contracts have been added yet.')}
        mobileRenderer={(row, visibleColumnKeys) => {
          const visibleColumns = new Set(visibleColumnKeys);
          const years = row.start_year === null
            ? row.end_year ? text(`تا ${row.end_year}`, `Through ${row.end_year}`) : text('سال نامشخص', 'Year unspecified')
            : `${row.start_year}${row.end_year ? text(` تا ${row.end_year}`, `–${row.end_year}`) : text(' به بعد', ' onward')}`;

          return (
            <AdminMobileRecordCard
              title={visibleColumns.has('title') ? localizedText(language, row.title_fa, row.title_en) : undefined}
              subtitle={visibleColumns.has('number') && (
                <span dir="ltr" className="block text-start font-mono">{row.contract_number}</span>
              )}
              badge={visibleColumns.has('status') && (
                <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-xs text-(--theme-text)">
                  {statusLabels[row.status]}
                </span>
              )}
              actions={visibleColumns.has('actions') && renderContractActions(row)}
              fields={[
                ...(visibleColumns.has('client') ? [{ key: 'client', label: text('کارفرما', 'Client'), value: localizedText(language, row.client_fa, row.client_en) }] : []),
                ...(visibleColumns.has('amount') ? [{
                  key: 'amount',
                  label: text('مبلغ (میلیارد ریال)', 'Amount (billion IRR)'),
                  value: Number(row.amount_billion_irr).toLocaleString(isEnglish ? 'en-US' : 'fa-IR'),
                }] : []),
                ...(visibleColumns.has('years') ? [{ key: 'years', label: text('مدت قرارداد', 'Contract period'), value: years }] : []),
              ]}
            />
          );
        }}
      />

      <TabbedFormModal
        open={Boolean(contractModal) || editorLoading}
        onClose={closeEditor}
        title={editorLoading ? text('بارگذاری قرارداد', 'Loading contract') : contractModal?.id ? text('ویرایش قرارداد', 'Edit contract') : text('ثبت قرارداد جدید', 'Add new contract')}
        tabs={[
          { id: 'details', label: text('اطلاعات قرارداد', 'Contract details'), icon: <FileText className="h-4 w-4" /> },
          { id: 'terms', label: text('مبلغ و وضعیت', 'Amount & status'), icon: <Settings2 className="h-4 w-4" /> },
          { id: 'attachment', label: text('شرح و پیوست', 'Scope & attachment'), icon: <Paperclip className="h-4 w-4" /> },
        ]}
        onSubmit={saveContract}
        submitLabel={text('ذخیره قرارداد', 'Save contract')}
        loadingContent={editorLoading ? <InlineLoader label={text('در حال دریافت جزئیات قرارداد...', 'Loading contract details...')} /> : undefined}
      >
        {contractModal && !editorLoading && (
          <>
            <TabbedFormPanel id="details">
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('شماره قرارداد *', 'Contract number *')}</span>
              <input required value={contractModal.contract_number || ''} onChange={(event) => setContractModal({ ...contractModal, contract_number: event.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('عنوان قرارداد (فارسی) *', 'Contract title (Persian) *')}</span>
              <input required value={contractModal.title_fa || ''} onChange={(event) => setContractModal({ ...contractModal, title_fa: event.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('عنوان قرارداد (انگلیسی) *', 'Contract title (English) *')}</span>
              <input required value={contractModal.title_en || ''} onChange={(event) => setContractModal({ ...contractModal, title_en: event.target.value })} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('نام کارفرما (فارسی) *', 'Client name (Persian) *')}</span>
              <input required value={contractModal.client_fa || ''} onChange={(event) => setContractModal({ ...contractModal, client_fa: event.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
              <span className="block">{text('نام کارفرما (انگلیسی) *', 'Client name (English) *')}</span>
              <input required value={contractModal.client_en || ''} onChange={(event) => setContractModal({ ...contractModal, client_en: event.target.value })} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            </TabbedFormPanel>
            <TabbedFormPanel id="terms">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs text-(--theme-text-muted)">
                <span className="block">{text('مبلغ (میلیارد ریال)', 'Amount (billion IRR)')}</span>
                <input type="number" min={0} value={contractModal.amount_billion_irr ?? 0} onChange={(event) => setContractModal({ ...contractModal, amount_billion_irr: Number(event.target.value) })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
              </label>
              <label className="block space-y-1 text-xs text-(--theme-text-muted)">
                <span className="block">{text('سال شروع (اختیاری)', 'Start year (optional)')}</span>
                <input type="number" min={1348} max={1450} value={contractModal.start_year ?? ''} onChange={(event) => setContractModal({ ...contractModal, start_year: event.target.value ? Number(event.target.value) : null })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
              </label>
              <label className="block space-y-1 text-xs text-(--theme-text-muted)">
                <span className="block">{text('سال پایان (اختیاری)', 'End year (optional)')}</span>
                <input type="number" min={1348} max={1450} value={contractModal.end_year ?? ''} onChange={(event) => setContractModal({ ...contractModal, end_year: event.target.value ? Number(event.target.value) : null })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
              </label>
              <label className="block space-y-1 text-xs text-(--theme-text-muted)">
                <span className="block">{text('وضعیت', 'Status')}</span>
                <SearchableSelect
                  ariaLabel={text('وضعیت قرارداد', 'Contract status')}
                  value={contractModal.status || 'active'}
                  onChange={(value) => setContractModal({ ...contractModal, status: value as Contract['status'] })}
                  options={[
                    { value: 'active', label: text('فعال', 'Active') },
                    { value: 'completed', label: text('تکمیل‌شده', 'Completed') },
                    { value: 'pending', label: text('در انتظار', 'Pending') },
                    { value: 'archived', label: text('بایگانی', 'Archived') },
                  ]}
                  compact
                />
              </label>
            </div>
            </TabbedFormPanel>
            <TabbedFormPanel id="attachment">
            <label className="block space-y-1 text-xs text-(--theme-text-muted)">
              <span className="block">{text('شرح فارسی قرارداد (اختیاری)', 'Contract scope (Persian, optional)')}</span>
              <textarea value={contractModal.scope_fa || ''} onChange={(event) => setContractModal({ ...contractModal, scope_fa: event.target.value })} rows={3} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <label className="block space-y-1 text-xs text-(--theme-text-muted)">
              <span className="block">{text('شرح انگلیسی قرارداد (اختیاری)', 'Contract scope (English, optional)')}</span>
              <textarea value={contractModal.scope_en || ''} onChange={(event) => setContractModal({ ...contractModal, scope_en: event.target.value })} dir="ltr" rows={3} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)" />
            </label>
            <FileUploader folder="documents" currentUrl={contractModal.document_url || undefined} label={text('پیوست PDF قرارداد', 'Contract PDF attachment')} requiresAuth={contractModal.requires_auth ?? false} onUploaded={(url) => setContractModal({ ...contractModal, document_url: url })} />
            <label className="flex items-center gap-2 text-xs text-(--theme-text)">
              <input type="checkbox" checked={contractModal.requires_auth ?? false} onChange={(event) => setContractModal({ ...contractModal, requires_auth: event.target.checked })} />
              {text('فایل قرارداد فقط برای کاربران مجاز قابل دریافت باشد', 'Restrict the contract file to authorized users')}
            </label>
            </TabbedFormPanel>
          </>
        )}
      </TabbedFormModal>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        message={text('آیا از حذف این قرارداد اطمینان دارید؟', 'Are you sure you want to delete this contract?')}
        loading={deleting}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={deleteSelectedContracts}
        message={text(
          `${selectedContractIds.length} قرارداد انتخاب‌شده حذف نرم خواهند شد. ادامه می‌دهید؟`,
          `${selectedContractIds.length} selected contracts will be soft-deleted. Continue?`,
        )}
        loading={bulkBusy}
      />
    </div>
  );
};
