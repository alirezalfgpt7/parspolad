import React, { useEffect, useState } from 'react';
import { BellRing, Check, Mail, MessageSquareText, RotateCcw, Search } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { RichTextEditor } from '../../components/ui/RichTextEditor.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import { localizedText } from '../../utils/i18n.ts';

interface NotificationRecipient {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  group_id: number | null;
  group: { id: number; name_fa: string; name_en: string | null } | null;
  is_active: boolean;
}

interface NotificationEventRule {
  email_enabled: boolean;
  sms_enabled: boolean;
  email_subject: string;
  email_body: string;
  sms_body: string;
  recipient_ids: number[];
}

interface NotificationEvent {
  key: string;
  label_fa: string;
  label_en: string;
  description_fa: string;
  description_en: string;
  variables: string[];
  default_email_subject: string;
  default_email_body: string;
  rule: NotificationEventRule;
}

interface EventsResponse {
  events: NotificationEvent[];
  recipients: NotificationRecipient[];
  channels: { email_ready: boolean; sms_ready: boolean };
}

interface NotificationEventsPanelProps {
  addToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

const inputClass = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)';
const buttonClass = 'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:cursor-not-allowed disabled:opacity-50';

export const NotificationEventsPanel: React.FC<NotificationEventsPanelProps> = ({ addToast }) => {
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [data, setData] = useState<EventsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeEventKey, setActiveEventKey] = useState('');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await apiRequest<EventsResponse>('/admin/events');
      setData(response);
      setActiveEventKey((current) => current || response.events[0]?.key || '');
    } catch (error) {
      const message = error instanceof Error ? error.message : text('دریافت تنظیمات ایونت‌ها ناموفق بود.', 'Failed to load event settings.');
      setLoadError(message);
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const activeEvent = data?.events.find((event) => event.key === activeEventKey);
  const activeRecipients = data?.recipients.filter((recipient) => recipient.is_active) ?? [];
  const recipientQuery = recipientSearch.trim().toLocaleLowerCase();
  const matchingRecipients = activeRecipients.filter((recipient) => [
    recipient.name,
    recipient.email ?? '',
    recipient.phone ?? '',
    localizedText(language, recipient.group?.name_fa, recipient.group?.name_en) ?? '',
  ].join(' ').toLocaleLowerCase().includes(recipientQuery));
  const visibleRecipients = matchingRecipients.slice(0, 100);

  const updateEventRule = (patch: Partial<NotificationEventRule>) => {
    if (!activeEvent) return;
    setData((current) => current ? {
      ...current,
      events: current.events.map((event) => event.key === activeEvent.key
        ? { ...event, rule: { ...event.rule, ...patch } }
        : event),
    } : current);
  };

  const saveEvent = async () => {
    if (!activeEvent) return;
    setSavingEvent(true);
    try {
      const response = await apiRequest<{ event: NotificationEvent }>(`/admin/events/${activeEvent.key}`, {
        method: 'PUT',
        body: JSON.stringify(activeEvent.rule),
      });
      setData((current) => current ? {
        ...current,
        events: current.events.map((event) => event.key === activeEvent.key ? response.event : event),
      } : current);
      addToast('success', text('تنظیمات این رویداد ذخیره شد.', 'Event settings saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیرهٔ رویداد ناموفق بود.', 'Failed to save event settings.'));
    } finally {
      setSavingEvent(false);
    }
  };

  if (loading && !data) {
    return <p role="status" className="rounded-xl border border-(--theme-border) p-5 text-sm text-(--theme-text-muted)">{text('در حال بارگذاری ایونت‌ها و مخاطبان...', 'Loading events and recipients...')}</p>;
  }
  if (!data && loadError) {
    return <div role="alert" className="rounded-xl border border-(--theme-border) bg-(--theme-card-surface) p-5 text-sm text-(--theme-text)">
      <p>{loadError}</p>
      <button type="button" onClick={() => void load()} disabled={loading} className={`${buttonClass} mt-3`}>{text('تلاش دوباره', 'Try again')}</button>
    </div>;
  }
  if (!data) return null;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink)"><BellRing className="h-5 w-5" /></span>
            <div>
              <h2 className="text-sm font-bold text-(--theme-text)">{text('قواعد اعلان رویدادها', 'Event notification rules')}</h2>
              <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">{text('رویداد را انتخاب کنید، کانال‌ها و مخاطبان را تعیین و متن قابل‌جایگذاری تنظیم کنید.', 'Choose an event, channels, recipients, and message templates.')}</p>
              <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">{text('اعلان داخل پنل برای کاربران فعالِ عضو سایت با مجوز مرتبط، خودکار ثبت می‌شود؛ برای اعضای شرکت بدون حساب پنل، رویداد و گیرندهٔ ایمیل یا پیامک را اینجا تنظیم کنید.', 'In-app notifications are automatic for active users with the relevant permission. Configure email or SMS recipients here for company members without portal accounts.')}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${data.channels.email_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><Mail className="h-3.5 w-3.5" /> {text('ایمیل', 'Email')} {data.channels.email_ready ? text('پیکربندی شده', 'Configured') : text('نیازمند تنظیم', 'Needs setup')}</span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${data.channels.sms_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><MessageSquareText className="h-3.5 w-3.5" /> {text('پیامک', 'SMS')} {data.channels.sms_ready ? text('پیکربندی شده', 'Configured') : text('نیازمند تنظیم', 'Needs setup')}</span>
          </div>
        </div>

        <div className="grid items-end gap-3 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <SearchableSelect
            ariaLabel={text('انتخاب رویداد', 'Select event')}
            value={activeEventKey}
            onChange={(key) => {
              setActiveEventKey(key);
              setRecipientSearch('');
            }}
            options={data.events.map((event) => ({
              value: event.key,
              label: localizedText(language, event.label_fa, event.label_en),
              sublabel: localizedText(language, event.description_fa, event.description_en),
            }))}
            placeholder={text('رویداد را انتخاب کنید...', 'Select an event...')}
            allowClear
          />
          {activeEvent && (
            <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3 text-xs leading-6 text-(--theme-text-muted)">
              {localizedText(language, activeEvent.description_fa, activeEvent.description_en)}
            </p>
          )}
        </div>

        {activeEvent && (
            <div className="min-w-0 space-y-4 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-(--theme-text)">{localizedText(language, activeEvent.label_fa, activeEvent.label_en)}</h3>
                  <p className="mt-1 text-xs text-(--theme-text-muted)">{text('قالب‌ها می‌توانند از این متغیرها استفاده کنند: ', 'Templates can use these variables: ')}{activeEvent.variables.map((item) => `{${item}}`).join(', ')}</p>
                </div>
                <button type="button" onClick={() => void saveEvent()} disabled={savingEvent} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-(--theme-btn-bg) px-3 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50">
                  <Check className="h-4 w-4" /> {savingEvent ? text('در حال ذخیره...', 'Saving...') : text('ذخیره رویداد', 'Save event')}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-lg border border-(--theme-border) p-3 text-xs font-semibold text-(--theme-text)">
                  <input type="checkbox" checked={activeEvent.rule.email_enabled} onChange={(event) => updateEventRule({ email_enabled: event.target.checked })} className="h-4 w-4 accent-(--theme-primary)" />
                  <Mail className="h-4 w-4 text-(--theme-primary-ink)" /> {text('ارسال از طریق ایمیل', 'Send by email')}
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-(--theme-border) p-3 text-xs font-semibold text-(--theme-text)">
                  <input type="checkbox" checked={activeEvent.rule.sms_enabled} onChange={(event) => updateEventRule({ sms_enabled: event.target.checked })} className="h-4 w-4 accent-(--theme-primary)" />
                  <MessageSquareText className="h-4 w-4 text-(--theme-primary-ink)" /> {text('ارسال از طریق پیامک', 'Send by SMS')}
                </label>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-(--theme-text)">{text('مخاطبان این رویداد', 'Event recipients')}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-(--theme-text-muted)" aria-live="polite">
                      {activeEvent.rule.recipient_ids.length} {text('انتخاب‌شده', 'selected')}
                    </span>
                    {activeEvent.rule.recipient_ids.length > 0 && (
                      <button
                        type="button"
                        onClick={() => updateEventRule({ recipient_ids: [] })}
                        className="font-semibold text-(--theme-link) hover:underline"
                      >
                        {text('پاک‌کردن انتخاب‌ها', 'Clear selection')}
                      </button>
                    )}
                  </div>
                </div>
                <label className="relative block">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-text-muted)" />
                  <input
                    type="search"
                    value={recipientSearch}
                    onChange={(event) => setRecipientSearch(event.target.value)}
                    aria-label={text('جست‌وجوی مخاطبان رویداد', 'Search event recipients')}
                    placeholder={text('جست‌وجوی نام، ایمیل، شماره یا گروه...', 'Search name, email, phone, or group...')}
                    className={`${inputClass} ps-9`}
                  />
                </label>
                <div
                  role="group"
                  aria-label={text('انتخاب مخاطبان رویداد', 'Select event recipients')}
                  className="max-h-60 space-y-1 overflow-y-auto rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-2"
                >
                  {visibleRecipients.length === 0 ? (
                    <p className="p-3 text-center text-(--theme-text-muted)">{text('مخاطبی پیدا نشد.', 'No recipients found.')}</p>
                  ) : visibleRecipients.map((recipient) => {
                    const checked = activeEvent.rule.recipient_ids.includes(recipient.id);
                    return (
                      <label
                        key={recipient.id}
                        className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-(--theme-surface)"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => updateEventRule({
                            recipient_ids: checked
                              ? activeEvent.rule.recipient_ids.filter((id) => id !== recipient.id)
                              : [...activeEvent.rule.recipient_ids, recipient.id],
                          })}
                          aria-label={`مخاطب ${recipient.name}`}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-(--theme-primary)"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-(--theme-text)">{recipient.name}</span>
                          <span className="mt-0.5 flex flex-wrap gap-x-3 text-[10px] font-normal text-(--theme-text-muted)">
                            {recipient.group && <span>{localizedText(language, recipient.group.name_fa, recipient.group.name_en)}</span>}
                            {recipient.email && <span dir="ltr">{recipient.email}</span>}
                            {recipient.phone && <span dir="ltr">{recipient.phone}</span>}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <span className="block text-[11px] font-normal text-(--theme-text-muted)">
                  {text('فقط مخاطبان فعال نمایش داده می‌شوند.', 'Only active recipients are shown.')} {matchingRecipients.length > 100 && text('بیش از ۱۰۰ مورد پیدا شد؛ برای محدودکردن نتایج جست‌وجو کنید.', 'More than 100 matches; search to narrow the results.')}
                </span>
              </div>
              {activeEvent.rule.email_enabled && (
                <div className="grid gap-3">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('موضوع ایمیل', 'Email subject')}</span>
                    <input value={activeEvent.rule.email_subject} onChange={(event) => updateEventRule({ email_subject: event.target.value })} className={inputClass} />
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-(--theme-text)">{text('قالب HTML ایمیل', 'HTML email template')}</h4>
                      <p className="mt-1 text-[11px] leading-5 text-(--theme-text-muted)">{text('متغیرهای این رویداد را در متن نگه دارید تا با اطلاعات واقعی جایگزین شوند.', 'Keep event variables in the template; they will be replaced with actual values.')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateEventRule({
                        email_subject: activeEvent.default_email_subject,
                        email_body: activeEvent.default_email_body,
                      })}
                      title={text('بازگردانی قالب پیش‌فرض این رویداد', 'Restore this event’s default template')}
                      aria-label={text('بازگردانی قالب پیش‌فرض این رویداد', 'Restore this event’s default template')}
                      className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted)"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {text('قالب پیش‌فرض', 'Default template')}
                    </button>
                  </div>
                  <RichTextEditor
                    label={`${text('متن ایمیل', 'Email body')} · ${localizedText(language, activeEvent.label_fa, activeEvent.label_en)}`}
                    value={activeEvent.rule.email_body}
                    onChange={(html) => updateEventRule({ email_body: html })}
                    minHeight={280}
                  />
                </div>
              )}
              {activeEvent.rule.sms_enabled && (
                <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>{text('متن پیامک', 'SMS message')}</span><textarea rows={3} value={activeEvent.rule.sms_body} onChange={(event) => updateEventRule({ sms_body: event.target.value })} className={`${inputClass} resize-y`} /></label>
              )}
            </div>
        )}
      </section>
    </div>
  );
};
