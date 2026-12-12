import React, { useEffect, useState } from 'react';
import { ArrowUpRight, FileText, LayoutGrid, List, PanelTop, Save, Sparkles, Type, Wrench, type LucideIcon } from 'lucide-react';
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
import { PublicListingSettingsEditor } from '../../components/admin/PublicListingSettingsEditor.tsx';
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
  machinery: '/machinery',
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
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [tab, setTab] = useState<Tab>('pages');
  const [pages, setPages] = useState<PageContent[]>([]);
  const [editPage, setEditPage] = useState<PageContent | null>(null);
  const [homePage, setHomePage] = useState<PageContent | null>(null);
  const [homeSpotlightPage, setHomeSpotlightPage] = useState<PageContent | null>(null);
  const [homeSections, setHomeSections] = useState(() => normalizeHomepageSectionsSettings(null));
  const [publicListingLimits, setPublicListingLimits] = useState(() => defaultPublicListingLimits());
  const [savingPage, setSavingPage] = useState(false);
  const [savingHomepageConfig, setSavingHomepageConfig] = useState(false);
  const [savingPublicListingLimits, setSavingPublicListingLimits] = useState(false);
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
    setPublicListingLimits(normalizePublicListingLimits(
      bootstrap?.site?.public_listing_limits ?? spotlightPage?.metadata?.public_listing_limits,
    ));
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
      addToast('success', text('تنظیمات سئوی صفحهٔ اصلی ذخیره شد.', 'Homepage SEO settings saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیرهٔ سئوی صفحهٔ اصلی ناموفق بود.', 'Failed to save homepage SEO settings.'));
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
        },
      };
      await apiRequest(`/admin/pages/${homeSpotlightPage.id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedPage),
      });
      setHomeSpotlightPage(updatedPage);
      addToast('success', text('انتساب و تنظیمات سکشن‌های خانه ذخیره شد.', 'Homepage section assignments and settings saved.'));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیرهٔ انتساب سکشن‌ها ناموفق بود.', 'Failed to save section assignments.'));
    } finally {
      setSavingPage(false);
    }
  };

  const savePublicListingLimits = async () => {
    setSavingPublicListingLimits(true);
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ site: { public_listing_limits: publicListingLimits } }),
      });
      await fetchBootstrap();
      addToast('success', text('تنظیمات صفحه‌بندی صفحات عمومی ذخیره شد.', 'Public listing page sizes saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیرهٔ صفحه‌بندی صفحات عمومی ناموفق بود.', 'Failed to save public listing page sizes.'));
    } finally {
      setSavingPublicListingLimits(false);
    }
  };

  useEffect(() => {
    load().catch((error: unknown) => {
      addToast('error', error instanceof Error ? error.message : text('دریافت صفحات ناموفق بود.', 'Failed to load pages.'));
    });
  }, []);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={LayoutGrid}
        eyebrow="Website content"
        title={text('مدیریت محتوای سایت', 'Website content management')}
        description={text(
          'محتوای مسیرهای عمومی موجود و سکشن‌های صفحهٔ خانه را در بخش‌های جداگانه مدیریت کنید.',
          'Manage existing public pages and homepage sections in separate areas.',
        )}
      />

      <AnimatedTabsEffect
        ariaLabel={text('بخش‌های محتوای سایت', 'Website content sections')}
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
          <CollapsibleThemeCard
            title={text('صفحه‌بندی فهرست‌های عمومی', 'Public listing pagination')}
            description={text(
              'تعداد آیتم هر صفحه را برای صفحه‌های داینامیک تنظیم کنید؛ تنظیمات سکشن‌های خانه جداگانه باقی می‌ماند.',
              'Set the number of items per page for dynamic public pages. Homepage section limits remain separate.',
            )}
            icon={List}
            defaultOpen={false}
            lazyContent
          >
            <div className="space-y-4">
              <PublicListingSettingsEditor
                limits={publicListingLimits}
                onChange={setPublicListingLimits}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingPublicListingLimits}
                  onClick={() => { void savePublicListingLimits(); }}
                  className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingPublicListingLimits
                    ? text('در حال ذخیره...', 'Saving...')
                    : text('ذخیرهٔ صفحه‌بندی صفحات عمومی', 'Save public page sizes')}
                </button>
              </div>
            </div>
          </CollapsibleThemeCard>
          <div className="max-w-2xl">
            <SearchableSelect
              label={text('انتخاب صفحهٔ عمومی', 'Select a public page')}
              placeholder={text('جست‌وجو و انتخاب صفحه...', 'Search and select a page...')}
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
                label: isEnglish ? page.title_en || page.title_fa : page.title_fa,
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
                    {text('مشاهدهٔ صفحهٔ عمومی', 'View public page')} <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
              {editPage.slug === 'contact' && (
                <CollapsibleThemeCard
                  title={text('آدرس و موقعیت نقشهٔ تماس', 'Contact address and map location')}
                  description={text('آدرس‌ها، تلفن‌ها و مختصات کارخانه و دفتر مرکزی در تنظیمات سایت مدیریت می‌شوند.', 'Addresses, phones, and factory/office coordinates are managed in Site Settings.')}
                  icon={PanelTop}
                  defaultOpen={false}
                  lazyContent
                >
                  <Link
                    to="/admin/settings"
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)"
                  >
                    {text('رفتن به تنظیمات نقشه و آدرس شرکت', 'Open company address and map settings')}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </CollapsibleThemeCard>
              )}
              {!isHomeSpotlight && (
                <CollapsibleThemeCard
                  title={text('عنوان و توضیحات سربرگ', 'Page heading and introduction')}
                  icon={FileText}
                  defaultOpen={false}
                  lazyContent
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      {text('عنوان سربرگ معرفی (فارسی)', 'Page intro title (Persian)')}
                      <input value={editPage.title_fa} onChange={(e) => setEditPage({ ...editPage, title_fa: e.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm font-bold text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      Page intro title (English)
                      <input dir="ltr" value={editPage.title_en} onChange={(e) => setEditPage({ ...editPage, title_en: e.target.value })} className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm font-bold text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      {text('توضیح کوتاه سربرگ (فارسی)', 'Page intro subtitle (Persian)')}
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
                  title={text('ظاهر و تایپوگرافی همین صفحه', 'Page appearance and typography')}
                  icon={Type}
                  defaultOpen={false}
                  lazyContent
                >
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-(--theme-text)">{text('پیش‌نمایش زنده', 'Live preview')}</p>
                    <div data-testid="dynamic-page-typography-preview" className="min-w-0 overflow-hidden rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-2">
                      <CmsPageHeader
                        title={isEnglish ? editPage.title_en || editPage.title_fa : editPage.title_fa}
                        subtitle={isEnglish ? editPage.subtitle_en || editPage.subtitle_fa : editPage.subtitle_fa}
                        badge={getPageMetadataText(isEnglish ? 'badge_en' : 'badge_fa', bootstrap?.pages_config?.[editPage.slug]?.[isEnglish ? 'badge_en' : 'badge_fa'] || '') || text('معرفی بخش', 'Section overview')}
                        logoUrl={getPageMetadataText('logo_url', bootstrap?.pages_config?.[editPage.slug]?.logo_url || '')}
                        settings={titleSettings}
                        typography={pageTypographyOverrides}
                        titleClassName="font-extrabold"
                        showIconOnMobile
                        previewContent={(
                          <div
                            className="cms-rich-content mt-2 max-h-12 overflow-hidden text-xs leading-5"
                            dir={isEnglish ? 'ltr' : 'rtl'}
                            style={{ ...cmsPageProseStyle(resolvedPageTypography), textAlign: isEnglish ? 'left' : 'right' }}
                            dangerouslySetInnerHTML={{
                              __html: sanitizeHtml(isEnglish
                                ? editPage.content_en || editPage.content_fa || `<p>${text('پیش‌نمایش متن این صفحه', 'Page text preview')}</p>`
                                : editPage.content_fa || '<p>پیش‌نمایش متن این صفحه</p>'),
                            }}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <ColorPicker
                        label={text('رنگ عنوان این صفحه', 'Page title color')}
                        value={resolvedPageTypography.title_color}
                        onChange={(title_color) => updatePageTypography({ title_color })}
                      />
                      <ColorPicker
                        label={text('رنگ زیرعنوان این صفحه', 'Page subtitle color')}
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
                        {text('همگام با رنگ متن تم', 'Use theme text color')}
                      </label>
                      {pageTypographyOverrides.content_color && (
                        <ColorPicker
                          label={text('رنگ متن اصلی این صفحه', 'Page body text color')}
                          value={resolvedPageTypography.content_color}
                          onChange={(content_color) => updatePageTypography({ content_color })}
                        />
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <PageTypographyRange
                        label={text('اندازه عنوان', 'Title size')}
                        value={resolvedPageTypography.title_font_size}
                        min={18}
                        max={56}
                        onChange={(title_font_size) => updatePageTypography({ title_font_size })}
                      />
                      <PageTypographyRange
                        label={text('اندازه زیرعنوان', 'Subtitle size')}
                        value={resolvedPageTypography.subtitle_font_size}
                        min={12}
                        max={28}
                        onChange={(subtitle_font_size) => updatePageTypography({ subtitle_font_size })}
                      />
                      <PageTypographyRange
                        label={text('اندازه متن اصلی', 'Body text size')}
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
                          label: text('فونت عنوان', 'Title font'),
                          value: pageTypographyOverrides.title_font_family ?? 'inherit',
                        },
                        {
                          key: 'subtitle_font_family',
                          label: text('فونت زیرعنوان', 'Subtitle font'),
                          value: pageTypographyOverrides.subtitle_font_family ?? 'inherit',
                        },
                        {
                          key: 'content_font_family',
                          label: text('فونت متن اصلی', 'Body text font'),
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
                              label: isEnglish ? font.label_en : font.label_fa,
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
                      {text('بازگشت تایپوگرافی به تنظیمات عمومی', 'Reset typography to global settings')}
                    </button>
                  </div>
                </div>
                </CollapsibleThemeCard>
              )}
              {!isHomeSpotlight && (
                <CollapsibleThemeCard
                  title={text('نشان و لوگوی سربرگ این صفحه', 'Page badge and header logo')}
                  description={text('نشان و لوگوی اختصاصی سربرگ این صفحه را تنظیم کنید.', 'Configure this page’s custom badge and header logo.')}
                  icon={PanelTop}
                  defaultOpen={false}
                  lazyContent
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                      {text('نشان صفحه (فارسی)', 'Page badge (Persian)')}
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
                        label={text('لوگوی اختصاصی سربرگ (ثابت یا متحرک)', 'Custom header logo (static or animated)')}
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
                  title={text('تصویر و اسناد صفحهٔ دربارهٔ ما', 'About page image and documents')}
                  description={text('تصویر و فایل‌های مرتبط با معرفی شرکت را مدیریت کنید.', 'Manage the image and files used to introduce the company.')}
                  icon={PanelTop}
                  defaultOpen={false}
                  lazyContent
                >
                  <MediaUrlField
                    label={text('تصویر اصلی صفحهٔ دربارهٔ ما', 'Main About page image')}
                    value={getPageMetadataText('image_url')}
                    onChange={(url) => updatePageMetadata('image_url', url)}
                    folder="pages"
                    accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm"
                    placeholder="/images/factory.jpg"
                    hint={text('برای حذف تصویر، دکمهٔ پاک‌کردن کنار نشانی فایل را بزنید.', 'To remove the image, use the clear button next to its file URL.')}
                  />
                  <div className="grid gap-4 xl:grid-cols-2">
                    {([1, 2] as const).map((index) => (
                      <div key={index} className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3">
                        <MediaUrlField
                          label={text(
                            index === 1 ? 'فهرست ماشین‌آلات و تجهیزات تولیدی' : 'فهرست تجهیزات آزمایشگاه و کنترل کیفیت',
                            index === 1 ? 'Production machinery and equipment list' : 'Laboratory and quality-control equipment list',
                          )}
                          value={getPageMetadataText(`download_${index}_url`)}
                          onChange={(url) => updatePageMetadata(`download_${index}_url`, url)}
                          folder="documents"
                          accept=".pdf,.xlsx,.xls,.csv"
                          placeholder="/storage/documents/equipment-list.pdf"
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="space-y-1 text-[11px] font-semibold text-(--theme-text)">
                            {text('عنوان فایل (فارسی)', 'File title (Persian)')}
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
                title={text('تصویر کاور و پیش‌نمایش شبکه‌های اجتماعی', 'Social sharing cover image')}
                icon={PanelTop}
                defaultOpen={false}
                lazyContent
              >
                <MediaUrlField
                  label={text('تصویر کاور / پیش‌نمایش صفحه (Meta Image)', 'Page cover / social preview image')}
                  value={editPage.meta_image || ''}
                  onChange={(url) => setEditPage({ ...editPage, meta_image: url })}
                  folder="pages"
                  accept=".jpg,.jpeg,.png,.webp,.gif"
                  placeholder="/storage/hero/hero-banner.jpg"
                />
              </CollapsibleThemeCard>
              <CollapsibleThemeCard
                title={text('تنظیمات SEO این صفحه', 'Page SEO settings')}
                description={text('در صورت خالی بودن، عنوان و زیرعنوان صفحه و تنظیمات عمومی سایت به‌صورت خودکار استفاده می‌شوند.', 'When left blank, the page title, subtitle, and global site settings are used automatically.')}
                icon={Sparkles}
                defaultOpen={false}
                lazyContent
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    {text('عنوان SEO (فارسی)', 'SEO title (Persian)')}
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
                    {text('توضیحات SEO (فارسی)', 'SEO description (Persian)')}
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
                  {text('Canonical URL (اختیاری)', 'Canonical URL (optional)')}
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
                  title={text('محتوای صفحه', 'Page content')}
                  icon={FileText}
                  defaultOpen={false}
                  lazyContent
                >
                  <div className="grid gap-4 xl:grid-cols-2">
                    <RichTextEditor
                      label={text('محتوای صفحه (فارسی)', 'Page content (Persian)')}
                      value={editPage.content_fa}
                      onChange={(html) => setEditPage({ ...editPage, content_fa: html })}
                    />
                    <RichTextEditor
                      label={text('محتوای صفحه (انگلیسی)', 'Page content (English)')}
                      value={editPage.content_en || ''}
                      onChange={(html) => setEditPage({ ...editPage, content_en: html })}
                    />
                  </div>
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
                      await fetchBootstrap();
                      addToast('success', text('صفحه ذخیره شد.', 'Page saved.'));
                      await load();
                    } catch (error) {
                      addToast('error', error instanceof Error ? error.message : text('ذخیره صفحه ناموفق بود.', 'Failed to save page.'));
                    } finally {
                      setSavingPage(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingPage ? text('در حال ذخیره...', 'Saving...') : text('ذخیره تغییرات صفحه', 'Save page changes')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'home' && (
        <section className="space-y-4">
          <CollapsibleThemeCard
            title={text('سئوی صفحهٔ اصلی', 'Homepage SEO')}
            description={text(
              'عنوان، توضیحات و تصویر اشتراک‌گذاری صفحهٔ اصلی؛ این تنظیمات با سکشن‌های خانه جدا هستند.',
              'Configure the homepage title, description, and social-sharing image separately from its sections.',
            )}
            icon={Sparkles}
            defaultOpen={false}
            lazyContent
          >
            {!homePage ? (
              <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-(--theme-text)">
                {text('رکورد سئوی صفحهٔ اصلی پیدا نشد.', 'Homepage SEO record was not found.')}
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    {text('عنوان SEO صفحهٔ اصلی (فارسی)', 'Homepage SEO title (Persian)')}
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
                    {text('توضیحات SEO صفحهٔ اصلی (فارسی)', 'Homepage SEO description (Persian)')}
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
                  label={text('تصویر اشتراک‌گذاری صفحهٔ اصلی', 'Homepage social-sharing image')}
                  value={homePage.meta_image || ''}
                  onChange={(url) => setHomePage({ ...homePage, meta_image: url })}
                  folder="pages"
                  accept=".jpg,.jpeg,.png,.webp,.gif"
                />
                <label className="block space-y-1.5 text-xs font-semibold text-(--theme-text)">
                  {text('Canonical URL صفحهٔ اصلی (اختیاری)', 'Homepage canonical URL (optional)')}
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
                    {savingHomeSeo ? text('در حال ذخیره...', 'Saving...') : text('ذخیرهٔ سئوی صفحهٔ اصلی', 'Save homepage SEO')}
                  </button>
                </div>
              </div>
            )}
          </CollapsibleThemeCard>
          <CollapsibleThemeCard
            title={text('تنظیمات و محتوای سکشن‌های خانه', 'Homepage section content and settings')}
            description={text(
              'برای هر سکشن متن، ظاهر، وضعیت نمایش، منبع و تعداد رکوردها را تنظیم کنید.',
              'Configure copy, appearance, visibility, content source, and item limits for each section.',
            )}
            defaultOpen={false}
            lazyContent
          >
            {!homeSpotlightPage ? (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-(--theme-text)">
                {text(
                  'صفحهٔ «تولید بومی تجهیزات حیاتی نفت و گاز» پیدا نشد؛ ابتدا رکورد صفحهٔ خانه را در بخش صفحات ایجاد یا بازیابی کنید.',
                  'The homepage content record was not found. Create or restore it in the Dynamic pages section first.',
                )}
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
                        addToast('info', text('تنظیمات ظاهری خانه به مقادیر پیش‌فرض برگشت؛ برای ثبت، ذخیره را بزنید.', 'Homepage appearance reset to defaults. Save to apply the changes.'));
                      }}
                      className="me-2 rounded-xl border border-(--theme-border) px-4 py-2.5 text-xs font-semibold text-(--theme-text-muted) disabled:opacity-60"
                    >
                      {text('بازگردانی پیش‌فرض‌ها', 'Restore defaults')}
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
                          addToast('success', text('تنظیمات متن و ظاهر بخش‌های خانه ذخیره شد.', 'Homepage copy and appearance settings saved.'));
                        } catch (error) {
                          addToast('error', error instanceof Error ? error.message : text('ذخیرهٔ تنظیمات بخش‌های خانه ناموفق بود.', 'Failed to save homepage section settings.'));
                        } finally {
                          setSavingHomepageConfig(false);
                          setSavingPage(false);
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingHomepageConfig ? text('در حال ذخیره...', 'Saving...') : text('ذخیرهٔ متن و ظاهر سکشن‌ها', 'Save section copy and appearance')}
                    </button>
                  </div>
                </div>
                <HomepageSectionsSettingsEditor
                  settings={homeSections}
                  onChange={setHomeSections}
                  selectedHomeSection=""
                  showSectionSettings={false}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingPage || !homeSpotlightPage}
                    onClick={() => { void saveHomepageSectionSettings(); }}
                    className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingPage ? text('در حال ذخیره...', 'Saving...') : text('ذخیرهٔ تنظیمات بخش‌های خانه', 'Save homepage section settings')}
                  </button>
                </div>
              </>
            )}
          </CollapsibleThemeCard>

          <CollapsibleThemeCard
            title={text('انتساب محتوا به سکشن‌های خانه', 'Assign content to homepage sections')}
            description={text(
              'سکشن انتخاب‌شده در پنل بالا، تنظیمات و فهرست موارد قابل‌انتساب را در این بخش تعیین می‌کند.',
              'Configure the selected section and assign its content items here.',
            )}
            defaultOpen={false}
            lazyContent
          >
            {!homeContentSection ? (
              <p className="rounded-xl border border-dashed border-(--theme-border) p-4 text-sm text-(--theme-text-muted)">
                {text('برای تنظیم نمایش یا انتخاب دستی محتوا، ابتدا یک سکشن را در پنل بالایی انتخاب کنید.', 'Select a section above to configure its visibility or manually assign content.')}
              </p>
            ) : !homepageContentSectionMap[homeContentSection] ? (
              <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm leading-6 text-(--theme-text-muted)">
                {text('بخش معرفی از فیلدهای محتوایی پنل بالایی مدیریت می‌شود و رکوردهای لیستی برای انتساب ندارد.', 'The introduction section is managed above and has no list records to assign.')}
              </p>
            ) : null}
            {homepageContentSectionMap[homeContentSection] && (
              <HomepageSectionsSettingsEditor
                settings={homeSections}
                onChange={setHomeSections}
                selectedHomeSection={homepageContentSectionMap[homeContentSection]}
                showSectionSettings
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
                {savingPage ? text('در حال ذخیره...', 'Saving...') : text('ذخیرهٔ انتساب و تنظیمات سکشن‌ها', 'Save section assignments and settings')}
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
