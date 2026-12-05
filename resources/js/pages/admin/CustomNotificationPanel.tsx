import React, { useEffect, useState } from 'react';
import { Mail, MessageSquareText, Send } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { useAppStore } from '../../store/useAppStore.ts';

interface Recipient {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  group: { name_fa: string } | null;
  is_active: boolean;
}

interface EventData {
  recipients: Recipient[];
  channels: { email_ready: boolean; sms_ready: boolean };
}

const INPUT_CLASS = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)';

export const CustomNotificationPanel: React.FC = () => {
  const addToast = useAppStore((state) => state.addToast);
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
        if (active) addToast('error', error instanceof Error ? error.message : 'دریافت اطلاعات ارسال پیام ناموفق بود.');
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
      addToast('success', `${response.queued} ارسال در صف قرار گرفت.`);
      setRecipientIds([]);
      setBody('');
      setSubject('');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ارسال پیام ناموفق بود.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <p role="status" className="rounded-xl border border-(--theme-border) p-5 text-sm text-(--theme-text-muted)">در حال بارگذاری مخاطبان...</p>;
  }

  return (
    <section className="space-y-5 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink)"><Send className="h-5 w-5" /></span>
        <div>
          <h2 className="text-sm font-bold text-(--theme-text)">ارسال پیام سفارشی</h2>
          <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">پیام ایمیل یا پیامک را برای مخاطبان فعال صف کنید.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect
          label="کانال ارسال"
          value={channel}
          onChange={(value) => {
            setChannel(value as 'email' | 'sms');
            setRecipientIds([]);
          }}
          options={[
            { value: 'email', label: 'ایمیل' },
            { value: 'sms', label: 'پیامک' },
          ]}
          compact
        />
        <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
          <span>مخاطبان فعال</span>
          <select
            multiple
            value={recipientIds.map(String)}
            onChange={(event) => setRecipientIds(Array.from(event.target.selectedOptions, (option) => Number(option.value)))}
            className={`${INPUT_CLASS} min-h-28`}
            aria-label="انتخاب مخاطبان پیام سفارشی"
          >
            {eligibleRecipients.map((recipient) => (
              <option key={recipient.id} value={recipient.id}>
                {recipient.name}{recipient.group?.name_fa ? ` — ${recipient.group.name_fa}` : ''}
              </option>
            ))}
          </select>
          <span className="block font-normal text-(--theme-text-muted)">برای انتخاب چند مخاطب از Ctrl یا Command استفاده کنید.</span>
        </label>
      </div>
      <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${channels?.email_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><Mail className="h-3.5 w-3.5" /> ایمیل {channels?.email_ready ? 'آماده' : 'نیازمند تنظیم'}</span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${channels?.sms_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><MessageSquareText className="h-3.5 w-3.5" /> پیامک {channels?.sms_ready ? 'آماده' : 'نیازمند تنظیم'}</span>
      </div>
      {channel === 'email' && (
        <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
          <span>موضوع ایمیل</span>
          <input value={subject} onChange={(event) => setSubject(event.target.value)} className={INPUT_CLASS} />
        </label>
      )}
      <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
        <span>متن پیام</span>
        <textarea rows={5} value={body} onChange={(event) => setBody(event.target.value)} className={`${INPUT_CLASS} resize-y`} />
      </label>
      <button
        type="button"
        onClick={() => void send()}
        disabled={sending || recipientIds.length === 0 || !body.trim() || (channel === 'email' && !subject.trim())}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        {sending ? 'در حال صف‌کردن...' : 'قرار دادن در صف ارسال'}
      </button>
    </section>
  );
};
