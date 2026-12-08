import React, { useEffect, useState } from 'react';
import { Mail, MessageSquareText, Send } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import { localizedText } from '../../utils/i18n.ts';

interface Recipient {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  group: { name_fa: string; name_en?: string | null } | null;
  is_active: boolean;
}

interface EventData {
  recipients: Recipient[];
  channels: { email_ready: boolean; sms_ready: boolean };
}

const INPUT_CLASS = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)';

export const CustomNotificationPanel: React.FC = () => {
  const addToast = useAppStore((state) => state.addToast);
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [channels, setChannels] = useState<EventData['channels'] | null>(null);
  const [channel, setChannel] = useState<'email' | 'sms'>('email');
  const [recipientIds, setRecipientIds] = useState<number[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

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

  const eligibleRecipients = recipients.filter((recipient) =>
    recipient.is_active && (channel === 'email' ? Boolean(recipient.email) : Boolean(recipient.phone)),
  );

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
    <section className="space-y-5 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink)"><Send className="h-5 w-5" /></span>
        <div>
          <h2 className="text-sm font-bold text-(--theme-text)">{text('ارسال پیام سفارشی', 'Send a custom message')}</h2>
          <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">{text('پیام ایمیل یا پیامک را برای مخاطبان فعال صف کنید.', 'Queue an email or SMS message for active recipients.')}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect
          label={text('کانال ارسال', 'Delivery channel')}
          value={channel}
          onChange={(value) => {
            setChannel(value as 'email' | 'sms');
            setRecipientIds([]);
          }}
          options={[
            { value: 'email', label: text('ایمیل', 'Email') },
            { value: 'sms', label: text('پیامک', 'SMS') },
          ]}
          compact
        />
        <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
          <span>{text('مخاطبان فعال', 'Active recipients')}</span>
          <select
            multiple
            value={recipientIds.map(String)}
            onChange={(event) => setRecipientIds(Array.from(event.target.selectedOptions, (option) => Number(option.value)))}
            className={`${INPUT_CLASS} min-h-28`}
            aria-label={text('انتخاب مخاطبان پیام سفارشی', 'Select custom message recipients')}
          >
            {eligibleRecipients.map((recipient) => (
              <option key={recipient.id} value={recipient.id}>
                {recipient.name}{recipient.group ? ` — ${localizedText(language, recipient.group.name_fa, recipient.group.name_en)}` : ''}
              </option>
            ))}
          </select>
          <span className="block font-normal text-(--theme-text-muted)">{text('برای انتخاب چند مخاطب از Ctrl یا Command استفاده کنید.', 'Use Ctrl or Command to select multiple recipients.')}</span>
        </label>
      </div>
      <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${channels?.email_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><Mail className="h-3.5 w-3.5" /> {text('ایمیل', 'Email')} {channels?.email_ready ? text('آماده', 'Ready') : text('نیازمند تنظیم', 'Needs setup')}</span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${channels?.sms_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><MessageSquareText className="h-3.5 w-3.5" /> {text('پیامک', 'SMS')} {channels?.sms_ready ? text('آماده', 'Ready') : text('نیازمند تنظیم', 'Needs setup')}</span>
      </div>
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
      <button
        type="button"
        onClick={() => void send()}
        disabled={sending || recipientIds.length === 0 || !body.trim() || (channel === 'email' && !subject.trim())}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {sending ? text('در حال صف‌کردن...', 'Queueing...') : text('قرار دادن در صف ارسال', 'Queue message')}
      </button>
    </section>
  );
};
