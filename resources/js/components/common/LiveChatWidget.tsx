import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, CircleHelp, Headset, LoaderCircle, MessageCircle, Send, X } from 'lucide-react';
import { ApiError, apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { acquireBodyScrollLock } from '../../utils/bodyScrollLock.ts';
import { mergeLiveChatMessages, type LiveChatMessagePageMeta } from '../../utils/liveChatMessages.ts';
import './LiveChatWidget.css';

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
}

interface VisitorSession {
  conversation: LiveChatConversation;
  token: string;
}

interface VisitorHistory {
  data: {
    conversation: LiveChatConversation;
    messages: LiveChatMessage[];
    messages_meta?: LiveChatMessagePageMeta;
  };
}

interface LiveChatFaq {
  id: number;
  question_fa: string;
  question_en: string | null;
  answer_fa: string;
  answer_en: string | null;
}

interface LiveChatFaqResponse {
  data: LiveChatFaq[];
}

interface StartedConversation extends VisitorHistory {
  data: VisitorHistory['data'] & { visitor_token: string };
}

const SESSION_KEY = 'ppa_live_chat_session';

function readSavedSession(): VisitorSession | null {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed !== 'object'
      || parsed === null
      || !('token' in parsed)
      || typeof parsed.token !== 'string'
      || !('conversation' in parsed)
      || typeof parsed.conversation !== 'object'
      || parsed.conversation === null
      || !('id' in parsed.conversation)
      || typeof parsed.conversation.id !== 'number'
      || !('customer_name' in parsed.conversation)
      || typeof parsed.conversation.customer_name !== 'string'
      || !('status' in parsed.conversation)
      || (parsed.conversation.status !== 'open' && parsed.conversation.status !== 'closed')
    ) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return {
      token: parsed.token,
      conversation: parsed.conversation as LiveChatConversation,
    };
  } catch {
    return null;
  }
}

