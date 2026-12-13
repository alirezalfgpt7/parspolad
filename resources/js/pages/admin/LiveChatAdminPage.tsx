import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Circle, ChevronUp, LoaderCircle, Mail, MessageSquare, Phone, RefreshCw, Search, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { mergeLiveChatMessages, type LiveChatMessagePageMeta } from '../../utils/liveChatMessages.ts';
import './LiveChatAdminPage.css';

interface LiveChatMessage {
  id: number;
  sender_type: 'customer' | 'agent' | 'system';
  sender_name: string | null;
  body: string;
  created_at: string;
}

interface LiveChatConversation {
  id: number;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  status: 'open' | 'closed';
  unread_by_admin: number;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
  closed_at: string | null;
}

interface ConversationListResponse {
  data: LiveChatConversation[];
  summary?: {
    open: number;
    unread: number;
    closed: number;
  };
}

interface BulkDeleteResponse {
  data: {
    deleted_count: number;
  };
}

interface ConversationMessagesResponse {
  data: {
    conversation: LiveChatConversation;
    messages: LiveChatMessage[];
    messages_meta?: LiveChatMessagePageMeta;
  };
}

export const LiveChatAdminPage: React.FC = () => {
  const { language, user, addToast } = useAppStore();
  const isPersian = language === 'fa';
  const canManage = Boolean(user?.permissions.includes('messages.manage'));
  const [statusFilter, setStatusFilter] = useState<'open' | 'unread' | 'closed' | 'all'>('open');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [conversations, setConversations] = useState<LiveChatConversation[]>([]);
  const [summary, setSummary] = useState({ open: 0, unread: 0, closed: 0 });
  const [selectedConversationIds, setSelectedConversationIds] = useState<number[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<LiveChatConversation | null>(null);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [messagesMeta, setMessagesMeta] = useState<LiveChatMessagePageMeta | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [mobileConversationOpen, setMobileConversationOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState('');
  const selectedIdRef = useRef<number | null>(null);
  const conversationsRequestRef = useRef(0);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const scrollAdjustmentRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
  const hasLoadedOlderRef = useRef(false);

  const loadConversations = useCallback(async () => {
    const requestId = ++conversationsRequestRef.current;
    const params = new URLSearchParams({
      status: statusFilter === 'closed' ? 'closed' : statusFilter === 'all' ? 'all' : 'open',
    });
    if (statusFilter === 'unread') params.set('unread', '1');
    if (search) params.set('q', search);
    try {
      const response = await apiRequest<ConversationListResponse>(
        `/admin/live-chat/conversations?${params.toString()}`,
        { cache: 'no-store' },
      );
      if (requestId !== conversationsRequestRef.current) return;
      setConversations(response.data);
      if (response.summary) setSummary(response.summary);
      const visibleIds = new Set(response.data.map((conversation) => conversation.id));
      setSelectedConversationIds((current) => current.filter((id) => visibleIds.has(id)));
      setSelectedId((current) => {
        if (current && response.data.some((conversation) => conversation.id === current)) return current;
        return response.data[0]?.id ?? null;
      });
      setError('');
    } catch (cause) {
      if (requestId === conversationsRequestRef.current) {
        setError(cause instanceof Error ? cause.message : isPersian ? 'دریافت گفتگوها ناموفق بود.' : 'Failed to load conversations.');
      }
    } finally {
      if (requestId === conversationsRequestRef.current) setLoadingList(false);
    }
  }, [search, statusFilter]);

  const loadMessages = useCallback(async (conversationId: number) => {
    try {
      const response = await apiRequest<ConversationMessagesResponse>(
        `/admin/live-chat/conversations/${conversationId}/messages`,
        { cache: 'no-store' },
      );
      if (selectedIdRef.current !== conversationId) return;
      setSelectedConversation(response.data.conversation);
      setMessages((current) => mergeLiveChatMessages(current, response.data.messages));
      if (!hasLoadedOlderRef.current) {
        setMessagesMeta(response.data.messages_meta ?? null);
      }
      setError('');
    } catch (cause) {
      if (selectedIdRef.current === conversationId) {
        setError(cause instanceof Error ? cause.message : isPersian ? 'دریافت پیام‌های گفتگو ناموفق بود.' : 'Failed to load conversation messages.');
      }
    }
  }, []);

  useEffect(() => {
    void loadConversations();
    const intervalId = window.setInterval(() => void loadConversations(), 6000);
    return () => window.clearInterval(intervalId);
  }, [loadConversations]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    setSelectedConversation(null);
    setMessages([]);
    setMessagesMeta(null);
    hasLoadedOlderRef.current = false;
    scrollAdjustmentRef.current = null;
    if (selectedId === null) return;
    void loadMessages(selectedId);
    const intervalId = window.setInterval(() => void loadMessages(selectedId), 4000);
    return () => window.clearInterval(intervalId);
  }, [loadMessages, selectedId]);

  const loadOlderMessages = async () => {
    if (
      selectedId === null
      || !messagesMeta?.has_more
      || !messagesMeta.before_id
      || !messagesMeta.before_created_at
      || loadingOlder
    ) return;
    setLoadingOlder(true);
    setError('');
    try {
      const params = new URLSearchParams({
        before_created_at: messagesMeta.before_created_at,
        before_id: String(messagesMeta.before_id),
      });
      const response = await apiRequest<ConversationMessagesResponse>(
        `/admin/live-chat/conversations/${selectedId}/messages?${params.toString()}`,
        { cache: 'no-store' },
      );
      if (selectedIdRef.current !== selectedId) return;
      const container = messagesContainerRef.current;
      if (container) {
        scrollAdjustmentRef.current = {
          scrollHeight: container.scrollHeight,
          scrollTop: container.scrollTop,
        };
      }
      hasLoadedOlderRef.current = true;
      setMessages((current) => mergeLiveChatMessages(current, response.data.messages));
      setMessagesMeta(response.data.messages_meta ?? {
        has_more: false,
        before_id: null,
        before_created_at: null,
      });
    } catch (cause) {
      if (selectedIdRef.current === selectedId) {
        setError(cause instanceof Error
          ? cause.message
          : isPersian ? 'دریافت پیام‌های قبلی ناموفق بود.' : 'Failed to load earlier messages.');
      }
    } finally {
      setLoadingOlder(false);
    }
  };

  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    const scrollAdjustment = scrollAdjustmentRef.current;
    if (container && scrollAdjustment) {
      container.scrollTop = scrollAdjustment.scrollTop + container.scrollHeight - scrollAdjustment.scrollHeight;
      scrollAdjustmentRef.current = null;
    }
  }, [messages.length]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSelectedConversationIds([]);
    setSearch(searchInput.trim());
  };

  const toggleAllVisibleConversations = () => {
    const visibleIds = conversations.map((conversation) => conversation.id);
    const allVisibleSelected = visibleIds.length > 0
      && visibleIds.every((id) => selectedConversationIds.includes(id));
    setSelectedConversationIds((current) => {
      const selected = new Set(current);
      for (const id of visibleIds) {
        if (allVisibleSelected) selected.delete(id);
        else selected.add(id);
      }
      return [...selected];
    });
  };

  const deleteSelectedConversations = async () => {
    if (!canManage || selectedConversationIds.length === 0 || deletingSelected) return;
    const idsToDelete = [...selectedConversationIds];
    const deletingIds = new Set(idsToDelete);
    setDeletingSelected(true);
    setError('');
    try {
      const response = await apiRequest<BulkDeleteResponse>('/admin/live-chat/conversations/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: idsToDelete }),
      });
      conversationsRequestRef.current += 1;
      setConversations((current) => current.filter((conversation) => !deletingIds.has(conversation.id)));
      setSelectedConversationIds((current) => current.filter((id) => !deletingIds.has(id)));
      if (selectedId !== null && deletingIds.has(selectedId)) {
        selectedIdRef.current = null;
        setSelectedId(null);
        setSelectedConversation(null);
        setMessages([]);
        setMessagesMeta(null);
        hasLoadedOlderRef.current = false;
        setMobileConversationOpen(false);
      }
      setConfirmBulkDelete(false);
      addToast(
        'success',
        isPersian
          ? `${response.data.deleted_count} گفتگو و پیام‌های وابسته حذف شد.`
          : `${response.data.deleted_count} conversations and their messages were deleted.`,
      );
    } catch (cause) {
      setError(cause instanceof Error
        ? cause.message
        : isPersian ? 'حذف گفتگوهای انتخاب‌شده ناموفق بود.' : 'Failed to delete selected conversations.');
    } finally {
      setDeletingSelected(false);
    }
  };

  const sendReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedId === null || !draft.trim() || sending || selectedConversation?.status !== 'open') return;
    setSending(true);
    setError('');
    try {
      await apiRequest(`/admin/live-chat/conversations/${selectedId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setDraft('');
      await Promise.all([loadMessages(selectedId), loadConversations()]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : isPersian ? 'ارسال پاسخ ناموفق بود.' : 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const changeStatus = async () => {
    if (!selectedConversation || updatingStatus) return;
    const nextStatus = selectedConversation.status === 'open' ? 'closed' : 'open';
    setUpdatingStatus(true);
    setError('');
    try {
      await apiRequest(`/admin/live-chat/conversations/${selectedConversation.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadConversations();
      setSelectedId(null);
      setSelectedConversation(null);
      setMessages([]);
      setMessagesMeta(null);
      hasLoadedOlderRef.current = false;
      setMobileConversationOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : isPersian ? 'تغییر وضعیت گفتگو ناموفق بود.' : 'Failed to update conversation status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const formatDate = (value: string | null, detailed = false) => {
    if (!value) return '';
    return new Intl.DateTimeFormat(
      isPersian ? 'fa-IR' : 'en-US',
      detailed
        ? { dateStyle: 'medium', timeStyle: 'short' }
        : { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' },
    ).format(new Date(value));
  };

  const quickReplies = isPersian
    ? [
      { label: 'درخواست اطلاعات فنی', text: 'لطفاً نام محصول یا تجهیز موردنظر و جزئیات نیازتان را ارسال بفرمایید تا دقیق‌تر راهنمایی‌تان کنیم.' },
      { label: 'پیگیری درخواست', text: 'درخواست شما دریافت شد. کارشناس مربوطه پس از بررسی، در همین گفتگو با شما در ارتباط خواهد بود.' },
      { label: 'اطلاعات تماس', text: 'برای پیگیری سریع‌تر، لطفاً شماره تماس و زمان مناسب برای تماس را اعلام بفرمایید.' },
    ]
    : [
      { label: 'Technical details', text: 'Please share the product or equipment name and details of your requirements so we can assist you accurately.' },
      { label: 'Request follow-up', text: 'We have received your request. The appropriate specialist will follow up with you in this conversation after review.' },
      { label: 'Contact details', text: 'For faster follow-up, please share your phone number and a suitable time to call.' },
    ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={MessageSquare}
        eyebrow="Live support"
        title={isPersian ? 'گفتگوی آنلاین' : 'Live chat'}
        description={isPersian ? 'مشاهده و پاسخ‌گویی به گفتگوهای بازدیدکنندگان سایت' : 'View and reply to website visitor conversations'}
        actions={(
          <button
            type="button"
            onClick={() => void loadConversations()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-sm font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted)"
          >
            <RefreshCw className="h-4 w-4" />
            {isPersian ? 'به‌روزرسانی' : 'Refresh'}
          </button>
        )}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: isPersian ? 'گفتگوهای باز' : 'Open conversations', value: summary.open, icon: Circle, tone: 'text-(--theme-primary)' },
          { label: isPersian ? 'نیازمند پاسخ' : 'Awaiting reply', value: summary.unread, icon: MessageSquare, tone: 'text-amber-600 dark:text-amber-400' },
          { label: isPersian ? 'گفتگوهای بسته' : 'Closed conversations', value: summary.closed, icon: Check, tone: 'text-emerald-600 dark:text-emerald-400' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) px-4 py-3 shadow-(--theme-card-shadow)">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-surface-muted) ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-(--theme-text-muted)">{item.label}</span>
                <span className="mt-0.5 block text-xl font-bold tabular-nums text-(--theme-text)">{item.value.toLocaleString(isPersian ? 'fa-IR' : 'en-US')}</span>
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="grid h-[min(42rem,calc(100dvh-14rem))] min-h-72 grid-cols-1 overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow) lg:grid-cols-[21rem_minmax(0,1fr)]">
        <aside
          data-mobile-hidden={mobileConversationOpen ? 'true' : 'false'}
          className={`admin-live-chat-list ${mobileConversationOpen ? 'hidden' : 'flex'} min-h-0 flex-col overflow-hidden border-b border-(--theme-border) lg:flex lg:border-b-0 lg:border-e`}
        >
          <div className="space-y-3 border-b border-(--theme-border) p-4">
            <div className="grid grid-cols-2 gap-2">
              {([
                { status: 'open', label: isPersian ? 'باز' : 'Open', count: summary.open },
                { status: 'unread', label: isPersian ? 'خوانده‌نشده' : 'Unread', count: summary.unread },
                { status: 'closed', label: isPersian ? 'بسته‌شده' : 'Closed', count: summary.closed },
                { status: 'all', label: isPersian ? 'همه' : 'All', count: summary.open + summary.closed },
              ] as const).map(({ status, label, count }) => (
                <button
                  type="button"
                  key={status}
                  onClick={() => {
                    setSelectedConversationIds([]);
                    setStatusFilter(status);
                  }}
                  aria-pressed={statusFilter === status}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    statusFilter === status
                      ? 'bg-(--theme-primary) text-(--theme-primary-foreground)'
                      : 'bg-(--theme-surface-muted) text-(--theme-text-muted) hover:text-(--theme-text)'
                  }`}
                >
                  <span>{label}</span>
                  <span className={`ms-1 inline-flex min-w-5 justify-center rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    statusFilter === status ? 'bg-white/20' : 'bg-(--theme-surface)'
                  }`}>
                    {count.toLocaleString(isPersian ? 'fa-IR' : 'en-US')}
                  </span>
                </button>
              ))}
            </div>
            <form onSubmit={submitSearch} className="flex items-center gap-2 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3">
              <Search className="h-4 w-4 shrink-0 text-(--theme-text-muted)" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={isPersian ? 'جستجوی نام، ایمیل یا تلفن...' : 'Search name, email or phone...'}
                aria-label={isPersian ? 'جستجوی گفتگوها' : 'Search conversations'}
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none"
              />
              {searchInput && (
                <button type="button" onClick={() => { setSearchInput(''); setSearch(''); setSelectedConversationIds([]); }} aria-label={isPersian ? 'پاک کردن جستجو' : 'Clear search'}>
                  <X className="h-4 w-4 text-(--theme-text-muted)" />
                </button>
              )}
            </form>
            {canManage && conversations.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-(--theme-text-muted)">
                  <input
                    type="checkbox"
                    aria-label={isPersian ? 'انتخاب همهٔ گفتگوهای فهرست‌شده' : 'Select all listed conversations'}
                    checked={conversations.every((conversation) => selectedConversationIds.includes(conversation.id))}
                    onChange={toggleAllVisibleConversations}
                    disabled={deletingSelected}
                    className="h-4 w-4 accent-(--theme-primary)"
                  />
                  <span>{isPersian ? `انتخاب همهٔ فهرست (${conversations.length})` : `Select all listed (${conversations.length})`}</span>
                </label>
                {selectedConversationIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(true)}
                    disabled={deletingSelected}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-2.5 py-1.5 font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {isPersian
                      ? `حذف انتخاب‌شده‌ها (${selectedConversationIds.length})`
                      : `Delete selected (${selectedConversationIds.length})`}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="min-h-40 flex-1 overflow-y-auto">
            {loadingList && conversations.length === 0 ? (
              <div className="grid h-32 place-items-center text-(--theme-text-muted)"><LoaderCircle className="h-5 w-5 animate-spin" /></div>
            ) : conversations.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-(--theme-text-muted)">
                <MessageSquare className="mx-auto mb-3 h-8 w-8 opacity-40" />
                {isPersian ? 'گفتگویی در این بخش وجود ندارد.' : 'No conversations found.'}
              </div>
            ) : conversations.map((conversation) => (
              <div key={conversation.id} className="flex border-b border-(--theme-border)">
                {canManage && (
                  <label className="grid shrink-0 cursor-pointer place-items-center px-3">
                    <input
                      type="checkbox"
                      aria-label={isPersian
                        ? `انتخاب گفتگوی ${conversation.customer_name}`
                        : `Select conversation with ${conversation.customer_name}`}
                      checked={selectedConversationIds.includes(conversation.id)}
                      onChange={() => setSelectedConversationIds((current) => (
                        current.includes(conversation.id)
                          ? current.filter((id) => id !== conversation.id)
                          : [...current, conversation.id]
                      ))}
                      disabled={deletingSelected}
                      className="h-4 w-4 accent-(--theme-primary)"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(conversation.id);
                    setMobileConversationOpen(true);
                  }}
                  className={`block min-w-0 flex-1 px-4 py-3 text-start transition hover:bg-(--theme-surface-muted) ${
                    selectedId === conversation.id ? 'bg-(--theme-primary)/10' : ''
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-(--theme-text)">{conversation.customer_name}</span>
                    <span className="shrink-0 text-[10px] text-(--theme-text-muted)">{formatDate(conversation.last_message_at || conversation.created_at)}</span>
                  </span>
                  {(conversation.customer_email || conversation.customer_phone) && (
                    <span className="mt-1 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">
                      {conversation.customer_email || conversation.customer_phone}
                    </span>
                  )}
                  <span className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-(--theme-text-muted)">{conversation.last_message || (isPersian ? 'بدون پیام' : 'No messages')}</span>
                    {conversation.unread_by_admin > 0 && (
                      <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-(--theme-primary) px-1 text-[10px] font-bold text-(--theme-primary-foreground)">{conversation.unread_by_admin}</span>
                    )}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </aside>

        <section
          data-mobile-hidden={mobileConversationOpen ? 'false' : 'true'}
          className={`admin-live-chat-detail ${mobileConversationOpen ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-col lg:flex`}
        >
          {!selectedConversation ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-sm text-(--theme-text-muted)">
              {isPersian ? 'برای مشاهده پیام‌ها یک گفتگو را انتخاب کنید.' : 'Select a conversation to view its messages.'}
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-(--theme-border) px-3 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => setMobileConversationOpen(false)}
                  aria-label={isPersian ? 'بازگشت به فهرست گفتگوها' : 'Back to conversations'}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted) hover:bg-(--theme-surface-muted) lg:hidden"
                >
                  {isPersian ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
                </button>
                <div className="min-w-0">
                  <h2 className="truncate font-bold text-(--theme-text)">{selectedConversation.customer_name}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${
                      selectedConversation.status === 'open'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-(--theme-surface-muted) text-(--theme-text-muted)'
                    }`}>
                      {selectedConversation.status === 'open'
                        ? (isPersian ? 'باز' : 'Open')
                        : (isPersian ? 'بسته‌شده' : 'Closed')}
                    </span>
                    <span className="text-(--theme-text-muted)">
                      {isPersian ? 'شناسه' : 'ID'} #{selectedConversation.id}
                    </span>
                    <span className="text-(--theme-text-muted)">
                      {isPersian ? 'شروع:' : 'Started:'} {formatDate(selectedConversation.created_at, true)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs" dir="ltr">
                    {selectedConversation.customer_email && (
                      <a href={`mailto:${selectedConversation.customer_email}`} className="inline-flex items-center gap-1 text-(--theme-text-muted) hover:text-(--theme-primary-ink)">
                        <Mail className="h-3 w-3" />
                        {selectedConversation.customer_email}
                      </a>
                    )}
                    {selectedConversation.customer_phone && (
                      <a href={`tel:${selectedConversation.customer_phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 text-(--theme-text-muted) hover:text-(--theme-primary-ink)">
                        <Phone className="h-3 w-3" />
                        {selectedConversation.customer_phone}
                      </a>
                    )}
                  </div>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => void changeStatus()}
                    disabled={updatingStatus}
                    className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                      selectedConversation.status === 'open'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-(--theme-surface-muted) text-(--theme-text)'
                    }`}
                  >
                    {selectedConversation.status === 'open' ? <Check className="h-4 w-4" /> : <Circle className="h-3.5 w-3.5" />}
                    {updatingStatus
                      ? (isPersian ? 'در حال ذخیره...' : 'Saving...')
                      : selectedConversation.status === 'open'
                        ? (isPersian ? 'بستن گفتگو' : 'Close conversation')
                        : (isPersian ? 'بازگشایی گفتگو' : 'Reopen conversation')}
                  </button>
                )}
              </header>

              <div ref={messagesContainerRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-(--theme-surface-muted)/60 p-4 sm:p-6">
                {messagesMeta?.has_more && (
                  <button
                    type="button"
                    onClick={() => void loadOlderMessages()}
                    disabled={loadingOlder}
                    className="mx-auto flex items-center gap-1 rounded-full border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text-muted) transition hover:text-(--theme-text) disabled:opacity-60"
                  >
                    {loadingOlder
                      ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      : <ChevronUp className="h-3.5 w-3.5" />}
                    {loadingOlder
                      ? (isPersian ? 'در حال بارگذاری...' : 'Loading...')
                      : (isPersian ? 'پیام‌های قبلی' : 'Earlier messages')}
                  </button>
                )}
                {messages.map((message) => {
                  const isVisitor = message.sender_type === 'customer';
                  const isSystem = message.sender_type === 'system';
                  return (
                    <div key={message.id} className={`flex ${isVisitor ? 'justify-end' : 'justify-start'}`}>
                      <article className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                        isSystem
                          ? 'border border-(--theme-border) bg-(--theme-surface-muted) text-(--theme-text)'
                          : isVisitor
                            ? 'rounded-ee-sm border border-(--theme-card-border) bg-(--theme-card-surface) text-(--theme-text) shadow-(--theme-card-shadow)'
                            : 'rounded-es-sm bg-(--theme-primary) text-(--theme-primary-foreground)'
                      }`}>
                        <div className="mb-1.5 flex items-center justify-between gap-5">
                          <span className="text-[11px] font-bold opacity-80">
                            {isVisitor
                              ? selectedConversation.customer_name
                              : isSystem
                                ? (isPersian ? 'سیستم' : 'System')
                                : message.sender_name || (isPersian ? 'پشتیبانی' : 'Support')}
                          </span>
                          <time className="text-[10px] opacity-70">{formatDate(message.created_at)}</time>
                        </div>
                        <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7">{message.body}</p>
                      </article>
                    </div>
                  );
                })}
              </div>

              {selectedConversation.status === 'open' && canManage ? (
                <form onSubmit={sendReply} className="space-y-2 border-t border-(--theme-border) p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="live-chat-quick-reply" className="text-xs font-semibold text-(--theme-text-muted)">
                      {isPersian ? 'پاسخ‌های آماده' : 'Quick replies'}
                    </label>
                    <span className="text-[10px] tabular-nums text-(--theme-text-muted)">{draft.length.toLocaleString(isPersian ? 'fa-IR' : 'en-US')} / 2,000</span>
                  </div>
                  <div className="flex items-end gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <select
                        id="live-chat-quick-reply"
                        aria-label={isPersian ? 'پاسخ آماده' : 'Quick reply'}
                        value=""
                        onChange={(event) => {
                          const reply = event.currentTarget.value;
                          if (reply) setDraft((current) => current.trim() ? `${current.trim()}\n${reply}` : reply);
                        }}
                        className="max-w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text)"
                      >
                        <option value="" disabled>{isPersian ? 'انتخاب پاسخ آماده...' : 'Choose a saved reply...'}</option>
                        {quickReplies.map((reply) => <option key={reply.label} value={reply.text}>{reply.label}</option>)}
                      </select>
                      <textarea
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            event.currentTarget.form?.requestSubmit();
                          }
                        }}
                        rows={2}
                        maxLength={2000}
                        aria-label={isPersian ? 'متن پاسخ' : 'Reply message'}
                        placeholder={isPersian ? 'پاسخ خود را بنویسید...' : 'Write your reply...'}
                        className="max-h-36 min-h-12 w-full resize-y rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                      />
                    </div>
                    <button type="submit" disabled={sending || !draft.trim()} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-50">
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">{sending ? (isPersian ? 'در حال ارسال' : 'Sending') : (isPersian ? 'ارسال' : 'Send')}</span>
                    </button>
                  </div>
                </form>
              ) : selectedConversation.status === 'closed' ? (
                <p className="border-t border-(--theme-border) p-4 text-center text-xs text-(--theme-text-muted)">
                  {isPersian ? 'این گفتگو بسته شده است. برای پاسخ‌گویی، آن را بازگشایی کنید.' : 'This conversation is closed. Reopen it to reply.'}
                </p>
              ) : (
                <p className="border-t border-(--theme-border) p-4 text-center text-xs text-(--theme-text-muted)">
                  {isPersian ? 'دسترسی لازم برای پاسخ‌گویی به گفتگو را ندارید.' : 'You do not have permission to reply to conversations.'}
                </p>
              )}
            </>
          )}
        </section>
      </div>
      <ConfirmDialog
        open={confirmBulkDelete}
        onClose={() => {
          if (!deletingSelected) setConfirmBulkDelete(false);
        }}
        onConfirm={() => void deleteSelectedConversations()}
        title={isPersian ? 'حذف گفتگوهای انتخاب‌شده' : 'Delete selected conversations'}
        message={isPersian
          ? `تعداد ${selectedConversationIds.length} گفتگو و همهٔ پیام‌های وابسته برای همیشه حذف می‌شوند و قابل بازگشت نیستند. ادامه می‌دهید؟`
          : `${selectedConversationIds.length} selected conversations and all their messages will be permanently deleted and cannot be restored. Continue?`}
        confirmLabel={isPersian ? 'حذف دائمی گفتگوها' : 'Permanently delete conversations'}
        loading={deletingSelected}
      />
    </div>
  );
};
