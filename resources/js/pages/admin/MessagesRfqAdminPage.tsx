import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { ContactMessage } from '../../types/index.ts';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { MessageSquare, Trash2 } from 'lucide-react';

const MESSAGE_PAGE_SIZES = [5, 10, 20, 50] as const;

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
  const [loading, setLoading] = useState(false);
  const loadRequest = useRef(0);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);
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
  }, [page, perPage, appliedSearch, sortBy, sortOrder]);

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

  const messageActions = (message: ContactMessage) => canManageMessages ? (
    <button
      type="button"
      onClick={() => setDeleteTarget(message)}
      aria-label={`${text('حذف پیام', 'Delete message')} ${message.name}`}
      className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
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
        }}
        currentPage={page}
        lastPage={lastPage}
        total={total}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder={text('جست‌وجوی فرستنده، موضوع یا شرکت...', 'Search sender, subject, or company...')}
        searchLabel={text('جست‌وجوی پیام‌ها', 'Search messages')}
        sortBy={sortBy}
        sortDirection={sortOrder}
        onSortChange={(field, direction) => {
          setSortBy(field);
          setSortOrder(direction);
          setPage(1);
        }}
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
    </div>
  );
};
