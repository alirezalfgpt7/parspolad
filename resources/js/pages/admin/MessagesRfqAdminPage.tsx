import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { ContactMessage } from '../../types/index.ts';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { CheckCheck, MessageSquare, Trash2 } from 'lucide-react';

const MESSAGE_PAGE_SIZES = [5, 10, 20, 50] as const;
type MessageTypeFilter = 'all' | 'contact' | 'rfq' | 'ticket';
type MessageStatus = 'new' | 'reviewed' | 'replied';
type TicketStatus = 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed';
type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

interface AdminTicket extends ContactMessage {
  ticket_messages: Array<{ id: number; author_name: string; author_type: string; body: string; is_internal: boolean; created_at: string }>;
  ticket_history: Array<{ id: number; action: string; old_value: Record<string, unknown> | null; new_value: Record<string, unknown> | null; created_at: string }>;
  assignee?: { id: number; name: string } | null;
}

export const MessagesRfqAdminPage: React.FC = () => {
  const { addToast, user, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (fa: string, en: string) => isEnglish ? en : fa;
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [perPage, setPerPage] = useState<number>(10);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [typeFilter, setTypeFilter] = useState<MessageTypeFilter>('all');
  const [loading, setLoading] = useState(false);
  const loadRequest = useRef(0);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<MessageStatus>('reviewed');
  const [bulkTicketStatus, setBulkTicketStatus] = useState<TicketStatus>('in_progress');
  const [bulkPriority, setBulkPriority] = useState<TicketPriority>('normal');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [ticket, setTicket] = useState<AdminTicket | null>(null);
  const [ticketReply, setTicketReply] = useState('');
  const [assigneeIdText, setAssigneeIdText] = useState('');
  const [internalReply, setInternalReply] = useState(false);
  const canManageMessages = Boolean(user?.permissions.includes('messages.manage'));

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = async (targetPage = page) => {
    const requestId = ++loadRequest.current;
    const params = new URLSearchParams({
      page: String(targetPage),
      per_page: String(perPage),
      sort_by: sortBy,
      sort_order: sortOrder,
    });
    if (appliedSearch) params.set('q', appliedSearch);
    if (typeFilter !== 'all') params.set('type', typeFilter);
    setLoading(true);
    try {
      const response = await apiRequest<{ data: ContactMessage[]; meta: { last_page: number; total: number } }>(
        `/admin/messages?${params.toString()}`,
      );
      if (requestId !== loadRequest.current) return;
      if (targetPage > response.meta.last_page) {
        setPage(Math.max(1, response.meta.last_page));
        return;
      }
      setMessages(response.data);
      setLastPage(response.meta.last_page);
      setTotal(response.meta.total);
    } catch (error) {
      if (requestId === loadRequest.current) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری پیام‌ها ناموفق بود.', 'Failed to load messages.'));
      }
    } finally {
      if (requestId === loadRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    void load(page);
  }, [page, perPage, appliedSearch, sortBy, sortOrder, typeFilter]);

  useEffect(() => {
    if (selectedTicketId === null) {
      setTicket(null);
      return;
    }
    apiRequest<{ data: AdminTicket }>(`/admin/tickets/${selectedTicketId}`)
      .then((response) => {
        setTicket(response.data);
        setAssigneeIdText(response.data.assignee_id?.toString() ?? '');
      })
      .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('دریافت گفتگو ناموفق بود.', 'Failed to load conversation.')));
  }, [selectedTicketId, addToast]);

  const updateTicket = async (data: { ticket_status?: string; priority?: string; assignee_id?: number | null }) => {
    if (!ticket) return;
    try {
      const response = await apiRequest<{ data: AdminTicket }>(`/admin/tickets/${ticket.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      setTicket((current) => current ? { ...current, ...response.data } : current);
      addToast('success', text('تنظیمات تیکت بروزرسانی شد.', 'Ticket settings updated.'));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('بروزرسانی تیکت ناموفق بود.', 'Failed to update ticket.'));
    }
  };

  const sendTicketReply = async () => {
    if (!ticket || !ticketReply.trim()) return;
    try {
      const sendResult = await apiRequest<{ email_queued: boolean | null }>(`/admin/tickets/${ticket.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: ticketReply, is_internal: internalReply }),
      });
      setTicketReply('');
      const refreshedTicket = await apiRequest<{ data: AdminTicket }>(`/admin/tickets/${ticket.id}`);
      setTicket(refreshedTicket.data);
      await load();
      addToast(
        'success',
        internalReply
          ? text('یادداشت داخلی ثبت شد.', 'Internal note added.')
          : sendResult.email_queued
            ? text('پاسخ ثبت شد و ایمیل آن در صف ارسال قرار گرفت.', 'Reply added and email queued for delivery.')
            : text('پاسخ ثبت شد، اما ایمیل به‌دلیل آماده‌نبودن تنظیمات ایمیل صف نشد.', 'Reply added, but email was not queued because email settings are incomplete.'),
      );
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ارسال پاسخ تیکت ناموفق بود.', 'Failed to send ticket reply.'));
    }
  };

  const updateMessageStatus = async (message: ContactMessage, status: string) => {
    try {
      await apiRequest(`/admin/messages/${message.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      addToast('success', text('وضعیت پیام بروزرسانی شد.', 'Message status updated.'));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('بروزرسانی پیام ناموفق بود.', 'Failed to update message.'));
    }
  };

  const updateSelectedMessages = async (updates: {
    status?: MessageStatus;
    ticket_status?: TicketStatus;
    priority?: TicketPriority;
  }) => {
    if (selectedMessageIds.length === 0 || bulkBusy) return;
    if (selectedMessageIds.length > 100) {
      addToast('error', text('در هر نوبت حداکثر ۱۰۰ مورد انتخاب کنید.', 'Select no more than 100 records at a time.'));
      return;
    }

    setBulkBusy(true);
    try {
      const response = await apiRequest<{ updated: number }>('/admin/messages/bulk', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selectedMessageIds, ...updates }),
      });
      setSelectedMessageIds([]);
      addToast('success', text(`${response.updated} مورد بروزرسانی شد.`, `${response.updated} records updated.`));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('بروزرسانی گروهی ناموفق بود.', 'Bulk update failed.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const deleteSelectedMessages = async () => {
    if (selectedMessageIds.length === 0 || bulkBusy) return;
    if (selectedMessageIds.length > 100) {
      addToast('error', text('در هر نوبت حداکثر ۱۰۰ مورد انتخاب کنید.', 'Select no more than 100 records at a time.'));
      return;
    }

    setBulkBusy(true);
    try {
      const response = await apiRequest<{ deleted: number }>('/admin/messages/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedMessageIds }),
      });
      setSelectedMessageIds([]);
      setBulkDeleteOpen(false);
      addToast('success', text(`${response.deleted} پیام از فهرست حذف شد.`, `${response.deleted} messages removed from the list.`));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی پیام‌ها ناموفق بود.', 'Bulk message deletion failed.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const messageActions = (message: ContactMessage) => canManageMessages ? (
    <button
      type="button"
      onClick={() => setDeleteTarget(message)}
      disabled={deleting || bulkBusy}
      aria-label={`${text('حذف پیام', 'Delete message')} ${message.name}`}
      className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  ) : null;

  const cols: Column<ContactMessage>[] = [
    {
      key: 'sender',
      sortKey: 'name',
      header: text('فرستنده و شرکت', 'Sender and company'),
      render: (m) => (
        <div>
          <div className="font-bold text-(--theme-text)">{m.name}</div>
          <div className="text-xs text-(--theme-text-muted)">{m.company || m.email} · {m.phone}</div>
        </div>
      ),
    },
    {
      key: 'subject',
      sortKey: 'subject',
      hideable: true,
      header: text('موضوع و شرح', 'Subject and message'),
      render: (m) => (
        <div className="max-w-md">
          <div className="text-xs font-semibold text-(--theme-primary-ink)">{m.type.toUpperCase()} · {m.subject}</div>
          <p className="mt-1 text-xs text-(--theme-text-muted)">{m.message}</p>
        </div>
      ),
    },
    {
      key: 'status',
      sortKey: 'status',
      hideable: true,
      header: text('وضعیت پیگیری', 'Follow-up status'),
      render: (m) => (
        <div className="w-36">
          <SearchableSelect
            portal
            options={[
              { value: 'new', label: text('جدید', 'New') },
              { value: 'reviewed', label: text('بررسی‌شده', 'Reviewed') },
              { value: 'replied', label: text('پاسخ‌داده‌شده', 'Replied') },
            ]}
            value={m.status}
            disabled={!canManageMessages}
            onChange={(val) => void updateMessageStatus(m, val)}
          />
        </div>
      ),
    },
    {
      key: 'ticket',
      hideable: true,
      header: text('پیگیری تیکت / استعلام', 'Ticket / RFQ follow-up'),
      render: (message) => ['ticket', 'rfq'].includes(message.type) ? (
        <div className="space-y-1">
          {message.tracking_number ? (
            <>
              <div dir="ltr" className="font-mono text-[11px] text-(--theme-text-muted)">{message.tracking_number}</div>
              <button type="button" onClick={() => setSelectedTicketId(message.id)} className="text-xs font-semibold text-(--theme-link) hover:underline">
                {text('مشاهدهٔ گفتگو و پاسخ', 'View conversation and reply')}
              </button>
            </>
          ) : (
            <span className="text-[11px] text-(--theme-text-muted)">{text('درخواست قدیمی؛ بدون شمارهٔ پیگیری', 'Legacy request; no tracking number')}</span>
          )}
        </div>
      ) : null,
    },
    {
      key: 'actions',
      header: text('عملیات', 'Actions'),
      render: messageActions,
    },
  ];

  const removeMessage = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/messages/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      addToast('success', text('پیام به‌صورت نرم حذف شد.', 'Message deleted.'));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف پیام ناموفق بود.', 'Failed to delete message.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <AdminPageHeader
        icon={MessageSquare}
        eyebrow="Customer support"
        title={text('مدیریت پیام‌های تماس، استعلام‌های RFQ و تیکت‌ها', 'Contact messages, RFQs, and tickets')}
        description={text('درخواست‌های همکاری و استعلام قیمت، پیام‌های فرم تماس و گفتگوهای پیگیری تیکت را بررسی و پاسخ دهید.', 'Review and respond to business inquiries, RFQs, contact messages, and ticket conversations.')}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-(--theme-text-muted)">
          {text('نوع درخواست را برای مرور و عملیات گروهی محدود کنید.', 'Filter by request type to focus review and bulk actions.')}
        </p>
        <SearchableSelect
          ariaLabel={text('فیلتر نوع پیام', 'Filter message type')}
          value={typeFilter}
          onChange={(value) => {
            setTypeFilter(value as MessageTypeFilter);
            setPage(1);
            setSelectedMessageIds([]);
          }}
          options={[
            { value: 'all', label: text('همهٔ پیام‌ها و تیکت‌ها', 'All messages and tickets') },
            { value: 'contact', label: text('پیام‌های تماس', 'Contact messages') },
            { value: 'rfq', label: 'RFQ' },
            { value: 'ticket', label: text('تیکت‌ها', 'Tickets') },
          ]}
          compact
        />
      </div>
      <DataTable
        data={messages}
        columns={cols}
        rowKey={(message) => message.id}
        tableLabel={text('فهرست پیام‌ها و تیکت‌ها', 'Messages and tickets')}
        pageSize={perPage}
        pageSizeOptions={MESSAGE_PAGE_SIZES}
        onPageSizeChange={(size) => {
          setPerPage(size);
          setPage(1);
          setSelectedMessageIds([]);
        }}
        currentPage={page}
        lastPage={lastPage}
        total={total}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
          setSelectedMessageIds([]);
        }}
        searchPlaceholder={text('جست‌وجوی فرستنده، موضوع یا شرکت...', 'Search sender, subject, or company...')}
        searchLabel={text('جست‌وجوی پیام‌ها', 'Search messages')}
        sortBy={sortBy}
        sortDirection={sortOrder}
        onSortChange={(field, direction) => {
          setSortBy(field);
          setSortOrder(direction);
          setPage(1);
          setSelectedMessageIds([]);
        }}
        selectedRowKeys={canManageMessages ? selectedMessageIds : undefined}
        onSelectedRowKeysChange={canManageMessages
          ? (keys) => setSelectedMessageIds(keys.filter((key): key is number => typeof key === 'number'))
          : undefined}
        selectionLabel={(message) => `${text('انتخاب پیام', 'Select message')}: ${message.name}`}
        selectAllLabel={text('انتخاب پیام‌های این صفحه', 'Select messages on this page')}
        actions={canManageMessages && selectedMessageIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="self-center text-xs text-(--theme-text-muted)">
              {selectedMessageIds.length} {text('انتخاب‌شده', 'selected')}
            </span>
            <SearchableSelect
              ariaLabel={text('وضعیت پیگیری گروهی', 'Bulk follow-up status')}
              value={bulkStatus}
              onChange={(value) => setBulkStatus(value as MessageStatus)}
              disabled={bulkBusy}
              options={[
                { value: 'new', label: text('جدید', 'New') },
                { value: 'reviewed', label: text('بررسی‌شده', 'Reviewed') },
                { value: 'replied', label: text('پاسخ‌داده‌شده', 'Replied') },
              ]}
              compact
            />
            <button
              type="button"
              onClick={() => void updateSelectedMessages({ status: bulkStatus })}
              disabled={bulkBusy}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/5 px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-primary)/10 disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {text('ثبت وضعیت', 'Apply status')}
            </button>
            {typeFilter === 'rfq' || typeFilter === 'ticket' ? (
              <>
                <SearchableSelect
                  ariaLabel={text('وضعیت گروهی RFQ و تیکت', 'Bulk RFQ and ticket status')}
                  value={bulkTicketStatus}
                  onChange={(value) => setBulkTicketStatus(value as TicketStatus)}
                  disabled={bulkBusy}
                  options={[
                    { value: 'open', label: text('باز', 'Open') },
                    { value: 'in_progress', label: text('در حال بررسی', 'In progress') },
                    { value: 'waiting_customer', label: text('منتظر مشتری', 'Waiting for customer') },
                    { value: 'resolved', label: text('حل‌شده', 'Resolved') },
                    { value: 'closed', label: text('بسته', 'Closed') },
                  ]}
                  compact
                />
                <button
                  type="button"
                  onClick={() => void updateSelectedMessages({ ticket_status: bulkTicketStatus })}
                  disabled={bulkBusy}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/5 px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-primary)/10 disabled:opacity-50"
                >
                  {text('ثبت وضعیت تیکت', 'Apply ticket status')}
                </button>
                <SearchableSelect
                  ariaLabel={text('اولویت گروهی RFQ و تیکت', 'Bulk RFQ and ticket priority')}
                  value={bulkPriority}
                  onChange={(value) => setBulkPriority(value as TicketPriority)}
                  disabled={bulkBusy}
                  options={[
                    { value: 'low', label: text('کم', 'Low') },
                    { value: 'normal', label: text('عادی', 'Normal') },
                    { value: 'high', label: text('زیاد', 'High') },
                    { value: 'urgent', label: text('فوری', 'Urgent') },
                  ]}
                  compact
                />
                <button
                  type="button"
                  onClick={() => void updateSelectedMessages({ priority: bulkPriority })}
                  disabled={bulkBusy}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/5 px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-primary)/10 disabled:opacity-50"
                >
                  {text('ثبت اولویت', 'Apply priority')}
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              disabled={bulkBusy}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
            </button>
          </div>
        ) : undefined}
        loading={loading}
        emptyText={appliedSearch
          ? text('پیامی با این جست‌وجو پیدا نشد.', 'No messages match this search.')
          : text('پیامی برای نمایش وجود ندارد.', 'There are no messages to display.')}
        mobileRenderer={(message, visibleColumnKeys) => {
          const visibleColumns = new Set(visibleColumnKeys);
          const isTicket = ['ticket', 'rfq'].includes(message.type);
          return (
            <AdminMobileRecordCard
              title={message.name}
              subtitle={visibleColumns.has('sender') ? (
                <span className="block leading-5">
                  {message.company || '—'}
                  {message.email && <span dir="ltr" className="ms-1 inline-block">{message.email}</span>}
                  {message.phone && <span dir="ltr" className="ms-1 inline-block">{message.phone}</span>}
                </span>
              ) : undefined}
              badge={(
                <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-[11px] font-semibold text-(--theme-text)">
                  {message.type.toUpperCase()}
                </span>
              )}
              actions={visibleColumns.has('actions') && messageActions(message)}
              fields={[
                ...(visibleColumns.has('subject') ? [{
                  key: 'subject',
                  label: text('موضوع و شرح', 'Subject and message'),
                  value: (
                    <div className="space-y-1">
                      <p className="font-semibold text-(--theme-primary-ink)">
                        {message.subject || text('بدون موضوع', 'No subject')}
                      </p>
                      <p className="line-clamp-4 whitespace-pre-wrap break-words text-(--theme-text-muted)">
                        {message.message}
                      </p>
                    </div>
                  ),
                  valueClassName: 'mt-1 text-xs leading-5',
                }] : []),
                ...(visibleColumns.has('status') ? [{
                  key: 'status',
                  label: text('وضعیت پیگیری', 'Follow-up status'),
                  value: (
                    <SearchableSelect
                      compact
                      portal
                      options={[
                        { value: 'new', label: text('جدید', 'New') },
                        { value: 'reviewed', label: text('بررسی‌شده', 'Reviewed') },
                        { value: 'replied', label: text('پاسخ‌داده‌شده', 'Replied') },
                      ]}
                      value={message.status}
                      disabled={!canManageMessages}
                      onChange={(status) => void updateMessageStatus(message, status)}
                    />
                  ),
                  valueClassName: 'mt-1',
                }] : []),
                ...(visibleColumns.has('ticket') && isTicket ? [{
                  key: 'ticket',
                  label: text('پیگیری تیکت / استعلام', 'Ticket / RFQ follow-up'),
                  value: message.tracking_number ? (
                    <div className="space-y-1">
                      <span dir="ltr" className="block text-start font-mono">{message.tracking_number}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedTicketId(message.id)}
                        className="text-xs font-semibold text-(--theme-link) hover:underline"
                      >
                        {text('مشاهدهٔ گفتگو و پاسخ', 'View conversation and reply')}
                      </button>
                    </div>
                  ) : text('درخواست قدیمی؛ بدون شمارهٔ پیگیری', 'Legacy request; no tracking number'),
                  valueClassName: 'mt-1 text-xs',
                }] : []),
              ]}
            />
          );
        }}
      />
      {ticket && (
        <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-(--theme-text)">{ticket.subject}</h2>
              <p className="mt-1 text-xs text-(--theme-text-muted)">{ticket.tracking_number} · {ticket.name} · {ticket.email} · {ticket.phone}</p>
            </div>
            <button type="button" onClick={() => setSelectedTicketId(null)} className="text-xs text-(--theme-text-muted) hover:underline">{text('بستن', 'Close')}</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <SearchableSelect
              ariaLabel={text('وضعیت تیکت', 'Ticket status')}
              value={ticket.ticket_status ?? 'open'}
              onChange={(ticket_status) => updateTicket({ ticket_status })}
              disabled={!canManageMessages}
              options={[
                { value: 'open', label: text('باز', 'Open') },
                { value: 'in_progress', label: text('در حال بررسی', 'In progress') },
                { value: 'waiting_customer', label: text('منتظر مشتری', 'Waiting for customer') },
                { value: 'resolved', label: text('حل‌شده', 'Resolved') },
                { value: 'closed', label: text('بسته', 'Closed') },
              ]}
              compact
            />
            <SearchableSelect
              ariaLabel={text('اولویت تیکت', 'Ticket priority')}
              value={ticket.priority ?? 'normal'}
              onChange={(priority) => updateTicket({ priority })}
              disabled={!canManageMessages}
              options={[
                { value: 'low', label: text('کم', 'Low') },
                { value: 'normal', label: text('عادی', 'Normal') },
                { value: 'high', label: text('زیاد', 'High') },
                { value: 'urgent', label: text('فوری', 'Urgent') },
              ]}
              compact
            />
            <div className="flex gap-2">
              <input type="number" min="1" value={assigneeIdText} disabled={!canManageMessages} onChange={(event) => setAssigneeIdText(event.target.value)} placeholder={text('شناسه مسئول', 'Assignee ID')} className="min-w-0 flex-1 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
              <button type="button" disabled={!canManageMessages} onClick={() => updateTicket({ assignee_id: assigneeIdText ? Number(assigneeIdText) : null })} className="rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50">{text('ثبت مسئول', 'Assign')}</button>
            </div>
          </div>
          <div className="max-h-80 space-y-3 overflow-auto">
            {ticket.ticket_messages?.map((message) => (
              <article key={message.id} className={`rounded-xl p-3 text-sm ${message.is_internal ? 'border border-amber-300/60 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100' : 'border border-(--theme-border) bg-(--theme-surface-muted) text-(--theme-text)'}`}>
                <div className="mb-1 flex justify-between text-xs text-(--theme-text-muted)"><span>{message.author_name}{message.is_internal ? ` · ${text('داخلی', 'Internal')}` : ''}</span><time>{new Date(message.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}</time></div>
                <p className="whitespace-pre-wrap">{message.body}</p>
              </article>
            ))}
          </div>
          {canManageMessages && (
            <div className="space-y-2">
              <textarea value={ticketReply} onChange={(event) => setTicketReply(event.target.value)} rows={3} placeholder={text('پاسخ یا یادداشت داخلی', 'Reply or internal note')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
              <label className="flex items-center gap-2 text-xs text-(--theme-text)"><input type="checkbox" checked={internalReply} onChange={(event) => setInternalReply(event.target.checked)} className="accent-(--theme-primary)" />{text('یادداشت داخلی (برای مشتری نمایش داده نشود)', 'Internal note (hidden from customer)')}</label>
              <button type="button" onClick={sendTicketReply} disabled={!ticketReply.trim()} className="rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-50">{text('ثبت پاسخ', 'Send reply')}</button>
            </div>
          )}
          {ticket.ticket_history?.length > 0 && (
            <details className="text-xs text-(--theme-text)">
              <summary className="cursor-pointer font-semibold">{text('تاریخچه تغییرات', 'Change history')}</summary>
              <ul className="mt-2 space-y-1 text-(--theme-text-muted)">{ticket.ticket_history.map((event) => <li key={event.id}>{event.action} · {new Date(event.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}</li>)}</ul>
            </details>
          )}
        </section>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={removeMessage}
        loading={deleting}
        message={text('این پیام به‌صورت نرم حذف می‌شود و از فهرست خارج خواهد شد. ادامه می‌دهید؟', 'This message will be soft-deleted and removed from the list. Continue?')}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={deleteSelectedMessages}
        loading={bulkBusy}
        title={text('حذف گروهی پیام‌ها', 'Bulk delete messages')}
        message={text(
          `${selectedMessageIds.length} پیام به‌صورت نرم حذف می‌شود؛ سابقهٔ تیکت‌ها حفظ خواهد شد. ادامه می‌دهید؟`,
          `${selectedMessageIds.length} messages will be soft-deleted; ticket history will be preserved. Continue?`,
        )}
      />
    </div>
  );
};
