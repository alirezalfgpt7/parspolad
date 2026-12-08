import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { BrandLogo } from '../../components/common/BrandLogo.tsx';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { useCmsPage } from '../../hooks/useCmsPage.ts';
import { sanitizeHtml } from '../../utils/sanitizeHtml.ts';
import { DEFAULT_PAGES_CONFIG, DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS } from '../../utils/brandingDefaults.ts';
import {
  cmsPageProseStyle,
  readCmsPageTypography,
  resolveCmsPageTypography,
} from '../../utils/cmsPageTypography.ts';
import { Error404Effect, Win11BootSpinnerEffect } from '../../components/effects/index.ts';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';
import { localizedText } from '../../utils/i18n.ts';

interface FaqItem {
  id: number;
  question_fa: string;
  question_en?: string | null;
  answer_fa: string;
  answer_en?: string | null;
  color?: string | null;
}

export const FaqPage: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const perPage = usePublicListingLimit('faqs');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ data: FaqItem[]; meta: { last_page: number } }>(`/faqs?page=${page}&per_page=${perPage}`)
      .then((response) => {
        if (page > response.meta.last_page) {
          setPage(Math.max(1, response.meta.last_page));
          return;
        }
        setFaqs(response.data);
        setLastPage(response.meta.last_page);
        setOpenIdx(response.data[0]?.id ?? null);
        setError('');
      })
      .catch(() => setError(language === 'fa' ? 'دریافت سوالات متداول با خطا روبه‌رو شد.' : 'Could not load frequently asked questions.'));
  }, [page, perPage, language]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="faq" className="mb-6" />
      <div className="space-y-3">
        {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : faqs.length === 0 ? (
          <p className="text-sm text-(--theme-text-muted)">{language === 'fa' ? 'سوال متداولی ثبت نشده است.' : 'No frequently asked questions have been added.'}</p>
        ) : faqs.map((item) => (
          <div key={item.id} className="rounded-2xl border border-(--theme-card-border) border-s-4 bg-(--theme-card-surface) shadow-(--theme-card-shadow)" style={{ borderInlineStartColor: item.color || undefined }}>
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === item.id ? null : item.id)}
              className="flex w-full items-center justify-between gap-4 p-4 text-start text-sm font-bold text-(--theme-text)"
            >
              <span>{localizedText(language, item.question_fa, item.question_en)}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openIdx === item.id ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === item.id && (
              <div className="border-t border-(--theme-border) px-4 py-3 text-xs leading-relaxed text-(--theme-text-muted)">
                {localizedText(language, item.answer_fa, item.answer_en)}
              </div>
            )}
          </div>
        ))}
      </div>
      <Pagination page={page} lastPage={lastPage} onChange={setPage} />
    </div>
  );
};

export const LegalPage: React.FC = () => {
  const { content, page } = useCmsPage('legal');
  const theme = useAppStore((state) => state.previewTheme || state.bootstrap?.theme);
  const titleSettings = {
    ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
    ...theme?.public_page_title_settings,
  };
  const typography = resolveCmsPageTypography(
    titleSettings,
    readCmsPageTypography(page?.metadata?.cms_typography),
  );
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="legal" className="mb-6" showContent={false} />
      <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow) sm:p-8">
        <div
          className="cms-rich-content max-w-none text-sm text-(--theme-text-muted)"
          style={cmsPageProseStyle(typography)}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
        />
      </div>
    </div>
  );
};

export const SitemapPage: React.FC = () => {
  const { language, addToast } = useAppStore();
  const [links, setLinks] = useState<Array<{ path: string; title_fa: string; title_en: string }>>([]);

  useEffect(() => {
    apiRequest<{ data: Array<{ path: string; title_fa: string; title_en: string }> }>('/sitemap')
      .then((response) => setLinks(response.data))
      .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : 'دریافت نقشه سایت ناموفق بود.'));
  }, [addToast]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="sitemap" className="mb-6" />
      <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow) sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-(--theme-text)">
            {language === 'fa' ? 'نقشه سایت (HTML & XML Sitemap)' : 'Sitemap (HTML & XML)'}
          </h2>
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="text-xs font-semibold text-(--theme-link) hover:underline">
            {language === 'fa' ? 'مشاهده sitemap.xml' : 'View sitemap.xml'}
          </a>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {links.map((link) => (
            <Link key={link.path} to={link.path} className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-4 py-3 text-sm font-medium text-(--theme-text) transition hover:border-(--theme-primary-ink) hover:text-(--theme-primary-ink)">
              {localizedText(language, link.title_fa, link.title_en)}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MaintenancePage: React.FC = () => {
  const { bootstrap, previewPagesConfig, language } = useAppStore();
  const cfg = {
    ...DEFAULT_PAGES_CONFIG.maintenance,
    ...(bootstrap?.pages_config?.maintenance || {}),
    ...(previewPagesConfig?.maintenance || {}),
  };
  const title = (language === 'fa' ? cfg.title_fa : cfg.title_en)
    || (language === 'fa' ? 'حالت بروزرسانی فنی سامانه' : 'Scheduled system maintenance');
  const subtitle =
    (language === 'fa' ? bootstrap?.site?.maintenance_message_fa : bootstrap?.site?.maintenance_message_en) ||
    (language === 'fa' ? cfg.subtitle_fa : cfg.subtitle_en) ||
    '';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
      <div className="mb-4 h-20 w-20 overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-2 shadow-lg">
        <BrandLogo placement="preloader" overrideUrl={cfg.logo_url} alt={title} className="h-full w-full" />
      </div>
      <Win11BootSpinnerEffect className="my-2 text-amber-400" />
      <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-slate-300">{subtitle}</p>
      <Link to="/login" className="mt-6 rounded-xl bg-(--theme-btn-bg) px-5 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)">
        {language === 'fa' ? 'ورود مدیران سیستم' : 'Admin Sign In'}
      </Link>
    </div>
  );
};

export const ErrorPage: React.FC<{ code: 403 | 404 | 500 }> = ({ code }) => {
  const { bootstrap, previewPagesConfig, language } = useAppStore();
  const key = `error_${code}`;
  const cfg = {
    ...(DEFAULT_PAGES_CONFIG[key] || DEFAULT_PAGES_CONFIG.error_404),
    ...(bootstrap?.pages_config?.[key] || {}),
    ...(previewPagesConfig?.[key] || {}),
  };

  const title = (language === 'fa' ? cfg.title_fa : cfg.title_en) || `Error ${code}`;
  const subtitle = (language === 'fa' ? cfg.subtitle_fa : cfg.subtitle_en) || '';
  const ctaLabel = (language === 'fa' ? cfg.cta_fa : cfg.cta_en) || (language === 'fa' ? 'بازگشت به صفحه اصلی' : 'Return Home');

  return (
    <Error404Effect
      code={code}
      title={title}
      subtitle={subtitle}
      ctaLabel={ctaLabel}
      logoElement={
        cfg.logo_url ? (
          <div className="h-14 w-14 overflow-hidden rounded-2xl border border-(--theme-border) bg-(--theme-surface) p-1.5 shadow-sm">
            <BrandLogo overrideUrl={cfg.logo_url} alt={title} className="h-full w-full" />
          </div>
        ) : undefined
      }
    />
  );
};
