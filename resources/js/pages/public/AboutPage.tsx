import React, { useEffect, useState } from 'react';
import { ArrowLeft, Factory } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { PageContent } from '../../types/index.ts';
import { CmsPageHeader } from '../../components/common/CmsPageHeader.tsx';
import { SeoHead } from '../../components/common/SeoHead.tsx';
import { Breadcrumb } from '../../components/ui/Breadcrumb.tsx';
import { PagePreloader } from '../../components/common/PagePreloader.tsx';
import { sanitizeHtml } from '../../utils/sanitizeHtml.ts';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import {
  DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
  DEFAULT_SITE_IMAGE_URL,
  isVideoMediaUrl,
} from '../../utils/brandingDefaults.ts';
import {
  cmsPageProseStyle,
  readCmsPageTypography,
  resolveCmsPageTypography,
} from '../../utils/cmsPageTypography.ts';
import { localizedText } from '../../utils/i18n.ts';

export const AboutPage: React.FC = () => {
  const language = useAppStore((s) => s.language);
  const theme = useAppStore((s) => s.previewTheme || s.bootstrap?.theme);
  const [page, setPage] = useState<PageContent | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ data: PageContent }>('/pages/about', { cache: 'no-store' })
      .then((r) => setPage(r.data))
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'دریافت صفحه ناموفق بود.'));
  }, []);

  const metadata = page?.metadata ?? {};
  const titleSettings = {
    ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
    ...theme?.public_page_title_settings,
  };
  const pageTypography = readCmsPageTypography(metadata.cms_typography);
  const resolvedTypography = resolveCmsPageTypography(titleSettings, pageTypography);
  const imageUrl = typeof metadata.image_url === 'string' ? metadata.image_url : '';
  const isVideo = isVideoMediaUrl(imageUrl);
  const imagePath = imageUrl.replace(/#video$/i, '');
  const imageSource = imagePath.startsWith('/')
    ? `${imagePath}${imagePath.includes('?') ? '&' : '?'}v=${encodeURIComponent(page?.updated_at || '')}`
    : imagePath;
  const badgeValue = metadata[`badge_${language}`];
  const badge = typeof badgeValue === 'string'
    ? badgeValue
    : language === 'fa' ? 'درباره ما' : 'About Us';
  const logoUrl = typeof metadata.logo_url === 'string' ? metadata.logo_url : '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title={page ? localizedText(language, page.meta_title, page.meta_title_en || page.title_en) : ''}
        description={page ? localizedText(language, page.meta_description, page.meta_description_en || page.meta_description) : ''}
        image={page?.meta_image || imageUrl || DEFAULT_SITE_IMAGE_URL}
        canonicalUrl={page?.canonical_url || undefined}
        language={language}
      />
      <Breadcrumb items={[{ label: language === 'fa' ? 'درباره شرکت' : 'About Us' }]} />

      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : !page ? (
        <PagePreloader label={language === 'fa' ? 'در حال دریافت محتوا...' : 'Loading page content...'} />
      ) : (
        <div className="space-y-12">
          <CmsPageHeader
            title={localizedText(language, page.title_fa, page.title_en)}
            subtitle={localizedText(language, page.subtitle_fa, page.subtitle_en)}
            badge={badge}
            logoUrl={logoUrl}
            settings={titleSettings}
            typography={pageTypography}
            titleClassName="text-2xl font-extrabold sm:text-3xl"
          />

          <section className="grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-5 rounded-3xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow) sm:p-7 lg:col-span-7">
              <div
                className="cms-rich-content text-sm text-(--theme-text-muted)"
                style={cmsPageProseStyle(resolvedTypography)}
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(localizedText(language, page.content_fa, page.content_en)) }}
              />
              <Link
                to="/machinery"
                className="group mt-auto inline-flex min-h-12 items-center justify-between gap-3 rounded-xl border border-(--theme-primary)/25 bg-(--theme-primary)/5 px-4 py-3 text-sm font-bold text-(--theme-primary-ink) transition hover:border-(--theme-primary)/50 hover:bg-(--theme-primary)/10"
              >
                <span className="inline-flex items-center gap-2">
                  <Factory className="h-4 w-4" aria-hidden="true" />
                  {language === 'fa' ? 'مشاهدهٔ فهرست ماشین‌آلات و تجهیزات تولیدی' : 'View manufacturing machinery & equipment'}
                </span>
                <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>
            <figure className="relative h-fit overflow-hidden rounded-3xl border border-(--theme-card-border) bg-(--theme-surface-muted) shadow-(--theme-card-shadow) lg:col-span-5">
              {isVideo ? (
                <video
                  key={`${imageSource}:${page.updated_at}`}
                  src={mediaUrl(imageSource)}
                  aria-label={language === 'fa' ? 'محیط کارخانه پارس پولاد آقایی' : 'Pars Poolad Aghaee factory'}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="block aspect-[4/3] w-full object-cover"
                />
              ) : (
                <ZeroBrokenImage
                  key={`${imageSource}:${page.updated_at}`}
                  src={imageSource || undefined}
                  alt={language === 'fa' ? 'محیط کارخانه پارس پولاد آقایی' : 'Pars Poolad Aghaee factory'}
                  className="block aspect-[4/3] w-full object-cover"
                />
              )}
            </figure>
          </section>
        </div>
      )}
    </div>
  );
};
