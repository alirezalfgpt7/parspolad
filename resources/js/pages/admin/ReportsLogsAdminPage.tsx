import React, { useEffect, useRef, useState } from 'react';
import { Eraser, FileSpreadsheet, ScrollText, Trash2 } from 'lucide-react';
import { apiBlob, apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { ActivityLog } from '../../types/index.ts';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';

const LOG_PAGE_SIZES = [5, 10, 20, 50] as const;

export const ReportsLogsAdminPage: React.FC = () => {
  const { addToast, user, language } = useAppStore();
  const isEnglish = language === 'en';
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [logTotal, setLogTotal] = useState(0);
  const [perPage, setPerPage] = useState<number>(50);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsRefreshVersion, setLogsRefreshVersion] = useState(0);
  const [logMaintenanceAction, setLogMaintenanceAction] = useState<'prune' | 'reset' | null>(null);
  const [maintainingLogs, setMaintainingLogs] = useState(false);
  const isSuperAdmin = ['super-admin', 'super_admin'].includes(user?.role ?? '');
  const logsRequest = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const maintainLogs = async () => {
    if (!logMaintenanceAction) return;
    setMaintainingLogs(true);
    try {
      const response = await apiRequest<{ deleted: number; retention_months?: number }>(
        logMaintenanceAction === 'prune' ? '/admin/activity-logs/prune' : '/admin/activity-logs',
        { method: logMaintenanceAction === 'prune' ? 'POST' : 'DELETE' },
      );
      addToast(
        'success',
        logMaintenanceAction === 'prune'
          ? isEnglish
            ? `${response.deleted} logs older than ${response.retention_months} months were deleted.`
            : `${response.deleted} لاگ قدیمی‌تر از ${response.retention_months} ماه حذف شد.`
          : isEnglish ? `${response.deleted} logs were reset.` : `${response.deleted} لاگ ریست شد.`,
      );
      setLogMaintenanceAction(null);
      setPage(1);
      setLogsRefreshVersion((version) => version + 1);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : isEnglish ? 'Log cleanup failed.' : 'پاک‌سازی لاگ‌ها ناموفق بود.');
    } finally {
      setMaintainingLogs(false);
    }
  };

  useEffect(() => {
    let active = true;
    const requestId = ++logsRequest.current;
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      sort_by: sortBy,
      sort_order: sortOrder,
    });
    if (appliedSearch) params.set('q', appliedSearch);
    setLogsLoading(true);
    apiRequest<{ data: ActivityLog[]; meta: { last_page: number; total: number } }>(`/admin/activity-logs?${params.toString()}`)
      .then((response) => {
        if (active && requestId === logsRequest.current) {
          setLogs(response.data);
          setLastPage(response.meta.last_page);
          setLogTotal(response.meta.total);
        }
      })
      .catch((error: unknown) => {
        if (active && requestId === logsRequest.current) {
          addToast('error', error instanceof Error ? error.message : isEnglish ? 'Failed to load activity logs.' : 'دریافت گزارش فعالیت‌ها ناموفق بود.');
        }
      })
      .finally(() => {
        if (active && requestId === logsRequest.current) setLogsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, perPage, appliedSearch, sortBy, sortOrder, logsRefreshVersion, addToast]);

  const exportLogs = async () => {
    try {
      const blob = await apiBlob('/admin/activity-logs-export');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'parspolad-activity-logs.xlsx';
      a.click();
      URL.revokeObjectURL(url);
      addToast('success', isEnglish ? 'Activity log spreadsheet downloaded.' : 'گزارش اکسل لاگ‌ها دانلود شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : isEnglish ? 'Failed to download the report.' : 'دانلود فایل گزارش ناموفق بود.');
    }
  };

  const cols: Column<ActivityLog>[] = [
    { key: 'user', hideable: true, header: isEnglish ? 'User' : 'کاربر', render: (l) => <span className="font-semibold text-(--theme-text)">{l.user_name}</span> },
    { key: 'action', sortKey: 'description', header: isEnglish ? 'Event' : 'رویداد', render: (l) => <span className="font-mono text-xs text-(--theme-primary-ink)">{l.action}</span> },
    { key: 'subject', hideable: true, header: isEnglish ? 'Section / subject' : 'بخش / موضوع', render: (l) => <span>{l.subject_type} · {l.subject_label}</span> },
    { key: 'ip', hideable: true, header: 'IP', render: (l) => <span className="font-mono text-xs">{l.ip_address}</span> },
    { key: 'date', sortKey: 'created_at', hideable: true, header: isEnglish ? 'Date and time' : 'زمان', render: (l) => <span className="text-xs text-(--theme-text-muted)">{new Date(l.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}</span> },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ScrollText}
        eyebrow="Reports & activity logs"
        title={isEnglish ? 'System activity logs' : 'لاگ فعالیت‌های سیستم'}
        description={isEnglish ? 'View, export, and clean up system activity logs.' : 'مشاهده، خروجی اکسل و پاک‌سازی لاگ‌های فعالیت سیستم'}
        actions={(
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={() => void exportLogs()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3.5 py-2.5 text-center text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary) focus-visible:ring-offset-2">
            <FileSpreadsheet className="h-4 w-4" />
            <span>{isEnglish ? 'Export logs to Excel' : 'خروجی اکسل لاگ‌ها'}</span>
          </button>
          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => setLogMaintenanceAction('prune')}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-50/60 px-3.5 py-2.5 text-center text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:bg-amber-950/20 dark:text-amber-300 dark:hover:bg-amber-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
              >
                <Eraser className="h-4 w-4" />
                <span>{isEnglish ? 'Prune expired logs' : 'پاک‌سازی لاگ‌های منقضی'}</span>
              </button>
              <button
                type="button"
                onClick={() => setLogMaintenanceAction('reset')}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-sm transition hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isEnglish ? 'Reset all logs' : 'ریست همه لاگ‌ها'}</span>
              </button>
            </>
          )}
          </div>
        )}
      />

      <DataTable
        data={logs}
        columns={cols}
        rowKey={(log) => log.id}
        tableLabel={isEnglish ? 'System activity report' : 'گزارش فعالیت‌های سیستم'}
        pageSize={perPage}
        pageSizeOptions={LOG_PAGE_SIZES}
        onPageSizeChange={(size) => {
          setPerPage(size);
          setPage(1);
        }}
        currentPage={page}
        lastPage={lastPage}
        total={logTotal}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder={isEnglish ? 'Search users or events...' : 'جست‌وجوی کاربر یا رویداد...'}
        searchLabel={isEnglish ? 'Search activity logs' : 'جست‌وجو در گزارش فعالیت'}
        sortBy={sortBy}
        sortDirection={sortOrder}
        onSortChange={(field, direction) => {
          setSortBy(field);
          setSortOrder(direction);
          setPage(1);
        }}
        loading={logsLoading}
        emptyText={appliedSearch
          ? isEnglish ? 'No events match this search.' : 'رویدادی با این جست‌وجو پیدا نشد.'
          : isEnglish ? 'There are no activity logs to display.' : 'گزارش فعالیتی برای نمایش وجود ندارد.'}
      />
      <ConfirmDialog
        open={logMaintenanceAction !== null}
        onClose={() => setLogMaintenanceAction(null)}
        onConfirm={() => void maintainLogs()}
        title={logMaintenanceAction === 'reset'
          ? isEnglish ? 'Reset all activity logs' : 'ریست کامل لاگ‌های فعالیت'
          : isEnglish ? 'Prune expired logs' : 'پاک‌سازی لاگ‌های منقضی'}
        message={
          logMaintenanceAction === 'reset'
            ? isEnglish
              ? 'All activity logs will be permanently deleted. This action is only available to super admins and cannot be undone.'
              : 'همه لاگ‌های فعالیت برای همیشه حذف می‌شوند. این عملیات فقط برای سوپر ادمین است و قابل بازگشت نیست.'
            : isEnglish
              ? 'Logs older than the retention period configured in settings will be deleted. Continue?'
              : 'لاگ‌های قدیمی‌تر از مدت نگهداری انتخاب‌شده در تنظیمات حذف می‌شوند. ادامه می‌دهید؟'
        }
        confirmLabel={logMaintenanceAction === 'reset'
          ? isEnglish ? 'Delete all logs' : 'حذف همه لاگ‌ها'
          : isEnglish ? 'Prune expired logs' : 'پاک‌سازی لاگ‌های منقضی'}
        loading={maintainingLogs}
      />
    </div>
  );
};
