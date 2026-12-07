import React, { useEffect, useState } from 'react';
import { ArrowUpRight, FileText, LayoutGrid, PanelTop, Save, Sparkles, Type, Wrench, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { CmsPageTypographyOverrides, FontFamilyKey, PageContent, PageOverrideEntry } from '../../types/index.ts';
import { RichTextEditor } from '../../components/ui/RichTextEditor.tsx';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { ColorPicker } from '../../components/ui/ColorPicker.tsx';
import { CollapsibleThemeCard } from '../../components/admin/theme/CollapsibleThemeCard.tsx';
import { CmsPageHeader } from '../../components/common/CmsPageHeader.tsx';
import { ContentRecordsAdminPage } from './ContentRecordsAdminPage.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { HomepageSectionsSettingsEditor } from '../../components/admin/HomepageSectionsSettingsEditor.tsx';
import { HomepageContentSettingsEditor } from '../../components/admin/HomepageContentSettingsEditor.tsx';
import {
  defaultPublicListingLimits,
  homepageContentSectionMap,
  normalizeHomepageSectionsSettings,
  normalizePublicListingLimits,
} from '../../utils/homepageSections.ts';
import {
  BUNDLED_FONTS,
  DEFAULT_PAGES_CONFIG,
  DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
  FONT_CSS_MAP,
} from '../../utils/brandingDefaults.ts';
import { cmsPageProseStyle, readCmsPageTypography, resolveCmsPageTypography } from '../../utils/cmsPageTypography.ts';
import { sanitizeHtml } from '../../utils/sanitizeHtml.ts';
import { orderPagesByNavigation } from '../../utils/cmsPageOrdering.ts';
import { AnimatedTabsEffect } from '../../components/effects/index.ts';

type Tab = 'pages' | 'home' | 'services' | 'banners' | 'kpis';

const tabs: Array<{ key: Tab; label: string; labelEn: string; description: string; descriptionEn: string; icon: LucideIcon }> = [
  { key: 'pages', label: 'صفحات داینامیک', labelEn: 'Dynamic pages', description: 'محتوای مسیرهای عمومی موجود', descriptionEn: 'Content for existing public pages', icon: FileText },
  { key: 'home', label: 'بخش‌های خانه', labelEn: 'Homepage sections', description: 'محتوا، سئو، ظاهر و منبع سکشن‌های صفحهٔ خانه', descriptionEn: 'Homepage content, SEO, appearance, and section sources', icon: LayoutGrid },
  { key: 'services', label: 'خدمات مهندسی', labelEn: 'Engineering services', description: 'کارت‌های خدمات صفحهٔ اصلی و خدمات', descriptionEn: 'Service cards on the homepage and services page', icon: Wrench },
  { key: 'banners', label: 'بنرها و CTA', labelEn: 'Banners & CTAs', description: 'انتخاب محل نمایش بنرهای سایت', descriptionEn: 'Choose where website banners appear', icon: PanelTop },
  { key: 'kpis', label: 'شاخص‌های آماری', labelEn: 'Key metrics', description: 'مقدار، آیکون و رنگ هر شاخص', descriptionEn: 'Configure each metric’s value, icon, and color', icon: Sparkles },
];

interface PageTypographyRangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

const PageTypographyRange: React.FC<PageTypographyRangeProps> = ({ label, value, min, max, onChange }) => (
  <label className="text-xs font-semibold text-(--theme-text)">
    <span className="mb-2 flex items-center justify-between gap-2">
      <span>{label}</span>
      <span className="font-mono text-(--theme-text-muted)" dir="ltr">{value}px</span>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="w-full accent-(--theme-primary)"
      aria-label={label}
    />
  </label>
);

const fontFamilyValue = (value: string): FontFamilyKey | 'inherit' =>
  value === 'inherit'
    ? 'inherit'
    : BUNDLED_FONTS.find((font) => font.key === value)?.key || 'inherit';

const publicPagePaths: Record<string, string> = {
  albums: '/albums',
  about: '/about',
  contracts: '/contracts',
  contact: '/contact',
  faq: '/faq',
  legal: '/legal',
  licenses: '/licenses',
  news: '/news',
  'org-chart': '/org-chart',
  'org-team': '/org-team',
  products: '/products',
  projects: '/projects',
  rfq: '/rfq',
  services: '/services',
  sitemap: '/sitemap',
};

export const ContentCmsAdminPage: React.FC = () => {
  const { addToast, bootstrap, fetchBootstrap, language } = useAppStore();
  const [tab, setTab] = useState<Tab>('pages');
  const [pages, setPages] = useState<PageContent[]>([]);
  const [editPage, setEditPage] = useState<PageContent | null>(null);
  const [homePage, setHomePage] = useState<PageContent | null>(null);
  const [homeSpotlightPage, setHomeSpotlightPage] = useState<PageContent | null>(null);
  const [homeSections, setHomeSections] = useState(() => normalizeHomepageSectionsSettings(null));
  const [publicListingLimits, setPublicListingLimits] = useState(() => defaultPublicListingLimits());
  const [savingPage, setSavingPage] = useState(false);
  const [savingHomepageConfig, setSavingHomepageConfig] = useState(false);
  const [savingHomeSeo, setSavingHomeSeo] = useState(false);
  const [homeContentSection, setHomeContentSection] = useState('');
  const [homePageConfig, setHomePageConfig] = useState<PageOverrideEntry>(() => ({
    ...DEFAULT_PAGES_CONFIG.home_spotlight,
  }));
  const isHomeSpotlight = editPage?.slug === 'home-spotlight';
  const getPageMetadataText = (key: string, fallback = ''): string => {
    const value = editPage?.metadata?.[key];
    return typeof value === 'string' ? value : fallback;
  };
  const updatePageMetadataValue = (key: string, value: unknown) => {
    setEditPage((current) =>
      current
        ? {
            ...current,
            metadata: { ...(current.metadata || {}), [key]: value },
          }
        : current,
    );
  };
  const updatePageMetadata = (key: string, value: string) => {
    updatePageMetadataValue(key, value);
  };
  const pageTypographyOverrides = readCmsPageTypography(editPage?.metadata?.cms_typography);
  const titleSettings = {
    ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
    ...bootstrap?.theme?.public_page_title_settings,
  };
  const headerMenuItems = bootstrap?.menus?.find((menu) => menu.key === 'header')?.items ?? [];
  const orderedPages = orderPagesByNavigation(pages, headerMenuItems);
  const resolvedPageTypography = resolveCmsPageTypography(titleSettings, pageTypographyOverrides);
  useEffect(() => {
    setHomePageConfig({
      ...DEFAULT_PAGES_CONFIG.home_spotlight,
      ...(bootstrap?.pages_config?.home_spotlight || {}),
    });
  }, [bootstrap?.pages_config?.home_spotlight]);
  const updatePageTypography = (patch: CmsPageTypographyOverrides) => {
    updatePageMetadataValue('cms_typography', { ...pageTypographyOverrides, ...patch });
  };
  const resetPageTypographyField = (key: keyof CmsPageTypographyOverrides) => {
    const next = { ...pageTypographyOverrides };
    delete next[key];
    updatePageMetadataValue('cms_typography', Object.keys(next).length > 0 ? next : null);
  };

  const load = async () => {
    const pg = await apiRequest<{ data: PageContent[] }>('/admin/pages?per_page=100');
    const dynamicPages = pg.data.filter((page) => page.slug !== 'home' && page.slug !== 'home-spotlight');
    setPages(dynamicPages);
    setEditPage((current) => current
      ? dynamicPages.find((page) => page.id === current.id) || null
      : null);
    setHomePage(pg.data.find((page) => page.slug === 'home') || null);
    const spotlightPage = pg.data.find((page) => page.slug === 'home-spotlight') || null;
    setHomeSpotlightPage(spotlightPage);
    setHomeSections(normalizeHomepageSectionsSettings(spotlightPage?.metadata?.home_sections));
    setPublicListingLimits(normalizePublicListingLimits(spotlightPage?.metadata?.public_listing_limits));
  };

  const saveHomeSeo = async () => {
    if (!homePage) return;
    setSavingHomeSeo(true);
    try {
      await apiRequest(`/admin/pages/${homePage.id}`, {
        method: 'PUT',
        body: JSON.stringify(homePage),
      });
      await fetchBootstrap();
      await load();
      addToast('success', 'تنظیمات سئوی صفحهٔ اصلی ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیرهٔ سئوی صفحهٔ اصلی ناموفق بود.');
    } finally {
      setSavingHomeSeo(false);
    }
  };

  const saveHomepageSectionSettings = async () => {
    if (!homeSpotlightPage) return;
    setSavingPage(true);
    try {
      const updatedPage: PageContent = {
        ...homeSpotlightPage,
        metadata: {
          ...(homeSpotlightPage.metadata || {}),
          home_sections: homeSections,
          public_listing_limits: publicListingLimits,
        },
      };
      await apiRequest(`/admin/pages/${homeSpotlightPage.id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedPage),
      });
      setHomeSpotlightPage(updatedPage);
      addToast('success', 'انتساب و تنظیمات سکشن‌های خانه ذخیره شد.');
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیرهٔ انتساب سکشن‌ها ناموفق بود.');
    } finally {
      setSavingPage(false);
    }
  };

  useEffect(() => {
    load().catch((error: unknown) => {
      addToast('error', error instanceof Error ? error.message : 'دریافت صفحات ناموفق بود.');
    });
  }, []);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={LayoutGrid}
        eyebrow="Website content"
        title="مدیریت محتوای سایت"
        description="محتوای مسیرهای عمومی موجود و سکشن‌های صفحهٔ خانه را در بخش‌های جداگانه مدیریت کنید."
      />

      <AnimatedTabsEffect
        ariaLabel="بخش‌های محتوای سایت"
        activeId={tab}
        onChange={(next) => setTab(next as Tab)}
        items={tabs.map((item) => ({
          id: item.key,
          label: language === 'en' ? item.labelEn : item.label,
          icon: React.createElement(item.icon, { className: 'h-4 w-4' }),
        }))}
      />

      {tab === 'pages' && (
        <div className="space-y-4">
          <div className="max-w-2xl">
            <SearchableSelect
              label="انتخاب صفحهٔ عمومی"
              placeholder="جست‌وجو و انتخاب صفحه..."
              value={editPage ? String(editPage.id) : ''}
              allowClear
              onChange={(id) => {
                if (!id) {
                  setEditPage(null);
                  return;
                }
                const selectedPage = orderedPages.find((page) => String(page.id) === id);
                if (selectedPage) setEditPage(selectedPage);
              }}
              options={orderedPages.map((page) => ({
                value: String(page.id),
                label: page.title_fa,
                sublabel: `/${page.slug}`,
              }))}
            />
          </div>
          {editPage && (
            <div key={editPage.id} className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
              {publicPagePaths[editPage.slug] && (
                <div className="flex justify-end">
                  <Link
                    to={publicPagePaths[editPage.slug]}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-(--theme-link) hover:underline"
                  >
                    مشاهدهٔ صفحهٔ عمومی <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
              {!isHomeSpotlight && (
                <CollapsibleThemeCard
                  title="عنوان و توضیحات سربرگ"
                  icon={FileText}
                  defaultOpen={false}
                  lazyContent
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      عنوان سربرگ معرفی (فارسی)
                      <input value={editPage.title_fa} onChange={(e) => setEditPage({ ...editPage, title_fa: e.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm font-bold text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      Page intro title (English)
                      <input dir="ltr" value={editPage.title_en} onChange={(e) => setEditPage({ ...editPage, title_en: e.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm font-bold text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      توضیح کوتاه سربرگ (فارسی)
                      <input value={editPage.subtitle_fa || ''} onChange={(e) => setEditPage({ ...editPage, subtitle_fa: e.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      Page intro subtitle (English)
                      <input dir="ltr" value={editPage.subtitle_en || ''} onChange={(e) => setEditPage({ ...editPage, subtitle_en: e.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                    </label>
                  </div>
                </CollapsibleThemeCard>
              )}
              {!isHomeSpotlight && (
                <CollapsibleThemeCard
                  title="ظاهر و تایپوگرافی همین صفحه"
                  icon={Type}
                  defaultOpen={false}
                  lazyContent
                >
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-(--theme-text)">پیش‌نمایش زنده</p>
                    <div data-testid="dynamic-page-typography-preview" className="min-w-0 overflow-hidden rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-2">
                      <CmsPageHeader
                        title={editPage.title_fa}
                        subtitle={editPage.subtitle_fa}
                        badge={getPageMetadataText('badge_fa', bootstrap?.pages_config?.[editPage.slug]?.badge_fa || '') || 'معرفی بخش'}
                        logoUrl={getPageMetadataText('logo_url', bootstrap?.pages_config?.[editPage.slug]?.logo_url || '')}
                        settings={titleSettings}
                        typography={pageTypographyOverrides}
                        titleClassName="font-extrabold"
                        showIconOnMobile
                        previewContent={(
                          <div
                            className="cms-rich-content mt-2 max-h-12 overflow-hidden text-xs leading-5"
                            dir="rtl"
                            style={{ ...cmsPageProseStyle(resolvedPageTypography), textAlign: 'right' }}
                            dangerouslySetInnerHTML={{
                              __html: sanitizeHtml(editPage.content_fa || '<p>پیش‌نمایش متن این صفحه</p>'),
                            }}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <ColorPicker
                        label="رنگ عنوان این صفحه"
                        value={resolvedPageTypography.title_color}
                        onChange={(title_color) => updatePageTypography({ title_color })}
                      />
                      <ColorPicker
                        label="رنگ زیرعنوان این صفحه"
                        value={resolvedPageTypography.subtitle_color}
                        onChange={(subtitle_color) => updatePageTypography({ subtitle_color })}
                      />
                    </div>
                    <div className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-(--theme-text)">
                        <input
                          type="checkbox"
                          checked={!pageTypographyOverrides.content_color}
                          onChange={(event) => {
                            if (event.target.checked) {
                              resetPageTypographyField('content_color');
                            } else {
                              updatePageTypography({ content_color: '#64748B' });
                            }
                          }}
                          className="h-4 w-4 accent-(--theme-primary)"
                        />
                        همگام با رنگ متن تم
                      </label>
                      {pageTypographyOverrides.content_color && (
                        <ColorPicker
                          label="رنگ متن اصلی این صفحه"
                          value={resolvedPageTypography.content_color}
                          onChange={(content_color) => updatePageTypography({ content_color })}
                        />
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <PageTypographyRange
                        label="اندازه عنوان"
                        value={resolvedPageTypography.title_font_size}
                        min={18}
                        max={56}
                        onChange={(title_font_size) => updatePageTypography({ title_font_size })}
                      />
                      <PageTypographyRange
                        label="اندازه زیرعنوان"
                        value={resolvedPageTypography.subtitle_font_size}
                        min={12}
                        max={28}
                        onChange={(subtitle_font_size) => updatePageTypography({ subtitle_font_size })}
                      />
                      <PageTypographyRange
                        label="اندازه متن اصلی"
                        value={resolvedPageTypography.content_font_size}
                        min={12}
                        max={28}
                        onChange={(content_font_size) => updatePageTypography({ content_font_size })}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {([
                        {
                          key: 'title_font_family',
                          label: 'فونت عنوان',
                          value: pageTypographyOverrides.title_font_family ?? 'inherit',
                        },
                        {
                          key: 'subtitle_font_family',
                          label: 'فونت زیرعنوان',
                          value: pageTypographyOverrides.subtitle_font_family ?? 'inherit',
                        },
                        {
                          key: 'content_font_family',
                          label: 'فونت متن اصلی',
                          value: pageTypographyOverrides.content_font_family ?? 'inherit',
                        },
                      ] as const).map(({ key, label, value }) => (
                        <SearchableSelect
                          key={key}
                          label={label}
                          value={value}
                          onChange={(nextValue) => updatePageTypography({ [key]: fontFamilyValue(nextValue) })}
                          options={[
                            { value: 'inherit', label: 'همگام با تنظیمات عمومی' },
                            ...BUNDLED_FONTS.map((font) => ({
                              value: font.key,
                              label: font.label_fa,
                              style: { fontFamily: FONT_CSS_MAP[font.key] },
                            })),
                          ]}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={Object.keys(pageTypographyOverrides).length === 0}
                      onClick={() => updatePageMetadataValue('cms_typography', null)}
                      className="rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-text-muted) transition hover:border-(--theme-primary) hover:text-(--theme-primary-ink) disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      بازگشت تایپوگرافی به تنظیمات عمومی
                    </button>
                  </div>
                </div>
                </CollapsibleThemeCard>
              )}
              {!isHomeSpotlight && (
                <CollapsibleThemeCard
                  title="نشان و لوگوی سربرگ این صفحه"
                  description="نشان و لوگوی اختصاصی سربرگ این صفحه را تنظیم کنید."
                  icon={PanelTop}
                  defaultOpen={false}
                  lazyContent
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      نشان صفحه (فارسی)
                      <input
                        value={getPageMetadataText('badge_fa', bootstrap?.pages_config?.[editPage.slug]?.badge_fa || '')}
                        onChange={(event) => updatePageMetadata('badge_fa', event.target.value)}
                        className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      Page badge (English)
                      <input
                        dir="ltr"
                        value={getPageMetadataText('badge_en', bootstrap?.pages_config?.[editPage.slug]?.badge_en || '')}
                        onChange={(event) => updatePageMetadata('badge_en', event.target.value)}
                        className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                      />
                    </label>
                    <div className="sm:col-span-2">
                      <MediaUrlField
                        label="لوگوی اختصاصی سربرگ (ثابت یا متحرک)"
                        value={getPageMetadataText('logo_url', bootstrap?.pages_config?.[editPage.slug]?.logo_url || '')}
                        onChange={(url) => updatePageMetadata('logo_url', url)}
                        folder="logos"
                        showAnimatedPresets
                      />
                    </div>
                  </div>
                </CollapsibleThemeCard>
              )}
              {editPage.slug === 'about' && (
                <CollapsibleThemeCard
                  title="تصویر و اسناد صفحهٔ دربارهٔ ما"
                  description="تصویر و فایل‌های مرتبط با معرفی شرکت را مدیریت کنید."
                  icon={PanelTop}
                  defaultOpen={false}
                  lazyContent
                >
                  <MediaUrlField
                    label="تصویر اصلی صفحهٔ دربارهٔ ما"
                    value={getPageMetadataText('image_url')}
                    onChange={(url) => updatePageMetadata('image_url', url)}
                    folder="pages"
                    accept=".jpg,.jpeg,.png,.webp,.gif"
                    placeholder="/images/factory.jpg"
                    hint="برای حذف تصویر، دکمهٔ پاک‌کردن کنار نشانی فایل را بزنید."
                  />
                  <div className="grid gap-4 xl:grid-cols-2">
                    {([1, 2] as const).map((index) => (
                      <div key={index} className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3">
                        <MediaUrlField
                          label={index === 1 ? 'فهرست ماشین‌آلات و تجهیزات تولیدی' : 'فهرست تجهیزات آزمایشگاه و کنترل کیفیت'}
                          value={getPageMetadataText(`download_${index}_url`)}
                          onChange={(url) => updatePageMetadata(`download_${index}_url`, url)}
                          folder="documents"
                          accept=".pdf,.xlsx,.xls,.csv"
                          placeholder="/storage/documents/equipment-list.pdf"
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="space-y-1 text-[11px] font-semibold text-(--theme-text)">
                            عنوان فایل (فارسی)
                            <input
                              value={getPageMetadataText(`download_${index}_label_fa`)}
                              onChange={(event) => updatePageMetadata(`download_${index}_label_fa`, event.target.value)}
                              className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text)"
                            />
                          </label>
                          <label className="space-y-1 text-[11px] font-semibold text-(--theme-text)">
                            Document title (English)
                            <input
                              dir="ltr"
                              value={getPageMetadataText(`download_${index}_label_en`)}
                              onChange={(event) => updatePageMetadata(`download_${index}_label_en`, event.target.value)}
                              className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text)"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </CollapsibleThemeCard>
              )}
              <CollapsibleThemeCard
                title="تصویر کاور و پیش‌نمایش شبکه‌های اجتماعی"
                icon={PanelTop}
                defaultOpen={false}
                lazyContent
              >
                <MediaUrlField
                  label="تصویر کاور / پیش‌نمایش صفحه (Meta Image)"
                  value={editPage.meta_image || ''}
                  onChange={(url) => setEditPage({ ...editPage, meta_image: url })}
                  folder="pages"
                  accept=".jpg,.jpeg,.png,.webp,.gif"
                  placeholder="/storage/hero/hero-banner.jpg"
                />
              </CollapsibleThemeCard>
              <CollapsibleThemeCard
                title="تنظیمات SEO این صفحه"
                description="در صورت خالی بودن، عنوان و زیرعنوان صفحه و تنظیمات عمومی سایت به‌صورت خودکار استفاده می‌شوند."
                icon={Sparkles}
                defaultOpen={false}
                lazyContent
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    عنوان SEO (فارسی)
                    <input
                      value={editPage.meta_title || ''}
                      onChange={(event) => setEditPage({ ...editPage, meta_title: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    SEO title (English)
                    <input
                      dir="ltr"
                      value={editPage.meta_title_en || ''}
                      onChange={(event) => setEditPage({ ...editPage, meta_title_en: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    توضیحات SEO (فارسی)
                    <textarea
                      rows={3}
                      value={editPage.meta_description || ''}
                      onChange={(event) => setEditPage({ ...editPage, meta_description: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    SEO description (English)
                    <textarea
                      dir="ltr"
                      rows={3}
                      value={editPage.meta_description_en || ''}
                      onChange={(event) => setEditPage({ ...editPage, meta_description_en: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                </div>
                <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
                  Canonical URL (اختیاری)
                  <input
                    dir="ltr"
                    value={editPage.canonical_url || ''}
                    onChange={(event) => setEditPage({ ...editPage, canonical_url: event.target.value })}
                    placeholder={publicPagePaths[editPage.slug] || `/${editPage.slug}`}
                    className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                  />
                </label>
              </CollapsibleThemeCard>
              {!isHomeSpotlight && (
                <CollapsibleThemeCard
                  title="محتوای صفحه"
                  icon={FileText}
                  defaultOpen={false}
                  lazyContent
                >
                  <RichTextEditor
                    label="محتوای صفحه"
                    value={editPage.content_fa}
                    onChange={(html) => setEditPage({ ...editPage, content_fa: html })}
                  />
                </CollapsibleThemeCard>
              )}
              <div dir="ltr" className="flex justify-start">
                <button
                  type="button"
                  dir="rtl"
                  disabled={savingPage}
                  onClick={async () => {
                    setSavingPage(true);
                    try {
                      await apiRequest(`/admin/pages/${editPage.id}`, { method: 'PUT', body: JSON.stringify(editPage) });
                      addToast('success', 'صفحه ذخیره شد.');
                      await load();
                    } catch (error) {
                      addToast('error', error instanceof Error ? error.message : 'ذخیره صفحه ناموفق بود.');
                    } finally {
                      setSavingPage(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingPage ? 'در حال ذخیره...' : 'ذخیره تغییرات صفحه'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'home' && (
        <section className="space-y-4">
          <CollapsibleThemeCard
            title="سئوی صفحهٔ اصلی"
            description="عنوان، توضیحات و تصویر اشتراک‌گذاری صفحهٔ اصلی؛ این تنظیمات با سکشن‌های خانه جدا هستند."
            icon={Sparkles}
            defaultOpen={false}
            lazyContent
          >
            {!homePage ? (
              <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-(--theme-text)">
                رکورد سئوی صفحهٔ اصلی پیدا نشد.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    عنوان SEO صفحهٔ اصلی (فارسی)
                    <input
                      value={homePage.meta_title || ''}
                      onChange={(event) => setHomePage({ ...homePage, meta_title: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    Homepage SEO title (English)
                    <input
                      dir="ltr"
                      value={homePage.meta_title_en || ''}
                      onChange={(event) => setHomePage({ ...homePage, meta_title_en: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    توضیحات SEO صفحهٔ اصلی (فارسی)
                    <textarea
                      rows={3}
                      value={homePage.meta_description || ''}
                      onChange={(event) => setHomePage({ ...homePage, meta_description: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    Homepage SEO description (English)
                    <textarea
                      dir="ltr"
                      rows={3}
                      value={homePage.meta_description_en || ''}
                      onChange={(event) => setHomePage({ ...homePage, meta_description_en: event.target.value })}
                      className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                    />
                  </label>
                </div>
                <MediaUrlField
                  label="تصویر اشتراک‌گذاری صفحهٔ اصلی"
                  value={homePage.meta_image || ''}
                  onChange={(url) => setHomePage({ ...homePage, meta_image: url })}
                  folder="pages"
                  accept=".jpg,.jpeg,.png,.webp,.gif"
                />
                <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
                  Canonical URL صفحهٔ اصلی (اختیاری)
                  <input
                    dir="ltr"
                    value={homePage.canonical_url || ''}
                    onChange={(event) => setHomePage({ ...homePage, canonical_url: event.target.value })}
                    placeholder="/"
                    className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                  />
                </label>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingHomeSeo}
                    onClick={() => { void saveHomeSeo(); }}
                    className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingHomeSeo ? 'در حال ذخیره...' : 'ذخیرهٔ سئوی صفحهٔ اصلی'}
                  </button>
                </div>
              </div>
            )}
          </CollapsibleThemeCard>
          <CollapsibleThemeCard
            title="تنظیمات و محتوای سکشن‌های خانه"
            description="برای هر سکشن متن، ظاهر، وضعیت نمایش، منبع و تعداد رکوردها را تنظیم کنید."
            defaultOpen={false}
            lazyContent
          >
            {!homeSpotlightPage ? (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-(--theme-text)">
                صفحهٔ «تولید بومی تجهیزات حیاتی نفت و گاز» پیدا نشد؛ ابتدا رکورد صفحهٔ خانه را در بخش صفحات ایجاد یا بازیابی کنید.
              </p>
            ) : (
              <>
                <div className="space-y-3 rounded-2xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
                  <HomepageContentSettingsEditor
                    settings={homePageConfig}
                    onChange={(patch) => setHomePageConfig((current) => ({ ...current, ...patch }))}
                    homeSections={homeSections}
                    onHomeSectionsChange={setHomeSections}
                    spotlightPage={homeSpotlightPage}
                    onSpotlightPageChange={setHomeSpotlightPage}
                    selectedSection={homeContentSection}
                    onSectionSelected={setHomeContentSection}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingHomepageConfig}
                      onClick={() => {
                        setHomePageConfig({ ...DEFAULT_PAGES_CONFIG.home_spotlight });
                        addToast('info', 'تنظیمات ظاهری خانه به مقادیر پیش‌فرض برگشت؛ برای ثبت، ذخیره را بزنید.');
                      }}
                      className="me-2 rounded-xl border border-(--theme-border) px-4 py-2.5 text-xs font-semibold text-(--theme-text-muted) disabled:opacity-60"
                    >
                      بازگردانی پیش‌فرض‌ها
                    </button>
                    <button
                      type="button"
                      disabled={savingHomepageConfig}
                      onClick={async () => {
                        if (!homeSpotlightPage) return;
                        setSavingHomepageConfig(true);
                        setSavingPage(true);
                        try {
                          await apiRequest(`/admin/pages/${homeSpotlightPage.id}`, {
                            method: 'PUT',
                            body: JSON.stringify(homeSpotlightPage),
                          });
                          await apiRequest('/admin/settings', {
                            method: 'PUT',
                            body: JSON.stringify({ pages_config: { home_spotlight: homePageConfig } }),
                          });
                          await load();
                          await fetchBootstrap();
                          addToast('success', 'تنظیمات متن و ظاهر بخش‌های خانه ذخیره شد.');
                        } catch (error) {
                          addToast('error', error instanceof Error ? error.message : 'ذخیرهٔ تنظیمات بخش‌های خانه ناموفق بود.');
                        } finally {
                          setSavingHomepageConfig(false);
                          setSavingPage(false);
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingHomepageConfig ? 'در حال ذخیره...' : 'ذخیرهٔ متن و ظاهر سکشن‌ها'}
                    </button>
                  </div>
                </div>
                <HomepageSectionsSettingsEditor
                  settings={homeSections}
                  onChange={setHomeSections}
                  selectedHomeSection=""
                  publicListingLimits={publicListingLimits}
                  onPublicListingLimitsChange={setPublicListingLimits}
                  showSectionSettings={false}
                  showPublicListingLimits
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingPage || !homeSpotlightPage}
                    onClick={() => { void saveHomepageSectionSettings(); }}
                    className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingPage ? 'در حال ذخیره...' : 'ذخیرهٔ تنظیمات بخش‌های خانه'}
                  </button>
                </div>
              </>
            )}
          </CollapsibleThemeCard>

          <CollapsibleThemeCard
            title="انتساب محتوا به سکشن‌های خانه"
            description="سکشن انتخاب‌شده در پنل بالا، تنظیمات و فهرست موارد قابل‌انتساب را در این بخش تعیین می‌کند."
            defaultOpen={false}
            lazyContent
          >
            {!homeContentSection ? (
              <p className="rounded-xl border border-dashed border-(--theme-border) p-4 text-sm text-(--theme-text-muted)">
                برای تنظیم نمایش یا انتخاب دستی محتوا، ابتدا یک سکشن را در پنل بالایی انتخاب کنید.
              </p>
            ) : !homepageContentSectionMap[homeContentSection] ? (
              <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm leading-6 text-(--theme-text-muted)">
                بخش معرفی از فیلدهای محتوایی پنل بالایی مدیریت می‌شود و رکوردهای لیستی برای انتساب ندارد.
              </p>
            ) : null}
            {homepageContentSectionMap[homeContentSection] && (
              <HomepageSectionsSettingsEditor
                settings={homeSections}
                onChange={setHomeSections}
                selectedHomeSection={homepageContentSectionMap[homeContentSection]}
                publicListingLimits={publicListingLimits}
                onPublicListingLimitsChange={setPublicListingLimits}
                showSectionSettings
                showPublicListingLimits={false}
              />
            )}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingPage || !homeSpotlightPage}
                onClick={() => { void saveHomepageSectionSettings(); }}
                className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingPage ? 'در حال ذخیره...' : 'ذخیرهٔ انتساب و تنظیمات سکشن‌ها'}
              </button>
            </div>
          </CollapsibleThemeCard>
        </section>
      )}

      {tab !== 'pages' && tab !== 'home' && (
        <>
          <ContentRecordsAdminPage
            key={tab}
            initialResource={tab}
            lockedResource
            embedded
          />
        </>
      )}
    </div>
  );
};
