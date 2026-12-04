import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, Check, Mail, MessageSquareText, Pencil, Plus, Send, Trash2, Users, X } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';

interface NotificationRecipient {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  group_id: number | null;
  group: { id: number; name_fa: string; name_en: string | null } | null;
  is_active: boolean;
}

interface NotificationRecipientGroup {
  id: number;
  name_fa: string;
  name_en: string | null;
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
  description_fa: string;
  variables: string[];
  rule: NotificationEventRule;
}

interface EventsResponse {
  events: NotificationEvent[];
  recipients: NotificationRecipient[];
  groups: NotificationRecipientGroup[];
  channels: { email_ready: boolean; sms_ready: boolean };
}

interface RecipientForm {
  name: string;
  email: string;
  phone: string;
  group_id: string;
  is_active: boolean;
}

const emptyRecipient: RecipientForm = {
  name: '',
  email: '',
  phone: '',
  group_id: '',
  is_active: true,
};

interface NotificationEventsPanelProps {
  addToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

const inputClass = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)';
const buttonClass = 'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:cursor-not-allowed disabled:opacity-50';

export const NotificationEventsPanel: React.FC<NotificationEventsPanelProps> = ({ addToast }) => {
  const [data, setData] = useState<EventsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeEventKey, setActiveEventKey] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);
  const [recipientForm, setRecipientForm] = useState<RecipientForm>(emptyRecipient);
  const [editingRecipientId, setEditingRecipientId] = useState<number | null>(null);
  const [savingRecipient, setSavingRecipient] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [sendRecipientIds, setSendRecipientIds] = useState<number[]>([]);
  const [sendChannel, setSendChannel] = useState<'email' | 'sms'>('email');
  const [sendSubject, setSendSubject] = useState('');
  const [sendBody, setSendBody] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await apiRequest<EventsResponse>('/admin/events');
      setData(response);
      setActiveEventKey((current) => current || response.events[0]?.key || '');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'دریافت تنظیمات ایونت‌ها ناموفق بود.';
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
  const activeRecipients = useMemo(() => data?.recipients.filter((recipient) => recipient.is_active) ?? [], [data]);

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
      addToast('success', 'تنظیمات این رویداد ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیرهٔ رویداد ناموفق بود.');
    } finally {
      setSavingEvent(false);
    }
  };

  const saveRecipient = async () => {
    setSavingRecipient(true);
    try {
      const response = await apiRequest<{ data: NotificationRecipient }>(
        editingRecipientId
          ? `/admin/notification-recipients/${editingRecipientId}`
          : '/admin/notification-recipients',
        {
          method: editingRecipientId ? 'PUT' : 'POST',
          body: JSON.stringify(recipientForm),
        },
      );
      setData((current) => current ? {
        ...current,
        recipients: editingRecipientId
          ? current.recipients.map((item) => item.id === response.data.id ? response.data : item)
          : [response.data, ...current.recipients],
      } : current);
      setRecipientForm(emptyRecipient);
      setEditingRecipientId(null);
      addToast('success', editingRecipientId ? 'مخاطب ویرایش شد.' : 'مخاطب به دفترچه اضافه شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیرهٔ مخاطب ناموفق بود.');
    } finally {
      setSavingRecipient(false);
    }
  };

  const bulkAction = async (action: 'activate' | 'deactivate' | 'delete') => {
    if (!selectedIds.length) return;
    if (action === 'delete' && !window.confirm(`حذف ${selectedIds.length} مخاطب انتخاب‌شده؟`)) return;
    try {
      await apiRequest('/admin/notification-recipients/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action }),
      });
      if (action === 'delete') {
        setData((current) => current ? {
          ...current,
          recipients: current.recipients.filter((recipient) => !selectedIds.includes(recipient.id)),
          events: current.events.map((event) => ({
            ...event,
            rule: { ...event.rule, recipient_ids: event.rule.recipient_ids.filter((id) => !selectedIds.includes(id)) },
          })),
        } : current);
      } else {
        setData((current) => current ? {
          ...current,
          recipients: current.recipients.map((recipient) => selectedIds.includes(recipient.id)
            ? { ...recipient, is_active: action === 'activate' }
            : recipient),
        } : current);
      }
      setSelectedIds([]);
      addToast('success', 'عملیات گروهی انجام شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'عملیات گروهی ناموفق بود.');
    }
  };

  const editRecipient = (recipient: NotificationRecipient) => {
    setEditingRecipientId(recipient.id);
    setRecipientForm({
      name: recipient.name,
      email: recipient.email ?? '',
      phone: recipient.phone ?? '',
      group_id: recipient.group_id?.toString() ?? '',
      is_active: recipient.is_active,
    });
  };

  const deleteRecipient = async (recipient: NotificationRecipient) => {
    if (!window.confirm(`مخاطب «${recipient.name}» حذف شود؟`)) return;
    try {
      await apiRequest(`/admin/notification-recipients/${recipient.id}`, { method: 'DELETE' });
      setData((current) => current ? {
        ...current,
        recipients: current.recipients.filter((item) => item.id !== recipient.id),
        events: current.events.map((event) => ({
          ...event,
          rule: { ...event.rule, recipient_ids: event.rule.recipient_ids.filter((id) => id !== recipient.id) },
        })),
      } : current);
      setSelectedIds((ids) => ids.filter((id) => id !== recipient.id));
      addToast('success', 'مخاطب حذف شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف مخاطب ناموفق بود.');
    }
  };

  const sendCustom = async () => {
    setSending(true);
    try {
      const response = await apiRequest<{ queued: number }>('/admin/events/send', {
        method: 'POST',
        body: JSON.stringify({
          recipient_ids: sendRecipientIds,
          channel: sendChannel,
          subject: sendSubject,
          body: sendBody,
        }),
      });
      addToast('success', `${response.queued} ارسال در صف قرار گرفت.`);
      setSendBody('');
      setSendSubject('');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ارسال پیام ناموفق بود.');
    } finally {
      setSending(false);
    }
  };

  const columns: Column<NotificationRecipient>[] = [
    {
      key: 'select',
      header: <input
        type="checkbox"
        aria-label="انتخاب همهٔ مخاطبان"
        checked={Boolean(data?.recipients.length) && selectedIds.length === data?.recipients.length}
        onChange={(event) => setSelectedIds(event.target.checked ? data?.recipients.map((item) => item.id) ?? [] : [])}
        className="h-4 w-4 accent-(--theme-primary)"
      />,
      align: 'center',
      hideable: false,
      render: (recipient) => <input
        type="checkbox"
        aria-label={`انتخاب ${recipient.name}`}
        checked={selectedIds.includes(recipient.id)}
        onChange={(event) => setSelectedIds((ids) => event.target.checked
          ? [...ids, recipient.id]
          : ids.filter((id) => id !== recipient.id))}
        className="h-4 w-4 accent-(--theme-primary)"
      />,
    },
    { key: 'name', header: 'نام', sortValue: (recipient) => recipient.name, render: (recipient) => <span className="font-semibold">{recipient.name}</span> },
    { key: 'group', header: 'گروه', sortValue: (recipient) => recipient.group?.name_fa ?? '', render: (recipient) => recipient.group?.name_fa || '—' },
    { key: 'email', header: 'ایمیل', sortValue: (recipient) => recipient.email ?? '', render: (recipient) => <span dir="ltr" className="inline-block text-start">{recipient.email || '—'}</span> },
    { key: 'phone', header: 'شماره تماس', sortValue: (recipient) => recipient.phone ?? '', render: (recipient) => <span dir="ltr" className="inline-block text-start">{recipient.phone || '—'}</span> },
    {
      key: 'status',
      header: 'وضعیت',
      sortValue: (recipient) => Number(recipient.is_active),
      render: (recipient) => <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${recipient.is_active ? 'bg-emerald-500/10 text-emerald-700' : 'bg-(--theme-surface-muted) text-(--theme-text-muted)'}`}>
        {recipient.is_active ? 'فعال' : 'غیرفعال'}
      </span>,
    },
    {
      key: 'actions',
      header: 'عملیات',
      hideable: false,
      render: (recipient) => <div className="flex items-center justify-center gap-1">
        <button type="button" onClick={() => editRecipient(recipient)} className={buttonClass} aria-label={`ویرایش ${recipient.name}`}><Pencil className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => void deleteRecipient(recipient)} className={`${buttonClass} text-red-600`} aria-label={`حذف ${recipient.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
      </div>,
    },
  ];

  if (loading && !data) {
    return <p role="status" className="rounded-xl border border-(--theme-border) p-5 text-sm text-(--theme-text-muted)">در حال بارگذاری ایونت‌ها و مخاطبان...</p>;
  }
  if (!data && loadError) {
    return <div role="alert" className="rounded-xl border border-(--theme-border) bg-(--theme-card-surface) p-5 text-sm text-(--theme-text)">
      <p>{loadError}</p>
      <button type="button" onClick={() => void load()} disabled={loading} className={`${buttonClass} mt-3`}>تلاش دوباره</button>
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
              <h2 className="text-sm font-bold text-(--theme-text)">قواعد اعلان رویدادها</h2>
              <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">رویداد را انتخاب کنید، کانال‌ها و مخاطبان را تعیین و متن قابل‌جایگذاری تنظیم کنید.</p>
              <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">اعلان داخل پنل برای کاربران فعالِ عضو سایت با مجوز مرتبط، خودکار ثبت می‌شود؛ برای اعضای شرکت بدون حساب پنل، رویداد و گیرندهٔ ایمیل یا پیامک را اینجا تنظیم کنید.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${data.channels.email_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><Mail className="h-3.5 w-3.5" /> ایمیل {data.channels.email_ready ? 'پیکربندی شده' : 'نیازمند تنظیم'}</span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${data.channels.sms_ready ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}><MessageSquareText className="h-3.5 w-3.5" /> پیامک {data.channels.sms_ready ? 'پیکربندی شده' : 'نیازمند تنظیم'}</span>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(13rem,0.75fr)_minmax(0,1.5fr)]">
          <nav aria-label="انتخاب رویداد" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {data.events.map((event) => (
              <button
                key={event.key}
                type="button"
                onClick={() => setActiveEventKey(event.key)}
                aria-pressed={activeEventKey === event.key}
                className={`min-w-52 rounded-xl border p-3 text-start transition lg:min-w-0 ${activeEventKey === event.key ? 'border-(--theme-primary) bg-(--theme-primary)/8' : 'border-(--theme-border) bg-(--theme-surface) hover:bg-(--theme-surface-muted)'}`}
              >
                <span className="block text-xs font-bold text-(--theme-text)">{event.label_fa}</span>
                <span className="mt-1 block text-[11px] leading-5 text-(--theme-text-muted)">{event.description_fa}</span>
              </button>
            ))}
          </nav>

          {activeEvent && (
            <div className="min-w-0 space-y-4 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-(--theme-text)">{activeEvent.label_fa}</h3>
                  <p className="mt-1 text-xs text-(--theme-text-muted)">قالب‌ها می‌توانند از این متغیرها استفاده کنند: {activeEvent.variables.map((item) => `{${item}}`).join('، ')}</p>
                </div>
                <button type="button" onClick={() => void saveEvent()} disabled={savingEvent} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-(--theme-btn-bg) px-3 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50">
                  <Check className="h-4 w-4" /> {savingEvent ? 'در حال ذخیره...' : 'ذخیره رویداد'}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-lg border border-(--theme-border) p-3 text-xs font-semibold text-(--theme-text)">
                  <input type="checkbox" checked={activeEvent.rule.email_enabled} onChange={(event) => updateEventRule({ email_enabled: event.target.checked })} className="h-4 w-4 accent-(--theme-primary)" />
                  <Mail className="h-4 w-4 text-(--theme-primary-ink)" /> ارسال از طریق ایمیل
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-(--theme-border) p-3 text-xs font-semibold text-(--theme-text)">
                  <input type="checkbox" checked={activeEvent.rule.sms_enabled} onChange={(event) => updateEventRule({ sms_enabled: event.target.checked })} className="h-4 w-4 accent-(--theme-primary)" />
                  <MessageSquareText className="h-4 w-4 text-(--theme-primary-ink)" /> ارسال از طریق پیامک
                </label>
              </div>
              <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
                <span>مخاطبان این رویداد</span>
                <select
                  multiple
                  value={activeEvent.rule.recipient_ids.map(String)}
                  onChange={(event) => updateEventRule({ recipient_ids: Array.from(event.target.selectedOptions, (option) => Number(option.value)) })}
                  className={`${inputClass} min-h-28`}
                  aria-label="انتخاب مخاطبان رویداد"
                >
                  {activeRecipients.map((recipient) => <option key={recipient.id} value={recipient.id}>{recipient.name}{recipient.group?.name_fa ? ` — ${recipient.group.name_fa}` : ''}</option>)}
                </select>
                <span className="block font-normal text-(--theme-text-muted)">برای انتخاب چند مخاطب از Ctrl یا Command استفاده کنید. فقط مخاطبان فعال نمایش داده می‌شوند.</span>
              </label>
              {activeEvent.rule.email_enabled && (
                <div className="grid gap-3">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>موضوع ایمیل</span><input value={activeEvent.rule.email_subject} onChange={(event) => updateEventRule({ email_subject: event.target.value })} className={inputClass} /></label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>متن ایمیل</span><textarea rows={4} value={activeEvent.rule.email_body} onChange={(event) => updateEventRule({ email_body: event.target.value })} className={`${inputClass} resize-y`} /></label>
                </div>
              )}
              {activeEvent.rule.sms_enabled && (
                <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>متن پیامک</span><textarea rows={3} value={activeEvent.rule.sms_body} onChange={(event) => updateEventRule({ sms_body: event.target.value })} className={`${inputClass} resize-y`} /></label>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink)"><Users className="h-5 w-5" /></span>
            <div><h2 className="text-sm font-bold text-(--theme-text)">دفترچهٔ ایمیل و شماره‌ها</h2><p className="mt-1 text-xs text-(--theme-text-muted)">مخاطبان را دسته‌بندی، ویرایش و با عملیات گروهی مدیریت کنید.</p></div>
          </div>
          <button type="button" onClick={() => { setEditingRecipientId(null); setRecipientForm(emptyRecipient); }} className={buttonClass}><Plus className="h-4 w-4" /> مخاطب تازه</button>
        </div>

        <form
          onSubmit={(event) => { event.preventDefault(); void saveRecipient(); }}
          className="grid gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-4 sm:grid-cols-2 xl:grid-cols-5"
        >
          <input required value={recipientForm.name} onChange={(event) => setRecipientForm({ ...recipientForm, name: event.target.value })} placeholder="نام مخاطب" aria-label="نام مخاطب" className={inputClass} />
          <input dir="ltr" type="email" value={recipientForm.email} onChange={(event) => setRecipientForm({ ...recipientForm, email: event.target.value })} placeholder="ایمیل" aria-label="ایمیل مخاطب" className={inputClass} />
          <input dir="ltr" value={recipientForm.phone} onChange={(event) => setRecipientForm({ ...recipientForm, phone: event.target.value })} placeholder="شماره تماس" aria-label="شماره تماس مخاطب" className={inputClass} />
          <SearchableSelect
            ariaLabel="گروه مخاطب"
            value={recipientForm.group_id}
            onChange={(group_id) => setRecipientForm({ ...recipientForm, group_id })}
            options={[
              { value: '', label: 'بدون گروه' },
              ...data.groups.map((group) => ({ value: String(group.id), label: group.name_fa })),
            ]}
            compact
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-(--theme-text)"><input type="checkbox" checked={recipientForm.is_active} onChange={(event) => setRecipientForm({ ...recipientForm, is_active: event.target.checked })} className="h-4 w-4 accent-(--theme-primary)" /> فعال</label>
            <button type="submit" disabled={savingRecipient} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-(--theme-btn-bg) px-3 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50">{savingRecipient ? 'ذخیره...' : editingRecipientId ? 'ذخیره ویرایش' : 'افزودن'}</button>
            {editingRecipientId && <button type="button" onClick={() => { setEditingRecipientId(null); setRecipientForm(emptyRecipient); }} className={buttonClass}><X className="h-3.5 w-3.5" /> لغو</button>}
          </div>
        </form>

        <DataTable
          data={data.recipients}
          columns={columns}
          searchKeys={[(recipient) => [recipient.name, recipient.group?.name_fa ?? '', recipient.email ?? '', recipient.phone ?? ''].join(' ')]}
          tableLabel="دفترچهٔ مخاطبان اعلان"
          headerVariant="primary"
          rowKey={(recipient) => recipient.id}
          emptyText="هنوز مخاطبی ثبت نشده است."
          pageSizeOptions={[5, 10, 20, 50]}
          actions={selectedIds.length > 0 ? <>
            <span className="self-center text-xs text-(--theme-text-muted)">{selectedIds.length} انتخاب‌شده</span>
            <button type="button" onClick={() => void bulkAction('activate')} className={buttonClass}>فعال‌سازی</button>
            <button type="button" onClick={() => void bulkAction('deactivate')} className={buttonClass}>غیرفعال‌سازی</button>
            <button type="button" onClick={() => void bulkAction('delete')} className={`${buttonClass} text-red-600`}><Trash2 className="h-3.5 w-3.5" /> حذف گروهی</button>
          </> : undefined}
        />
      </section>

      <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-(--theme-primary)/10 text-(--theme-primary-ink)"><Send className="h-5 w-5" /></span>
          <div><h2 className="text-sm font-bold text-(--theme-text)">ارسال پیام سفارشی</h2><p className="mt-1 text-xs text-(--theme-text-muted)">برای یک مخاطب یا چند نفر از دفترچه، پیام ایمیل یا پیامک صف کنید.</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <SearchableSelect
            label="کانال ارسال"
            value={sendChannel}
            onChange={(value) => setSendChannel(value as 'email' | 'sms')}
            options={[
              { value: 'email', label: 'ایمیل' },
              { value: 'sms', label: 'پیامک' },
            ]}
            compact
          />
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>مخاطبان فعال</span><select multiple value={sendRecipientIds.map(String)} onChange={(event) => setSendRecipientIds(Array.from(event.target.selectedOptions, (option) => Number(option.value)))} className={`${inputClass} min-h-24`} aria-label="انتخاب مخاطبان پیام سفارشی">{activeRecipients.map((recipient) => <option key={recipient.id} value={recipient.id}>{recipient.name}{recipient.group?.name_fa ? ` — ${recipient.group.name_fa}` : ''}</option>)}</select></label>
        </div>
        {sendChannel === 'email' && <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>موضوع ایمیل</span><input value={sendSubject} onChange={(event) => setSendSubject(event.target.value)} className={inputClass} /></label>}
        <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)"><span>متن پیام</span><textarea rows={4} value={sendBody} onChange={(event) => setSendBody(event.target.value)} className={`${inputClass} resize-y`} /></label>
        <button type="button" onClick={() => void sendCustom()} disabled={sending || sendRecipientIds.length === 0 || !sendBody.trim() || (sendChannel === 'email' && !sendSubject.trim())} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50">
          <Send className="h-4 w-4" /> {sending ? 'در حال صف‌کردن...' : 'قرار دادن در صف ارسال'}
        </button>
      </section>
    </div>
  );
};
