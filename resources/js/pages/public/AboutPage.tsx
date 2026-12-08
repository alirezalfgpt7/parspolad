import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, Cpu, Factory, Flame, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api.ts';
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
} from '../../utils/brandingDefaults.ts';
import {
  cmsPageProseStyle,
  readCmsPageTypography,
  resolveCmsPageTypography,
} from '../../utils/cmsPageTypography.ts';
import { CardRevealStack } from '../../components/effects/index.ts';
import { localizedText } from '../../utils/i18n.ts';

export const AboutPage: React.FC = () => {
  const language = useAppStore((s) => s.language);
  const theme = useAppStore((s) => s.previewTheme || s.bootstrap?.theme);
  const [page, setPage] = useState<PageContent | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ data: PageContent }>('/pages/about')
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
  const badgeValue = metadata[`badge_${language}`];
  const badge = typeof badgeValue === 'string'
    ? badgeValue
    : language === 'fa' ? 'درباره ما' : 'About Us';
  const logoUrl = typeof metadata.logo_url === 'string' ? metadata.logo_url : '';

  const pillars = [
    {
      id: 'api',
      badge: 'API 6A / 11D1',
      title: language === 'fa' ? 'طراحی مطابق استانداردهای API' : 'API Engineered Design',
      description:
        language === 'fa'
          ? 'محاسبات تنش و مدل‌سازی المان محدود برای تجهیزات فشار بالای سرچاهی تا ۱۵,۰۰۰ PSI.'
          : 'FEA thermal & pressure modeling for high-integrity wellhead equipment up to 15,000 PSI.',
      meta: language === 'fa' ? 'گواهی‌نامه معتبر مهندسی' : 'Certified Engineering',
      icon: <Award className="h-5 w-5" />,
    },
    {
      id: 'metallurgy',
      badge: 'CNC / 5-Axis',
      title: language === 'fa' ? 'ماشین‌کاری دقیق و متالورژی' : 'Precision Machining',
      description:
        language === 'fa'
          ? 'تراشکاری سنگین فولادهای آلیاژی AISI 4140 و اینکونل مقاوم در برابر گاز ترش H2S.'
          : 'Heavy CNC machining of AISI 4140 & Inconel alloys resistant to sour gas service.',
      meta: language === 'fa' ? 'کنترل ابعادی لیزری' : 'Laser Metrology',
      icon: <Cpu className="h-5 w-5" />,
    },
    {
      id: 'testing',
      badge: 'NDT & Hydro',
      title: language === 'fa' ? 'آزمون هیدرواستاتیک و غیرمخرب' : 'Hydrostatic & NDT Labs',
      description:
        language === 'fa'
          ? 'تست فشار هیدرواستاتیک، التراسونیک و ذرات مغناطیسی در حضور بازرس کارفرما.'
          : 'Full witness hydrostatic pressure, UT, MT & PT testing prior to dispatch.',
      meta: language === 'fa' ? 'انطباق کامل کیفیت' : 'Zero-Defect QA',
      icon: <ShieldCheck className="h-5 w-5" />,
    },
    {
      id: 'field',
      badge: 'EPC Support',
      title: language === 'fa' ? 'پشتیبانی میدانی میادین نفتی' : 'Field & Rig Deployment',
      description:
        language === 'fa'
          ? 'نصب، راه‌اندازی، تعمیرات اساسی پکرها و شیرآلات سرچاهی در میادین خشکی و دریایی.'
          : 'Turnkey installation, overhauling & emergency support across onshore & offshore fields.',
      meta: language === 'fa' ? 'اهواز و عسلویه' : 'Ahvaz & Asaluyeh',
      icon: <Flame className="h-5 w-5" />,
    },
  ];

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
              <ZeroBrokenImage
                src={imageUrl || undefined}
                alt={language === 'fa' ? 'محیط کارخانه پارس پولاد آقایی' : 'Pars Poolad Aghaee factory'}
                className="block aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-5 pb-5 pt-14">
                <figcaption className="text-sm font-bold text-white">
                  {language === 'fa' ? 'پارس پولاد آقایی · توانمندی‌های تولیدی' : 'Pars Poolad Aghaee · Manufacturing'}
                </figcaption>
              </div>
            </figure>
          </section>

          {/* Effect 004: Overlapping Card Reveal Stack */}
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-(--theme-text)">
              {language === 'fa' ? 'ارکان مهندسی و تضمین کیفیت' : 'Engineering & QA Pillars'}
            </h2>
            <CardRevealStack items={pillars} />
          </section>
        </div>
      )}
    </div>
  );
};
