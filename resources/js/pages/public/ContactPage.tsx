import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { SelfHostedCaptcha } from '../../components/forms/SelfHostedCaptcha.tsx';
import { PublicHoneypotField } from '../../components/forms/PublicHoneypotField.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import portalLocalization from '../../data/portal-localization.json';
import type { ContactFormContent, Language } from '../../types/index.ts';
import { localizedText } from '../../utils/i18n.ts';

type ContactContentKey = keyof ContactFormContent;
type ContactContent = Partial<Record<ContactContentKey, Partial<{ fa: string; en: string }>>>;

const getContactText = (
  content: ContactContent | undefined,
  key: ContactContentKey,
  language: Language,
): string => {
  const savedText = content?.[key]?.[language];
  return typeof savedText === 'string' && savedText.trim()
    ? savedText
    : portalLocalization.contact_form_content[key][language];
};

const createContactSchema = (text: (key: ContactContentKey) => string) => z.object({
  name: z.string().min(2, text('validation_name')),
  email: z.string().email(text('validation_email')),
  phone: z.string().min(7, text('validation_phone')),
  company: z.string().optional(),
  subject: z.string().min(3, text('validation_subject')),
  message: z.string().min(1, text('validation_message')).max(5000, text('validation_message_length')),
  captcha: z.string().min(1, text('validation_captcha')),
  website: z.string().optional(),
});

type ContactFormValues = z.infer<ReturnType<typeof createContactSchema>>;

const createTicketLookupSchema = (text: (key: ContactContentKey) => string) => z.object({
  tracking_number: z.string().trim().min(5, text('validation_tracking_number')),
  email: z.string().email(text('validation_email')),
  phone: z.string().min(7, text('validation_phone')),
});

type TicketLookupValues = z.infer<ReturnType<typeof createTicketLookupSchema>>;

const createTicketReplySchema = (text: (key: ContactContentKey) => string) => z.object({
  message: z.string().min(5, text('validation_reply')).max(5000, text('validation_message_length')),
  captcha: z.string().min(1, text('validation_captcha')),
  website: z.string().optional(),
});

type TicketReplyValues = z.infer<ReturnType<typeof createTicketReplySchema>>;

const phoneLink = (phone: string | null | undefined): string | null => {
  const number = phone?.replace(/[^\d+]/g, '') ?? '';
  return number ? `tel:${number}` : null;
};

interface PublicTicket {
  tracking_number: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  messages: Array<{ author_name: string; author_type: string; body: string; created_at: string }>;
}