export const LiveChatWidget: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const [open, setOpen] = useState(false);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  const [session, setSession] = useState<VisitorSession | null>(readSavedSession);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [messagesMeta, setMessagesMeta] = useState<LiveChatMessagePageMeta | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [draft, setDraft] = useState('');
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [faqs, setFaqs] = useState<LiveChatFaq[]>([]);
  const [loadingFaqs, setLoadingFaqs] = useState(false);
  const [faqLoadError, setFaqLoadError] = useState('');
  const [faqsLoaded, setFaqsLoaded] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollAdjustmentRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
  const hasLoadedOlderRef = useRef(false);
  const isPersian = language === 'fa';

  useLayoutEffect(() => {
    if (!open) return undefined;
    return acquireBodyScrollLock();
  }, [open]);

  useEffect(() => {
    if (!open || faqsLoaded) return;

    let active = true;
    setLoadingFaqs(true);
    apiRequest<LiveChatFaqResponse>('/faqs?live_chat=1&per_page=8')
      .then((response) => {
        if (active) setFaqs(response.data);
      })
      .catch(() => {
        if (active) {
          setFaqLoadError(isPersian
            ? 'دریافت پرسش‌های متداول ناموفق بود.'
            : 'Could not load frequently asked questions.');
        }
      })
      .finally(() => {
        if (active) {
          setLoadingFaqs(false);
          setFaqsLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, [open, faqsLoaded, isPersian]);

  useEffect(() => {
    if (!open || !session) return;

    let active = true;
    let fetching = false;
    const loadMessages = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const response = await apiRequest<VisitorHistory>(
          `/live-chat/conversations/${session.conversation.id}/messages`,
          {
            cache: 'no-store',
            headers: { 'X-Chat-Token': session.token },
          },
        );
        if (active) {
          setMessages((current) => mergeLiveChatMessages(current, response.data.messages));
          if (!hasLoadedOlderRef.current) {
            setMessagesMeta(response.data.messages_meta ?? null);
          }
          setSession((current) => current
            ? { ...current, conversation: response.data.conversation }
            : current);
          setError('');
        }
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 404) {
          localStorage.removeItem(SESSION_KEY);
          setSession(null);
          setMessages([]);
          setMessagesMeta(null);
          hasLoadedOlderRef.current = false;
          setError(isPersian ? 'گفتگوی قبلی در دسترس نیست؛ گفتگوی جدیدی آغاز کنید.' : 'The previous chat is unavailable. Start a new conversation.');
        } else {
          setError(cause instanceof Error ? cause.message : 'دریافت پیام‌ها ناموفق بود.');
        }
      } finally {
        fetching = false;
      }
    };

    void loadMessages();
    const intervalId = window.setInterval(() => void loadMessages(), 4000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [open, session?.conversation.id, session?.token, isPersian]);

  useLayoutEffect(() => {
    if (!open) {
      scrollAdjustmentRef.current = null;
      return;
    }
    const container = messagesContainerRef.current;
    const scrollAdjustment = scrollAdjustmentRef.current;
    if (container && scrollAdjustment) {
      container.scrollTop = scrollAdjustment.scrollTop + container.scrollHeight - scrollAdjustment.scrollHeight;
      scrollAdjustmentRef.current = null;
      return;
    }
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages.length, open]);

  const startConversation = async (event: React.FormEvent) => {
    event.preventDefault();
    if (starting) return;
    if (!customerEmail.trim() && !customerPhone.trim()) {
      setError(isPersian ? 'ایمیل یا شماره تلفن را وارد کنید.' : 'Enter an email address or phone number.');
      return;
    }
    setStarting(true);
    setError('');
    try {
      const response = await apiRequest<StartedConversation>(
        '/live-chat/conversations',
        {
          method: 'POST',
          body: JSON.stringify({
            customer_name: customerName.trim(),
            customer_email: customerEmail.trim() || null,
            customer_phone: customerPhone.trim() || null,
          }),
        },
      );
      const nextSession = {
        conversation: response.data.conversation,
        token: response.data.visitor_token,
      };
      setSession(nextSession);
      setMessages(response.data.messages);
      setMessagesMeta(response.data.messages_meta ?? null);
      hasLoadedOlderRef.current = false;
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      } catch (cause) {
        console.error('Unable to persist the live-chat session in local storage.', cause);
      }
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'شروع گفتگو ناموفق بود.');
    } finally {
      setStarting(false);
    }
  };

  const startNewConversation = () => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setMessages([]);
    setMessagesMeta(null);
    hasLoadedOlderRef.current = false;
    scrollAdjustmentRef.current = null;
    setDraft('');
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setError('');
  };

  const loadOlderMessages = async () => {
    if (
      !session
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
      const response = await apiRequest<VisitorHistory>(
        `/live-chat/conversations/${session.conversation.id}/messages?${params.toString()}`,
        {
          cache: 'no-store',
          headers: { 'X-Chat-Token': session.token },
        },
      );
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
      setError(cause instanceof Error ? cause.message : isPersian ? 'دریافت پیام‌های قبلی ناموفق بود.' : 'Failed to load earlier messages.');
    } finally {
      setLoadingOlder(false);
    }
  };

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session || !draft.trim() || sending || session.conversation.status === 'closed') return;
    setSending(true);
    setError('');
    try {
      await apiRequest(`/live-chat/conversations/${session.conversation.id}/messages`, {
        method: 'POST',
        headers: { 'X-Chat-Token': session.token },
        body: JSON.stringify({ body: draft.trim() }),
      });
      setDraft('');
      const response = await apiRequest<VisitorHistory>(
        `/live-chat/conversations/${session.conversation.id}/messages`,
        {
          cache: 'no-store',
          headers: { 'X-Chat-Token': session.token },
        },
      );
      setMessages((current) => mergeLiveChatMessages(current, response.data.messages));
      if (!hasLoadedOlderRef.current) {
        setMessagesMeta(response.data.messages_meta ?? null);
      }
      setSession((current) => current
        ? { ...current, conversation: response.data.conversation }
        : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'ارسال پیام ناموفق بود.');
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (value: string) => new Intl.DateTimeFormat(
    isPersian ? 'fa-IR' : 'en-US',
    { hour: '2-digit', minute: '2-digit' },
  ).format(new Date(value));
  const toggleWidget = () => {
    const nextOpen = !open;
    const clientWidth = document.documentElement.clientWidth;
    setScrollbarWidth(nextOpen && clientWidth > 0
      ? Math.max(0, window.innerWidth - clientWidth)
      : 0);
    setOpen(nextOpen);
  };
  const closeWidget = () => {
    setScrollbarWidth(0);
    setOpen(false);
  };

  return (
    <div
      className={`public-live-chat-widget fixed bottom-5 z-70 flex flex-col gap-3 ${isPersian ? 'items-start' : 'items-end'}`}
      style={{ right: `calc(1.25rem + ${open ? scrollbarWidth : 0}px)` }}
    >
      {open && (
        <section
          aria-label={isPersian ? 'گفتگوی آنلاین' : 'Live chat'}
          className="theme-solid-surface flex h-[min(34rem,calc(100dvh-7rem))] w-88 max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden overscroll-contain rounded-3xl border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) shadow-2xl"
        >
          <header
            className="flex items-center justify-between border-b border-(--theme-border) px-3 py-2.5 sm:px-4 sm:py-3"
            style={{ backgroundColor: 'color-mix(in srgb, var(--theme-primary) 7%, var(--theme-surface))' }}
          >
            <div className="flex items-center gap-3">
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-(--theme-primary) text-(--theme-primary-foreground) sm:h-10 sm:w-10">
                <Headset className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -inset-e-0.5 h-3 w-3 rounded-full border-2 border-(--theme-surface) bg-emerald-500" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-(--theme-text)">{isPersian ? 'پشتیبانی آنلاین' : 'Online support'}</h2>
                <p className="text-[11px] text-(--theme-text-muted)">
                  {session?.conversation.status === 'closed'
                    ? (isPersian ? 'گفتگو بسته شده' : 'Conversation closed')
                    : (isPersian ? 'پیام شما را پاسخ می‌دهیم' : 'We are here to help')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeWidget}
              aria-label={isPersian ? 'بستن پنجرهٔ گفتگو' : 'Close chat window'}
              title={isPersian ? 'بستن پنجرهٔ گفتگو' : 'Close chat window'}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) hover:text-(--theme-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary)"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          {(loadingFaqs || faqLoadError || faqs.length > 0) && (
            <section aria-label={isPersian ? 'پرسش‌های متداول گفتگوی زنده' : 'Live chat FAQs'} className="shrink-0 border-b border-(--theme-border)">
              {faqs.length > 0 ? (
                <details className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 bg-(--theme-primary)/5 px-3 py-2 text-xs text-(--theme-text) marker:hidden sm:min-h-14 sm:gap-2.5 sm:px-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink) sm:h-9 sm:w-9">
                      <CircleHelp className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold">{isPersian ? 'سوالات متداول' : 'Frequently asked questions'}</span>
                      <span className="mt-0.5 block text-[10px] leading-4 text-(--theme-text-muted)">
                        {isPersian ? 'برای دیدن پاسخ‌های فوری، اینجا را باز کنید' : 'Open for quick answers'}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-(--theme-primary)/20 bg-(--theme-surface) px-2 py-1 text-[10px] font-semibold text-(--theme-primary-ink)">
                      {faqs.length.toLocaleString(isPersian ? 'fa-IR' : 'en-US')} {isPersian ? 'پاسخ' : 'answers'}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-(--theme-text-muted) transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="live-chat-scrollbar-hidden max-h-44 space-y-1 overflow-y-auto px-3 pb-3">
                    {faqs.map((faq) => (
                      <details key={faq.id} className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-3 py-2">
                        <summary className="cursor-pointer text-xs font-semibold leading-5 text-(--theme-text)">
                          {isPersian ? faq.question_fa : (faq.question_en || faq.question_fa)}
                        </summary>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-(--theme-text-muted)">
                          {isPersian ? faq.answer_fa : (faq.answer_en || faq.answer_fa)}
                        </p>
                      </details>
                    ))}
                  </div>
                </details>
              ) : (
                <p role={faqLoadError ? 'alert' : 'status'} className="px-4 py-2 text-[11px] text-(--theme-text-muted)">
                  {faqLoadError || (isPersian ? 'در حال دریافت پرسش‌های متداول...' : 'Loading FAQs...')}
                </p>
              )}
            </section>
          )}

          {!session ? (
            <form onSubmit={startConversation} className="live-chat-scrollbar-hidden min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-3 sm:space-y-4 sm:p-5">
              <div className="rounded-2xl rounded-es-sm bg-(--theme-surface-muted) p-2.5 text-xs leading-5 text-(--theme-text) sm:p-4 sm:text-sm sm:leading-7">
                {isPersian
                  ? 'سلام! به پشتیبانی آنلاین پارس پولاد خوش آمدید. برای ارتباط با کارشناسان، گفتگوی خود را آغاز کنید.'
                  : 'Hello! Welcome to Pars Poolad online support. Start a conversation to reach our team.'}
              </div>
              <div className="space-y-2 sm:space-y-3">
                <label htmlFor="live-chat-name" className="block text-[11px] font-medium text-(--theme-text-muted) sm:text-xs">
                  {isPersian ? 'نام شما *' : 'Your name *'}
                </label>
                <input
                  id="live-chat-name"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  required
                  maxLength={120}
                  autoComplete="name"
                  className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:outline-none sm:py-2.5"
                />
                <label htmlFor="live-chat-email" className="block text-[11px] font-medium text-(--theme-text-muted) sm:text-xs">
                  {isPersian ? 'ایمیل (یا شماره تلفن) *' : 'Email (or phone) *'}
                </label>
                <input
                  id="live-chat-email"
                  type="email"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  required={!customerPhone.trim()}
                  maxLength={254}
                  autoComplete="email"
                  dir="ltr"
                  className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:outline-none sm:py-2.5"
                />
                <label htmlFor="live-chat-phone" className="block text-[11px] font-medium text-(--theme-text-muted) sm:text-xs">
                  {isPersian ? 'شماره تلفن' : 'Phone number'}
                </label>
                <input
                  id="live-chat-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  required={!customerEmail.trim()}
                  maxLength={32}
                  autoComplete="tel"
                  dir="ltr"
                  className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:outline-none sm:py-2.5"
                />
                <p className="text-[10px] leading-4 text-(--theme-text-muted) sm:text-[11px]">
                  {isPersian ? 'برای شروع گفتگو نام و یکی از راه‌های تماس لازم است.' : 'Your name and one contact method are required.'}
                </p>
                {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
                <button type="submit" disabled={starting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-(--theme-primary) px-4 py-2.5 text-sm font-semibold text-(--theme-primary-foreground) transition hover:bg-(--theme-primary-hover) disabled:opacity-60 sm:py-3">
                  <MessageCircle className="h-4 w-4" />
                  {starting
                    ? (isPersian ? 'در حال اتصال...' : 'Connecting...')
                    : (isPersian ? 'شروع گفتگو' : 'Start chat')}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div ref={messagesContainerRef} className="live-chat-scrollbar-hidden min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-(--theme-surface-muted) p-4">
                {messagesMeta?.has_more && (
                  <button
                    type="button"
                    onClick={() => void loadOlderMessages()}
                    disabled={loadingOlder}
                    className="mx-auto flex items-center gap-1 rounded-full border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text-muted) transition hover:text-(--theme-text) disabled:opacity-60"
                  >
                    {loadingOlder ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <ChevronUp className="h-3.5 w-3.5" />}
                    {loadingOlder
                      ? (isPersian ? 'در حال بارگذاری...' : 'Loading...')
                      : (isPersian ? 'پیام‌های قبلی' : 'Earlier messages')}
                  </button>
                )}
                {messages.map((message) => {
                  const isCustomer = message.sender_type === 'customer';
                  const isSystem = message.sender_type === 'system';
                  return (
                    <div key={message.id} className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}>
                      <article className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                        isSystem
                          ? 'border border-(--theme-border) bg-(--theme-surface) text-(--theme-text-muted)'
                          : isCustomer
                            ? 'rounded-es-sm border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) shadow-sm'
                            : 'rounded-ee-sm bg-(--theme-primary) text-(--theme-primary-foreground)'
                      }`}>
                        {message.sender_type === 'agent' && message.sender_name && (
                          <p className="mb-1 text-[10px] font-bold opacity-80">{message.sender_name}</p>
                        )}
                        <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{message.body}</p>
                        <time className="mt-1 block text-end text-[10px] opacity-70">{formatMessageTime(message.created_at)}</time>
                      </article>
                    </div>
                  );
                })}
                {error && <p role="alert" className="rounded-lg bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-300">{error}</p>}
                {session.conversation.status === 'closed' && (
                  <div className="space-y-2 text-center">
                    <p className="text-xs text-(--theme-text-muted)">{isPersian ? 'این گفتگو بسته شده است.' : 'This conversation is closed.'}</p>
                    <button type="button" onClick={startNewConversation} className="inline-flex items-center gap-2 rounded-xl bg-(--theme-primary) px-4 py-2.5 text-xs font-semibold text-(--theme-primary-foreground) transition hover:bg-(--theme-primary-hover)">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {isPersian ? 'شروع گفتگوی جدید' : 'Start a new conversation'}
                    </button>
                  </div>
                )}
                <div ref={endRef} />
              </div>
              <form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-(--theme-border) bg-(--theme-surface) p-3">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  maxLength={2000}
                  rows={1}
                  disabled={sending || session.conversation.status === 'closed'}
                  aria-label={isPersian ? 'متن پیام' : 'Message'}
                  placeholder={isPersian ? 'پیام خود را بنویسید...' : 'Write a message...'}
                  className="max-h-28 min-h-10 flex-1 resize-y rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:outline-none"
                />
                <button type="submit" disabled={sending || !draft.trim() || session.conversation.status === 'closed'} aria-label={isPersian ? 'ارسال پیام' : 'Send message'} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-primary) text-(--theme-primary-foreground) transition hover:bg-(--theme-primary-hover) disabled:opacity-50">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={toggleWidget}
        aria-expanded={open}
        aria-label={isPersian ? (open ? 'بستن پشتیبانی آنلاین' : 'باز کردن پشتیبانی آنلاین') : (open ? 'Close online support' : 'Open online support')}
        data-open={open}
        className="live-chat-toggle relative grid place-items-center rounded-full"
      >
        <span className="live-chat-toggle-ring" aria-hidden="true" />
        <span className="live-chat-toggle-core" aria-hidden="true">
          <MessageCircle
            className={`absolute h-4 w-4 transition-all duration-300 ease-in-out motion-reduce:transition-none ${
              open ? '-rotate-180 scale-75 opacity-0' : 'rotate-0 scale-100 opacity-100'
            }`}
          />
          <X
            className={`absolute h-4 w-4 transition-all duration-300 ease-in-out motion-reduce:transition-none ${
              open ? 'rotate-0 scale-100 opacity-100' : 'rotate-180 scale-75 opacity-0'
            }`}
          />
        </span>
      </button>
    </div>
  );
};
