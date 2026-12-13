import React, { useCallback, useEffect, useState } from 'react';
import { Mail, MessageSquareText, RefreshCw, Search, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { useConfirmDialog } from '../../hooks/useConfirmDialog.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import { localizedText } from '../../utils/i18n.ts';

interface Recipient {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  group: { id: number; name_fa: string; name_en?: string | null } | null;
  is_active: boolean;
}

interface EventData {
  recipients: Recipient[];
  channels: { email_ready: boolean; sms_ready: boolean };
}

interface CustomNotificationHistory {
  id: number;
  channel: 'email' | 'sms';
  subject: string | null;
  body: string;
  recipient_names: string[];
  recipient_ids: number[] | null;
  recipient_count: number;
  status: 'queueing' | 'queued' | 'failed' | 'partially_queued';
  is_sample: boolean;
  created_at: string;
}

const INPUT_CLASS = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)';

export const CustomNotificationPanel: React.FC = () => {
  const addToast = useAppStore((state) => state.addToast);
  const language = useAppStore((state) => state.language);
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [channels, setChannels] = useState<EventData['channels'] | null>(null);
  const [channel, setChannel] = useState<'email' | 'sms'>('email');
  const [recipientIds, setRecipientIds] = useState<number[]>([]);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [history, setHistory] = useState<CustomNotificationHistory[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);
  const [historyChannel, setHistoryChannel] = useState<'all' | 'email' | 'sms'>('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | CustomNotificationHistory['status']>('all');
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<number[]>([]);
  const [historyActionBusy, setHistoryActionBusy] = useState(false);
  const [historyLastPage, setHistoryLastPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadHistory = useCallback(async (
    targetPage = historyPage,
    targetPageSize = historyPageSize,
    targetChannel = historyChannel,
    targetStatus = historyStatusFilter,
  ) => {
    setHistoryLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        per_page: String(targetPageSize),
      });
      if (targetChannel !== 'all') params.set('channel', targetChannel);
      if (targetStatus !== 'all') params.set('status', targetStatus);
      const response = await apiRequest<{
        data: CustomNotificationHistory[];
        meta: { last_page: number; total: number };
      }>(`/admin/events/history?${params}`);
      if (targetPage > response.meta.last_page) {
        setHistoryPage(Math.max(1, response.meta.last_page));
        return;
      }
      setHistory(response.data);
      setHistoryLastPage(response.meta.last_page);
      setHistoryTotal(response.meta.total);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('دریافت تاریخچهٔ پیام‌ها ناموفق بود.', 'Failed to load message history.'));
    } finally {
      setHistoryLoading(false);
    }
  }, [addToast, historyChannel, historyPage, historyPageSize, historyStatusFilter, isEnglish]);

  useEffect(() => {
    let active = true;
    apiRequest<EventData>('/admin/events')
      .then((response) => {
        if (!active) return;
        setRecipients(response.recipients);
        setChannels(response.channels);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : text('دریافت اطلاعات ارسال پیام ناموفق بود.', 'Failed to load message delivery settings.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const eligibleRecipients = recipients.filter((recipient) =>
    recipient.is_active && (channel === 'email' ? Boolean(recipient.email) : Boolean(recipient.phone)),
  );
  const groupOptions = Array.from(new Map(
    eligibleRecipients.map((recipient) => [
      recipient.group ? String(recipient.group.id) : 'none',
      recipient.group
        ? localizedText(language, recipient.group.name_fa, recipient.group.name_en)
        : text('بدون گروه', 'Ungrouped'),
    ]),
  ), ([value, label]) => ({ value, label }));
  const filteredRecipients = eligibleRecipients
    .filter((recipient) => {
      const groupMatches = groupFilter === 'all'
        || (groupFilter === 'none' ? recipient.group === null : String(recipient.group?.id) === groupFilter);
      const groupName = recipient.group
        ? localizedText(language, recipient.group.name_fa, recipient.group.name_en)
        : text('بدون گروه', 'Ungrouped');
      const searchText = [recipient.name, recipient.email ?? '', recipient.phone ?? '', groupName]
        .join(' ')
        .toLocaleLowerCase();
      return groupMatches && searchText.includes(recipientSearch.trim().toLocaleLowerCase());
    })
    .sort((first, second) => {
      const firstGroup = first.group ? localizedText(language, first.group.name_fa, first.group.name_en) : '';
      const secondGroup = second.group ? localizedText(language, second.group.name_fa, second.group.name_en) : '';
      return firstGroup.localeCompare(secondGroup) || first.name.localeCompare(second.name);
    });
  const selectedRecipients = recipients.filter((recipient) => recipientIds.includes(recipient.id));

  const historyStatus = (item: CustomNotificationHistory) => {
    const statusCopy = {
      queueing: text('در حال صف', 'Queueing'),
      queued: text('در صف ارسال', 'Queued'),
      failed: text('ناموفق', 'Failed'),
      partially_queued: text('صف ناقص', 'Partially queued'),
    }[item.status];
    const statusClass = item.status === 'failed'
      ? 'bg-red-500/10 text-red-700'
      : item.status === 'partially_queued'
        ? 'bg-amber-500/10 text-amber-700'
        : 'bg-emerald-500/10 text-emerald-700';

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass}`}>{statusCopy}</span>
      </div>
    );
  };

  const historyItemActions = (item: CustomNotificationHistory) => {
    const canRequeue = !item.is_sample && Boolean(item.recipient_ids?.length) && item.status !== 'queueing';
    const messageName = item.subject || text('پیامک سفارشی', 'Custom SMS');

    return (
      <div className="flex items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => void requeueHistoryItem(item)}
          disabled={!canRequeue || historyActionBusy}
          title={canRequeue ? text('ارسال مجدد به صف', 'Queue again') : text('اطلاعات لازم برای ارسال مجدد موجود نیست.', 'Not enough recipient data to requeue.')}
          aria-label={`${text('ارسال مجدد به صف', 'Queue again')}: ${messageName}`}
          className="grid h-9 w-9 place-items-center rounded-lg border border-emerald-500/20 bg-emerald-500/5 text-emerald-700 transition hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void deleteHistoryItem(item)}
          disabled={historyActionBusy}
          title={text('حذف از تاریخچه', 'Delete from history')}
          aria-label={`${text('حذف از تاریخچه', 'Delete from history')}: ${messageName}`}
          className="grid h-9 w-9 place-items-center rounded-lg border border-red-500/20 bg-red-500/5 text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  };

  const historyColumns: Column<CustomNotificationHistory>[] = [
    {
      key: 'created_at',
      header: text('زمان', 'Date'),
      render: (item) => <span className="whitespace-nowrap text-xs text-(--theme-text-muted)">
        {new Date(item.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}
      </span>,
    },
    {
      key: 'channel',
      header: text('کانال', 'Channel'),
      render: (item) => <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-[10px] font-semibold">
        {item.channel === 'email' ? text('ایمیل', 'Email') : text('پیامک', 'SMS')}
      </span>,
    },
    {
      key: 'message',
      header: text('پیام', 'Message'),
      render: (item) => (
        <div className="min-w-52">
          <div className="font-semibold text-(--theme-text)">{item.subject || text('پیامک سفارشی', 'Custom SMS')}</div>
          <p title={item.body} className="mt-1 line-clamp-2 max-w-xl whitespace-pre-wrap text-xs text-(--theme-text-muted)">{item.body}</p>
        </div>
      ),
    },
    {
      key: 'recipients',
      header: text('مخاطبان', 'Recipients'),
      render: (item) => (
        <div className="max-w-48 text-xs text-(--theme-text-muted)">
          <span title={item.recipient_names.join(isEnglish ? ', ' : '، ')} className="block truncate">
            {item.recipient_names.slice(0, 2).join(isEnglish ? ', ' : '، ')}
            {item.recipient_names.length > 2 ? '…' : ''}
          </span>
          <span className="mt-0.5 block text-[10px]">{item.recipient_count} {text('نفر', 'people')}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: text('وضعیت', 'Status'),
      render: historyStatus,
    },
    {
      key: 'actions',
      header: text('عملیات', 'Actions'),
      align: 'center',
      hideable: false,
      render: historyItemActions,
    },
  ];

  const deleteHistoryItem = async (item: CustomNotificationHistory) => {
    if (!(await confirm({
      message: text('این رکورد فقط از تاریخچه حذف می‌شود؛ صف‌های قبلی لغو نمی‌شوند. ادامه می‌دهید؟', 'Remove this record from history? Existing queued jobs will not be cancelled.'),
      confirmLabel: text('حذف از تاریخچه', 'Delete from history'),
    }))) return;
    setHistoryActionBusy(true);
    try {
      await apiRequest(`/admin/events/history/${item.id}`, { method: 'DELETE' });
      setSelectedHistoryIds((ids) => ids.filter((id) => id !== item.id));
      addToast('success', text('رکورد از تاریخچه حذف شد.', 'History record deleted.'));
      await loadHistory();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف رکورد تاریخچه ناموفق بود.', 'Failed to delete history record.'));
    } finally {
      setHistoryActionBusy(false);
    }
  };

  const requeueHistoryItem = async (item: CustomNotificationHistory) => {
    if (!(await confirm({
      message: text(
        `پیام برای ${item.recipient_count} مخاطب فعال دوباره به صف ارسال شود؟`,
        `Queue this message again for ${item.recipient_count} active recipients?`,
      ),
      confirmLabel: text('ارسال دوباره', 'Queue again'),
    }))) return;
    setHistoryActionBusy(true);
    try {
      const response = await apiRequest<{ queued: number }>(`/admin/events/history/${item.id}/requeue`, { method: 'POST' });
      setSelectedHistoryIds([]);
      setHistoryStatusFilter('all');
      setHistoryPage(1);
      addToast('success', text(`${response.queued} ارسال دوباره در صف قرار گرفت.`, `${response.queued} messages queued again.`));
      await loadHistory(1, historyPageSize, historyChannel, 'all');
    } catch (error) {
      await loadHistory();
      addToast('error', error instanceof Error ? error.message : text('ارسال مجدد پیام ناموفق بود.', 'Failed to queue the message again.'));
    } finally {
      setHistoryActionBusy(false);
    }
  };

  const deleteSelectedHistory = async () => {
    if (selectedHistoryIds.length === 0 || historyActionBusy) return;
    if (selectedHistoryIds.length > 100) {
      addToast('error', text('در هر نوبت حداکثر ۱۰۰ رکورد انتخاب کنید.', 'Select no more than 100 records at a time.'));
      return;
    }
    if (!(await confirm({
      message: text(
        `حذف ${selectedHistoryIds.length} رکورد از تاریخچه؟ صف‌های قبلی لغو نمی‌شوند.`,
        `Delete ${selectedHistoryIds.length} history records? Existing queued jobs will not be cancelled.`,
      ),
      confirmLabel: text('حذف انتخاب‌شده‌ها', 'Delete selected'),
    }))) return;

    setHistoryActionBusy(true);
    try {
      await apiRequest('/admin/events/history/bulk-delete', {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedHistoryIds }),
      });
      setSelectedHistoryIds([]);
      addToast('success', text('رکوردهای انتخاب‌شده از تاریخچه حذف شدند.', 'Selected history records deleted.'));
      await loadHistory();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی تاریخچه ناموفق بود.', 'Failed to delete selected history records.'));
    } finally {
      setHistoryActionBusy(false);
    }
  };

  const requeueSelectedHistory = async () => {
    if (selectedHistoryIds.length === 0 || historyActionBusy) return;
    if (selectedHistoryIds.length > 100) {
      addToast('error', text('در هر نوبت حداکثر ۱۰۰ رکورد انتخاب کنید.', 'Select no more than 100 records at a time.'));
      return;
    }
    if (!(await confirm({
      message: text(
        `${selectedHistoryIds.length} پیام انتخاب‌شده برای مخاطبان ثبت‌شده دوباره به صف ارسال می‌شوند. ادامه می‌دهید؟`,
        `${selectedHistoryIds.length} selected messages will be queued again for their saved recipients. Continue?`,
      ),
      confirmLabel: text('ارسال دوباره', 'Queue again'),
    }))) return;

    setHistoryActionBusy(true);
    try {
      const response = await apiRequest<{ queued: number }>('/admin/events/history/bulk-requeue', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedHistoryIds }),
      });
      setSelectedHistoryIds([]);
      setHistoryStatusFilter('all');
      setHistoryPage(1);
      addToast('success', text(`${response.queued} ارسال دوباره در صف قرار گرفت.`, `${response.queued} messages queued again.`));
      await loadHistory(1, historyPageSize, historyChannel, 'all');
    } catch (error) {
      await loadHistory();
      addToast('error', error instanceof Error ? error.message : text('ارسال مجدد گروهی ناموفق بود.', 'Failed to queue the selected messages again.'));
    } finally {
      setHistoryActionBusy(false);
    }
  };

  const send = async () => {
    setSending(true);
    try {
      const response = await apiRequest<{ queued: number }>('/admin/events/send', {
        method: 'POST',
        body: JSON.stringify({
          recipient_ids: recipientIds,
          channel,
          subject,
          body,
        }),
      });
      addToast('success', isEnglish ? `${response.queued} messages queued for delivery.` : `${response.queued} ارسال در صف قرار گرفت.`);
      setRecipientIds([]);
      setBody('');
      setSubject('');
      setRecipientSearch('');
      setGroupFilter('all');
      setModalOpen(false);
      setHistoryPage(1);
      await loadHistory(1, historyPageSize);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ارسال پیام ناموفق بود.', 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <p role="status" className="rounded-xl border border-(--theme-border) p-5 text-sm text-(--theme-text-muted)">{text('در حال بارگذاری مخاطبان...', 'Loading recipients...')}</p>;
  }

  return (
    <>
      <section className="flex flex-col gap-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink)"><Send className="h-5 w-5" /></span>
          <div>
            <h2 className="text-sm font-bold text-(--theme-text)">{text('ارسال پیام سفارشی', 'Send a custom message')}</h2>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">{text('پیام ایمیل یا پیامک را برای مخاطبان فعال صف کنید.', 'Queue an email or SMS message for active recipients.')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
        >
          <Send className="h-4 w-4" />
          {text('نوشتن پیام', 'Compose message')}
        </button>
      </section>
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!sending) setModalOpen(false);
        }}
        title={text('ارسال پیام سفارشی', 'Send a custom message')}
        size="lg"
        mobileFullHeight
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <SearchableSelect
              label={text('کانال ارسال', 'Delivery channel')}
              value={channel}
              onChange={(value) => {
                setChannel(value as 'email' | 'sms');
                setRecipientIds([]);
                setRecipientSearch('');
                setGroupFilter('all');
              }}
              options={[
                { value: 'email', label: text('ایمیل', 'Email') },
                { value: 'sms', label: text('پیامک', 'SMS') },
              ]}
              compact
            />
            <div className="flex flex-wrap items-end gap-2 text-[11px] font-semibold">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${channels?.email_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><Mail className="h-3.5 w-3.5" /> {text('ایمیل', 'Email')} {channels?.email_ready ? text('آماده', 'Ready') : text('نیازمند تنظیم', 'Needs setup')}</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${channels?.sms_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><MessageSquareText className="h-3.5 w-3.5" /> {text('پیامک', 'SMS')} {channels?.sms_ready ? text('آماده', 'Ready') : text('نیازمند تنظیم', 'Needs setup')}</span>
            </div>
          </div>

          <fieldset className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted)/35 p-3 sm:p-4">
            <legend className="px-1 text-xs font-bold text-(--theme-text)">{text('انتخاب مخاطبان', 'Choose recipients')}</legend>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.65fr)]">
              <label className="relative block">
                <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" aria-hidden="true" />
                <input
                  type="search"
                  value={recipientSearch}
                  onChange={(event) => setRecipientSearch(event.target.value)}
                  placeholder={text('جست‌وجوی نام، ایمیل یا شماره...', 'Search name, email, or phone...')}
                  aria-label={text('جست‌وجوی مخاطبان', 'Search recipients')}
                  className={`${INPUT_CLASS} ps-10`}
                />
              </label>
              <SearchableSelect
                ariaLabel={text('فیلتر گروه مخاطبان', 'Filter recipients by group')}
                value={groupFilter}
                onChange={setGroupFilter}
                options={[
                  { value: 'all', label: text('همهٔ گروه‌ها', 'All groups') },
                  ...groupOptions,
                ]}
                compact
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-(--theme-text-muted)">
                {text('انتخاب‌شده', 'Selected')}: {recipientIds.length}
                {' · '}{text('قابل نمایش', 'Shown')}: {filteredRecipients.length}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRecipientIds((ids) => [...new Set([...ids, ...filteredRecipients.map((recipient) => recipient.id)])])}
                  disabled={filteredRecipients.length === 0}
                  className="rounded-lg border border-(--theme-border) px-2.5 py-1.5 text-[11px] font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:opacity-50"
                >
                  {text('انتخاب موارد نمایش‌داده‌شده', 'Select shown')}
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientIds([])}
                  disabled={recipientIds.length === 0}
                  className="rounded-lg border border-(--theme-border) px-2.5 py-1.5 text-[11px] font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:opacity-50"
                >
                  {text('پاک‌کردن انتخاب', 'Clear selection')}
                </button>
              </div>
            </div>
            {selectedRecipients.length > 0 && (
              <div className="flex max-h-20 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-(--theme-border) bg-(--theme-surface) p-2" aria-label={text('مخاطبان انتخاب‌شده', 'Selected recipients')}>
                {selectedRecipients.map((recipient) => (
                  <span key={recipient.id} className="inline-flex items-center gap-1 rounded-full bg-(--theme-primary)/10 px-2 py-1 text-[10px] font-semibold text-(--theme-primary-ink)">
                    {recipient.name}
                    <button
                      type="button"
                      onClick={() => setRecipientIds((ids) => ids.filter((id) => id !== recipient.id))}
                      aria-label={`${text('حذف از انتخاب', 'Remove from selection')}: ${recipient.name}`}
                      className="rounded-full p-0.5 hover:bg-(--theme-primary)/15"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-(--theme-border) bg-(--theme-surface) p-1.5" role="group" aria-label={text('فهرست مخاطبان', 'Recipient list')}>
              {filteredRecipients.length === 0 ? (
                <p className="px-3 py-8 text-center text-xs text-(--theme-text-muted)">
                  {eligibleRecipients.length === 0
                    ? text('برای این کانال مخاطب فعالی با اطلاعات تماس ثبت نشده است.', 'No active recipients with contact details are available for this channel.')
                    : text('مخاطبی با این مشخصات پیدا نشد.', 'No recipients match your search.')}
                </p>
              ) : filteredRecipients.map((recipient) => {
                const contact = channel === 'email' ? recipient.email : recipient.phone;
                const checked = recipientIds.includes(recipient.id);
                return (
                  <label
                    key={recipient.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                      checked
                        ? 'border-(--theme-primary)/35 bg-(--theme-primary)/5'
                        : 'border-transparent hover:bg-(--theme-surface-muted)'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => setRecipientIds((ids) => event.target.checked
                        ? [...ids, recipient.id]
                        : ids.filter((id) => id !== recipient.id))}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-(--theme-primary)"
                      aria-label={`${text('انتخاب مخاطب', 'Select recipient')}: ${recipient.name}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-(--theme-text)">
                        <span>{recipient.name}</span>
                        <span className="rounded-full bg-(--theme-surface-muted) px-2 py-0.5 text-[10px] font-medium text-(--theme-text-muted)">
                          {recipient.group ? localizedText(language, recipient.group.name_fa, recipient.group.name_en) : text('بدون گروه', 'Ungrouped')}
                        </span>
                      </span>
                      <span dir="ltr" className="mt-1 block truncate text-start text-[11px] text-(--theme-text-muted)">
                        {contact}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {channel === 'email' && (
            <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('موضوع ایمیل', 'Email subject')}</span>
              <input value={subject} onChange={(event) => setSubject(event.target.value)} className={INPUT_CLASS} />
            </label>
          )}
          <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
            <span>{text('متن پیام', 'Message body')}</span>
            <textarea rows={5} value={body} onChange={(event) => setBody(event.target.value)} className={`${INPUT_CLASS} resize-y`} />
          </label>
          <div className="flex flex-wrap justify-end gap-2 border-t border-(--theme-border) pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={sending}
              className="min-h-10 rounded-xl border border-(--theme-border) px-4 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:opacity-50"
            >
              {text('انصراف', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={() => void send()}
              disabled={sending || recipientIds.length === 0 || !body.trim() || (channel === 'email' && !subject.trim())}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {sending ? text('در حال صف‌کردن...', 'Queueing...') : text('قرار دادن در صف ارسال', 'Queue message')}
            </button>
          </div>
        </div>
      </Modal>
      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-(--theme-text)">{text('تاریخچهٔ پیام‌های سفارشی', 'Custom message history')}</h3>
          <p className="mt-1 text-xs text-(--theme-text-muted)">
            {text('وضعیت «در صف ارسال» به معنی ثبت در صف است و تأیید تحویل نهایی نیست.', '“Queued” means accepted by the queue, not confirmed delivery.')}
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <SearchableSelect
            ariaLabel={text('گروه‌بندی بر اساس کانال', 'Group history by channel')}
            value={historyChannel}
            onChange={(value) => {
              setHistoryChannel(value as 'all' | 'email' | 'sms');
              setHistoryPage(1);
              setSelectedHistoryIds([]);
            }}
            options={[
              { value: 'all', label: text('همهٔ کانال‌ها', 'All channels') },
              { value: 'email', label: text('ایمیل', 'Email') },
              { value: 'sms', label: text('پیامک', 'SMS') },
            ]}
            compact
          />
          <SearchableSelect
            ariaLabel={text('فیلتر وضعیت صف', 'Filter by queue status')}
            value={historyStatusFilter}
            onChange={(value) => {
              setHistoryStatusFilter(value as typeof historyStatusFilter);
              setHistoryPage(1);
              setSelectedHistoryIds([]);
            }}
            options={[
              { value: 'all', label: text('همهٔ وضعیت‌ها', 'All statuses') },
              { value: 'queueing', label: text('در حال صف', 'Queueing') },
              { value: 'queued', label: text('در صف ارسال', 'Queued') },
              { value: 'partially_queued', label: text('صف ناقص', 'Partially queued') },
              { value: 'failed', label: text('ناموفق', 'Failed') },
            ]}
            compact
          />
        </div>
        <DataTable
          data={history}
          columns={historyColumns}
          loading={historyLoading}
          loadingText={text('در حال دریافت تاریخچه...', 'Loading message history...')}
          emptyText={text('تاکنون پیام سفارشی‌ای ثبت نشده است.', 'No custom messages have been recorded yet.')}
          tableLabel={text('تاریخچهٔ پیام‌های سفارشی', 'Custom message history')}
          rowKey={(item) => item.id}
          currentPage={historyPage}
          lastPage={historyLastPage}
          total={historyTotal}
          onPageChange={setHistoryPage}
          pageSize={historyPageSize}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={(size) => {
            setHistoryPageSize(size);
            setHistoryPage(1);
          }}
          selectedRowKeys={selectedHistoryIds}
          onSelectedRowKeysChange={(keys) => setSelectedHistoryIds(keys.filter((key): key is number => typeof key === 'number'))}
          selectionLabel={(item) => `${text('انتخاب رکورد', 'Select record')}: ${item.subject || text('پیامک سفارشی', 'Custom SMS')}`}
          selectAllLabel={text('انتخاب رکوردهای این صفحه', 'Select records on this page')}
          actions={selectedHistoryIds.length > 0 ? <>
            <span className="self-center text-xs text-(--theme-text-muted)">
              {selectedHistoryIds.length} {text('انتخاب‌شده', 'selected')}
            </span>
            <button
              type="button"
              onClick={() => void requeueSelectedHistory()}
              disabled={historyActionBusy}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/10 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {text('ارسال مجدد به صف', 'Queue selected again')}
            </button>
            <button
              type="button"
              onClick={() => void deleteSelectedHistory()}
              disabled={historyActionBusy}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
            </button>
          </> : undefined}
          columnVisibilityKey="custom-notification-history"
          mobileRenderer={(item) => (
            <AdminMobileRecordCard
              title={item.subject || text('پیامک سفارشی', 'Custom SMS')}
              subtitle={item.body}
              badge={<>
                {historyStatus(item)}
                <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-[10px] font-semibold">
                  {item.channel === 'email' ? text('ایمیل', 'Email') : text('پیامک', 'SMS')}
                </span>
              </>}
              actions={historyItemActions(item)}
              fields={[
                {
                  key: 'recipients',
                  label: text('مخاطبان', 'Recipients'),
                  value: (
                    <span title={item.recipient_names.join(isEnglish ? ', ' : '، ')}>
                      {item.recipient_names.slice(0, 2).join(isEnglish ? ', ' : '، ')}
                      {item.recipient_names.length > 2 ? '…' : ''}
                      {' · '}{item.recipient_count} {text('نفر', 'people')}
                    </span>
                  ),
                },
                {
                  key: 'created-at',
                  label: text('زمان', 'Date'),
                  value: new Date(item.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR'),
                },
              ]}
            />
          )}
        />
      </section>
      {confirmDialog}
    </>
  );
};