const TicketLookupPanel: React.FC = () => {
  const { addToast, bootstrap, language } = useAppStore();
  const content = bootstrap?.site?.contact_form_content;
  const text = (key: ContactContentKey) => getContactText(content, key, language);
  const lookupSchema = useMemo(() => createTicketLookupSchema(text), [content, language]);
  const replySchema = useMemo(() => createTicketReplySchema(text), [content, language]);
  const [ticket, setTicket] = useState<PublicTicket | null>(null);
  const [identity, setIdentity] = useState<TicketLookupValues | null>(null);
  const [captchaKey, setCaptchaKey] = useState('');
  const [captchaRefreshToken, setCaptchaRefreshToken] = useState(0);
  const lookup = useForm<TicketLookupValues>({
    resolver: zodResolver(lookupSchema),
  });
  const reply = useForm<TicketReplyValues>({
    resolver: zodResolver(replySchema),
    defaultValues: { message: '', captcha: '', website: '' },
  });

  const findTicket = async (data: TicketLookupValues): Promise<boolean> => {
    try {
      const query = new URLSearchParams({ email: data.email, phone: data.phone });
      const response = await apiRequest<{ data: PublicTicket }>(
        `/tickets/${encodeURIComponent(data.tracking_number)}?${query.toString()}`,
      );
      setTicket(response.data);
      setIdentity(data);
      return true;
    } catch (error) {
      setTicket(null);
      addToast('error', error instanceof Error ? error.message : text('ticket_not_found'));
      return false;
    }
  };

  const sendReply = async (data: TicketReplyValues) => {
    if (!ticket || !identity || !captchaKey) return;
    try {
      await apiRequest(`/tickets/${encodeURIComponent(ticket.tracking_number)}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          email: identity.email,
          phone: identity.phone,
          message: data.message,
          captcha: data.captcha,
          captcha_key: captchaKey,
        }),
      });
      const refreshed = await findTicket(identity);
      reply.reset();
      setCaptchaKey('');
      setCaptchaRefreshToken((value) => value + 1);
      addToast(refreshed ? 'success' : 'info', refreshed ? text('ticket_reply_added') : text('ticket_reply_saved'));
    } catch (error) {
      setCaptchaKey('');
      setCaptchaRefreshToken((value) => value + 1);
      reply.setValue('captcha', '');
      addToast('error', error instanceof Error ? error.message : text('ticket_reply_failed'));
    }
  };

  return (
    <section className="mt-8 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow)">
      <h2 className="text-lg font-bold text-(--theme-text)">{text('ticket_lookup_title')}</h2>
      <form onSubmit={lookup.handleSubmit(findTicket)} className="mt-4 grid gap-3 sm:grid-cols-3">
        <input {...lookup.register('tracking_number')} placeholder={text('tracking_number_placeholder')} dir="ltr" className={`rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) ${language === 'fa' ? 'placeholder:text-right' : 'placeholder:text-left'}`} />
        <input {...lookup.register('email')} type="email" placeholder={text('registered_email_placeholder')} dir="ltr" className={`rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) ${language === 'fa' ? 'placeholder:text-right' : 'placeholder:text-left'}`} />
        <input {...lookup.register('phone')} placeholder={text('registered_phone_placeholder')} dir="ltr" className={`rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) ${language === 'fa' ? 'placeholder:text-right' : 'placeholder:text-left'}`} />
        <div className="flex justify-end sm:col-span-3">
          <button type="submit" disabled={lookup.formState.isSubmitting} className="w-full rounded-xl bg-(--theme-btn-bg) px-5 py-2.5 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) sm:w-auto sm:min-w-36">
            {lookup.formState.isSubmitting ? text('ticket_searching') : text('ticket_lookup')}
          </button>
        </div>
      </form>

      {ticket && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap justify-between gap-2 border-b border-(--theme-border) pb-3 text-sm text-(--theme-text)">
            <strong>{ticket.subject}</strong>
            <span>{language === 'fa' ? 'کد' : 'Code'} {ticket.tracking_number} · {language === 'fa' ? 'وضعیت' : 'Status'}: {ticket.status}</span>
          </div>
          <div className="space-y-3">
            {ticket.messages.map((message, index) => (
              <article key={`${message.created_at}-${index}`} className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 text-sm text-(--theme-text)">
                <div className="mb-1 flex justify-between text-xs text-(--theme-text-muted)">
                  <span>{message.author_type === 'customer' ? text('ticket_customer') : message.author_name}</span>
                  <time>{new Date(message.created_at).toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')}</time>
                </div>
                <p className="whitespace-pre-wrap">{message.body}</p>
              </article>
            ))}
          </div>
          <form onSubmit={reply.handleSubmit(sendReply)} className="space-y-3">
            <PublicHoneypotField registration={reply.register('website')} />
            <textarea {...reply.register('message')} rows={3} placeholder={text('ticket_reply_placeholder')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
            {reply.formState.errors.message && <p className="text-xs text-red-600">{reply.formState.errors.message.message}</p>}
            <SelfHostedCaptcha
              registration={reply.register('captcha')}
              refreshToken={captchaRefreshToken}
              onKeyChange={setCaptchaKey}
              onRefresh={() => {
                setCaptchaKey('');
                setCaptchaRefreshToken((value) => value + 1);
                reply.setValue('captcha', '');
              }}
              error={reply.formState.errors.captcha?.message}
            />
            <div className="flex justify-end">
              <button type="submit" disabled={reply.formState.isSubmitting || !captchaKey} className="w-full rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-50 sm:w-auto">
                {text('ticket_reply_submit')}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

const createMapPopup = (title: string, address: string): HTMLElement => {
  const container = document.createElement('div');
  const heading = document.createElement('strong');
  const location = document.createElement('div');
  heading.textContent = title;
  location.textContent = address;
  container.append(heading, location);
  return container;
};

export const ContactPage: React.FC = () => {
  const { bootstrap, language, addToast } = useAppStore();
  const content = bootstrap?.site?.contact_form_content;
  const text = (key: ContactContentKey) => getContactText(content, key, language);
  const contactSchema = useMemo(() => createContactSchema(text), [content, language]);
  const [submitted, setSubmitted] = useState(false);
  const [captchaKey, setCaptchaKey] = useState('');
  const [captchaRefreshToken, setCaptchaRefreshToken] = useState(0);
  const [messageType, setMessageType] = useState<'contact' | 'ticket'>('contact');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [mapStatus, setMapStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mapRetryCount, setMapRetryCount] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { captcha: '', website: '' },
  });

  const refreshCaptcha = () => {
    setCaptchaKey('');
    setCaptchaRefreshToken((token) => token + 1);
    setValue('captcha', '', { shouldValidate: false });
  };

  useEffect(() => {
    if (!mapRef.current) return undefined;

    let cancelled = false;
    let map: import('leaflet').Map | null = null;
    setMapStatus('loading');

    const loadMap = async () => {
      try {
        const [leaflet] = await Promise.all([
          import('leaflet'),
          import('leaflet/dist/leaflet.css'),
        ]);
        if (cancelled || !mapRef.current) return;

        const L = leaflet.default;
        const lat = bootstrap?.map?.factory_lat || 31.2682;
        const lng = bootstrap?.map?.factory_lng || 48.6251;
        const officeLat = bootstrap?.map?.office_lat || 31.3183;
        const officeLng = bootstrap?.map?.office_lng || 48.6706;
        map = L.map(mapRef.current).setView([lat, lng], bootstrap?.map?.zoom || 12);

        const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
        });
        tileLayer.on('tileerror', () => {
          if (!cancelled) setMapStatus('error');
        });
        tileLayer.addTo(map);

        const pinIcon = L.divIcon({
          className: '',
          html: '<div style="width:18px;height:18px;border-radius:50%;background:#B91C1C;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });

        const companyName = localizedText(language, bootstrap?.company?.name_fa, bootstrap?.company?.name_en);
        const factoryAddress = localizedText(language, bootstrap?.company?.factory_address_fa, bootstrap?.company?.factory_address_en);
        const officeAddress = localizedText(language, bootstrap?.company?.office_address_fa, bootstrap?.company?.office_address_en);
        const factoryLabel = getContactText(content, 'factory_label', language);
        const officeLabel = getContactText(content, 'office_label', language);

        L.marker([lat, lng], { icon: pinIcon })
          .addTo(map)
          .bindPopup(createMapPopup(`${companyName || ''} - ${factoryLabel}`, factoryAddress || ''));

        L.marker([officeLat, officeLng], { icon: pinIcon })
          .addTo(map)
          .bindPopup(createMapPopup(`${companyName || ''} - ${officeLabel}`, officeAddress || ''));
        setMapStatus('ready');
      } catch (error) {
        console.error('Unable to load the contact map.', error);
        if (!cancelled) setMapStatus('error');
      }
    };

    void loadMap();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [bootstrap, content, language, mapRetryCount]);

  const onSubmit = async (data: ContactFormValues) => {
    try {
      const response = await apiRequest<{ tracking_number?: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({ ...data, captcha_key: captchaKey, type: messageType }),
      });
      setSubmitted(true);
      setTrackingNumber(response.tracking_number ?? '');
      reset();
      refreshCaptcha();
      addToast('success', response.tracking_number
        ? text('success_ticket').replace(':tracking', response.tracking_number)
        : text('success_contact'));
    } catch (err) {
      refreshCaptcha();
      addToast('error', err instanceof Error ? err.message : text('submit_failed'));
    }
  };

  const company = bootstrap?.company;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="contact" />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow) sm:p-8 lg:col-span-6">
          <h2 className="text-lg font-bold text-(--theme-text)">{text('form_title')}</h2>
          {submitted && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              {trackingNumber
                ? text('success_ticket').replace(':tracking', trackingNumber)
                : text('success_contact')}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <PublicHoneypotField registration={register('website')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('label_name')}</label>
                <input {...register('name')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('label_company')}</label>
                <input {...register('company')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('label_email')}</label>
                <input {...register('email')} type="email" dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('label_phone')}</label>
                <input {...register('phone')} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
              </div>
            </div>

            <div>
              <SearchableSelect
                label={text('label_request_type')}
                value={messageType}
                onChange={(value) => setMessageType(value as 'contact' | 'ticket')}
                options={[
                  { value: 'contact', label: text('type_contact') },
                  { value: 'ticket', label: text('type_ticket') },
                ]}
                compact
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('label_subject')}</label>
              <input {...register('subject')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
              {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('label_message')}</label>
              <textarea {...register('message')} rows={4} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
              {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>}
            </div>

            <SelfHostedCaptcha
              registration={register('captcha')}
              refreshToken={captchaRefreshToken}
              onKeyChange={setCaptchaKey}
              onRefresh={refreshCaptcha}
              error={errors.captcha?.message}
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting || !captchaKey}
                style={{ backgroundColor: 'var(--theme-btn-bg)', color: 'var(--theme-btn-text)' }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold shadow-xs disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4" />
                <span>{isSubmitting ? text('submitting') : text('submit')}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Map & Details */}
        <div className="space-y-6 lg:col-span-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 text-xs text-(--theme-text) shadow-(--theme-card-shadow) space-y-2">
              <div className="font-bold text-sm text-(--theme-primary-ink)">{text('factory_label')}</div>
              <p className="flex items-start gap-2 text-(--theme-text-muted)">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{localizedText(language, company?.factory_address_fa, company?.factory_address_en)}</span>
              </p>
              <p className="flex items-center gap-2 tabular-nums">
                <Phone className="h-3.5 w-3.5" />
                {phoneLink(company?.factory_phone)
                  ? <a href={phoneLink(company?.factory_phone) ?? undefined} dir="ltr" className="hover:underline">{company?.factory_phone}</a>
                  : <span dir="ltr">{company?.factory_phone}</span>}
              </p>
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /><span>{company?.factory_email}</span></p>
            </div>

            <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 text-xs text-(--theme-text) shadow-(--theme-card-shadow) space-y-2">
              <div className="font-bold text-sm text-(--theme-accent-ink)">
                {language === 'fa' ? 'دفتر مرکزی و بازرگانی' : text('office_label')}
              </div>
              <p className="flex items-start gap-2 text-(--theme-text-muted)">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{localizedText(language, company?.office_address_fa, company?.office_address_en)}</span>
              </p>
              <p className="flex items-center gap-2 tabular-nums">
                <Phone className="h-3.5 w-3.5" />
                {phoneLink(company?.office_phone)
                  ? <a href={phoneLink(company?.office_phone) ?? undefined} dir="ltr" className="hover:underline">{company?.office_phone}</a>
                  : <span dir="ltr">{company?.office_phone}</span>}
              </p>
              <p className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" /><span>{localizedText(language, company?.work_hours_fa, company?.work_hours_en)}</span></p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
            <div ref={mapRef} className="relative h-85 w-full">
              {mapStatus !== 'ready' && (
                <div className="absolute inset-0 z-[500] grid place-items-center bg-(--theme-surface-muted)/95 p-6 text-center">
                  <div className="max-w-sm">
                    <MapPin className="mx-auto h-8 w-8 text-(--theme-primary-ink)" aria-hidden="true" />
                    <p className="mt-3 text-sm font-bold text-(--theme-text)">
                      {mapStatus === 'loading' ? text('map_loading') : text('map_error')}
                    </p>
                    <p className="mt-2 text-xs leading-6 text-(--theme-text-muted)">
                      {mapStatus === 'error'
                        ? text('map_error_detail')
                        : text('map_loading_detail')}
                    </p>
                    {mapStatus === 'error' && (
                      <button
                        type="button"
                        onClick={() => setMapRetryCount((count) => count + 1)}
                        className="mt-4 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
                      >
                        {text('map_retry')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <TicketLookupPanel />
    </div>
  );
};
