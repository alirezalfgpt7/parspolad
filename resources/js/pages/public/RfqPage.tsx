import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { SelfHostedCaptcha } from '../../components/forms/SelfHostedCaptcha.tsx';
import { PublicHoneypotField } from '../../components/forms/PublicHoneypotField.tsx';

interface RfqValues {
  name: string;
  company: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  captcha: string;
  website?: string;
}

export const RfqPage: React.FC = () => {
  const { addToast, bootstrap, language } = useAppStore();
  const text = (fa: string, en: string) => language === 'fa' ? fa : en;
  const [scope, setScope] = useState('');
  const [done, setDone] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [captchaKey, setCaptchaKey] = useState('');
  const [captchaRefreshToken, setCaptchaRefreshToken] = useState(0);
  const schema = useMemo(() => z.object({
    name: z.string().min(2, text('نام مسئول استعلام الزامی است', 'Enter the requester name')),
    company: z.string().min(2, text('نام شرکت یا کارفرما الزامی است', 'Enter the company or client name')),
    email: z.string().email(text('ایمیل سازمانی معتبر وارد کنید', 'Enter a valid business email')),
    phone: z.string().min(8, text('شماره تماس معتبر وارد کنید', 'Enter a valid phone number')),
    subject: z.string().min(4, text('عنوان مناقصه یا تجهیز را وارد کنید', 'Enter the tender or equipment title')),
    message: z.string()
      .min(1, text('توضیحات درخواست را وارد کنید', 'Enter the request details'))
      .max(5000, text('توضیحات درخواست نمی‌تواند بیش از ۵۰۰۰ نویسه باشد', 'Request details must be 5,000 characters or fewer')),
    captcha: z.string().min(1, text('کد امنیتی را وارد کنید', 'Enter the security code')),
    website: z.string().optional(),
  }), [language]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RfqValues>({
    resolver: zodResolver(schema),
    defaultValues: { captcha: '', website: '' },
  });

  const refreshCaptcha = () => {
    setCaptchaKey('');
    setCaptchaRefreshToken((token) => token + 1);
    setValue('captcha', '', { shouldValidate: false });
  };

  const scopeOptions = useMemo(
    () => (bootstrap?.services ?? []).map((service) => {
      const title = language === 'fa' ? service.title_fa : service.title_en || service.title_fa;
      return { value: title, label: title };
    }),
    [bootstrap?.services, language]
  );

  useEffect(() => {
    if (scopeOptions.length > 0 && !scopeOptions.some((option) => option.value === scope)) {
      setScope(scopeOptions[0].value);
    }
  }, [scopeOptions, scope]);

  const onSubmit = async (data: RfqValues) => {
    try {
      const response = await apiRequest<{ tracking_number: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          captcha_key: captchaKey,
          subject: `[RFQ - ${scope}] ${data.subject}`,
          type: 'rfq',
        }),
      });
      setTrackingNumber(response.tracking_number);
      setDone(true);
      reset();
      refreshCaptcha();
      addToast('success', text('فرم درخواست همکاری / RFQ با موفقیت ثبت شد.', 'Your RFQ was submitted successfully.'));
    } catch (err) {
      refreshCaptcha();
      addToast('error', err instanceof Error ? err.message : text('خطا در ثبت استعلام', 'Could not submit the RFQ.'));
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="rfq" className="mb-6" titleClassName="text-2xl font-extrabold text-white" />

      <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow) sm:p-8">
        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-3 text-lg font-bold text-(--theme-text)">{text('درخواست استعلام شما ثبت گردید', 'Your RFQ has been submitted')}</h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">
              {text('واحد بازرگانی و مهندسی فروش پارس پولاد آقایی در کوتاه‌ترین زمان با شما تماس می‌گیرد.', 'Pars Poolad Aghaee Sales Engineering will contact you as soon as possible.')}
            </p>
            {trackingNumber && (
              <p className="mt-4 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-4 py-3 text-sm text-(--theme-text)">
                {text('برای دیدن پاسخ و ادامهٔ گفتگو، این شماره را در بخش «پیگیری و پاسخ به تیکت» صفحهٔ تماس، همراه ایمیل و تلفن ثبت‌شده وارد کنید:', 'To view the response and continue the conversation, enter this number with your registered email and phone in the ticket tracking section on the Contact page:')}
                <bdi dir="ltr" className="ms-2 inline-block font-mono font-bold text-(--theme-primary-ink)">{trackingNumber}</bdi>
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setDone(false);
                setTrackingNumber('');
              }}
              className="mt-5 rounded-xl bg-(--theme-btn-bg) px-5 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
            >
              {text('ثبت استعلام جدید', 'Submit another RFQ')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
            <PublicHoneypotField registration={register('website')} />
            <SearchableSelect
              label={text('حوزه تخصصی درخواست', 'Request area')}
              options={scopeOptions}
              value={scope}
              onChange={setScope}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام و سمت متقاضی', 'Requester name and title')}</label>
                <input {...register('name')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام شرکت / کارفرما', 'Company / client')}</label>
                <input {...register('company')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.company && <p className="mt-1 text-xs text-red-600">{errors.company.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('ایمیل سازمانی', 'Business email')}</label>
                <input {...register('email')} type="email" dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('تلفن تماس', 'Phone')}</label>
                <input {...register('phone')} dir="ltr" className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('عنوان پروژه / شماره مناقصه / تجهیز درخواستی', 'Project title / tender number / requested equipment')}</label>
              <input {...register('subject')} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
              {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('توضیحات درخواست (در صورت امکان، مشخصات فنی مانند سایز جداری، فشار کاری PSI، گرید متالورژی، استاندارد مورد نیاز و تعداد را هم ذکر کنید)', 'Request details (include casing size, working pressure in PSI, metallurgy grade, required standard, and quantity where possible)')}</label>
              <textarea {...register('message')} rows={5} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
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
                className="w-full rounded-xl px-6 py-2.5 text-sm font-semibold shadow-xs transition hover:bg-(--theme-btn-hover) disabled:opacity-60 sm:w-auto"
              >
                {isSubmitting ? text('در حال ثبت...', 'Submitting...') : text('ارسال رسمی درخواست استعلام', 'Submit RFQ')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
