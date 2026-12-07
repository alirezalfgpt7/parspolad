import React, { useEffect, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  ChevronDown,
  LoaderCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Type,
} from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type {
  AppearanceSettings,
  BrandLogosSettings,
  FontFamilyKey,
  LoginPageSettings,
  LogoPlacement,
  PageOverrideEntry,
  PagesConfigSettings,
  PreloaderSettings,
  SiteSettings,
} from '../../types/index.ts';
import {
  BUNDLED_FONTS,
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_BRAND_LOGOS,
  DEFAULT_LOGIN_SETTINGS,
  DEFAULT_PAGES_CONFIG,
  DEFAULT_PRELOADER_SETTINGS,
  DEFAULT_SITE_IMAGE_URL,
  FONT_CSS_MAP,
  normalizePreloaderSettings,
} from '../../utils/brandingDefaults.ts';
import { BrandLogo } from '../../components/common/BrandLogo.tsx';
import { PagePreloader } from '../../components/common/PagePreloader.tsx';
import { AnimatedTabsEffect, DecorativeCube, EffectAction, EffectText } from '../../components/effects/index.ts';
import { IconPicker } from '../../components/ui/IconPicker.tsx';
import { DynamicLucideIcon } from '../../components/ui/LucideIconMap.tsx';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { ColorPicker } from '../../components/ui/ColorPicker.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { pickReadableForeground } from '../../utils/themeContrast.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { PreloaderSettingsEditor } from '../../components/admin/PreloaderSettingsEditor.tsx';

type StudioTab = 'login' | 'fonts' | 'logos' | 'pages' | 'preloader';

const STUDIO_TAB_LABELS: Record<StudioTab, string> = {
  login: 'لاگین و ثبت‌نام',
  fonts: 'فونت‌ها',
  logos: 'لوگوها',
  pages: 'صفحات سیستمی',
  preloader: 'تنظیمات پریلودر',
};

const SYSTEM_PAGE_CARDS: Array<{ key: string; label: string; hasBadge?: boolean; hasCta?: boolean }> = [
  { key: 'maintenance', label: 'صفحه حالت تعمیرات فنی' },
  { key: 'error_404', label: 'صفحه خطای ۴۰۴ (یافت نشد)', hasCta: true },
  { key: 'error_403', label: 'صفحه خطای ۴۰۳ (عدم دسترسی)', hasCta: true },
  { key: 'error_500', label: 'صفحه خطای ۵۰۰ (سرور)', hasCta: true },
];

type LogoEditorKey = LogoPlacement | 'default_image';

const LOGO_FIELDS: Array<{ key: LogoEditorKey; label: string; hint: string }> = [
  { key: 'navbar', label: 'لوگوی نوبار بالایی (Navbar)', hint: 'نمایش در هدر تمام صفحات عمومی (پشتیبانی از PNG/GIF/MP4)' },
  { key: 'footer', label: 'لوگوی فوتر سایت (Footer)', hint: 'نمایش در ستون معرفی فوتر پایین سایت' },
  { key: 'admin_sidebar', label: 'لوگوی سایدبار پنل مدیریت', hint: 'فقط آرم بالای سایدبار را تغییر می‌دهد؛ تنظیم پیش‌بارگذاری مستقل است.' },
  { key: 'login', label: 'لوگوی صفحه ورود (Login)', hint: 'روی کارت ورود نمایش داده می‌شود' },
  { key: 'register', label: 'لوگوی صفحه ثبت‌نام (Register)', hint: 'روی کارت پشتی (چرخشی سه‌بعدی) یا صفحه ثبت‌نام' },
  { key: 'preloader', label: 'آرم / انیمیشن پیش‌بارگذاری (Preloader)', hint: 'فقط برای صفحه پیش‌بارگذاری است و لوگوی سایدبار را تغییر نمی‌دهد.' },
  { key: 'about', label: 'آرم متحرک صفحه «درباره ما»', hint: 'نمایش در هدر صفحه درباره ما (مثلاً logo-3d.mp4)' },
  { key: 'favicon', label: 'آیکون تب مرورگر (Favicon)', hint: 'PNG یا GIF کوچک برای تب مرورگر' },
  { key: 'seo_share', label: 'تصویر اشتراک‌گذاری (SEO / OpenGraph)', hint: 'تصویر پیش‌فرض در تلگرام، لینکدین و موتورهای جستجو (PNG/JPG)' },
  { key: 'default_image', label: 'تصویر پیش‌فرض محتوای بدون تصویر', hint: 'این تصویر جایگزین محتوای فاقد تصویر در تمام صفحات عمومی و مدیریتی است.' },
];

type FontSettingKey = Exclude<keyof AppearanceSettings, `font_size_${string}` | 'base_font_size'>;
type FontSizeSettingKey = Extract<keyof AppearanceSettings, `font_size_${string}`>;
type FontSlotId = FontSettingKey | 'card_title';

const FONT_SLOTS: Array<{
  id: FontSlotId;
  key?: FontSettingKey;
  sizeKey: FontSizeSettingKey;
  mobileSizeKey: FontSizeSettingKey;
  label: string;
  description: string;
}> = [
  { id: 'font_site', key: 'font_site', sizeKey: 'font_size_site', mobileSizeKey: 'font_size_site_mobile', label: 'متن صفحات عمومی', description: 'متن اصلی صفحات داخلی سایت' },
  { id: 'font_site_heading', key: 'font_site_heading', sizeKey: 'font_size_site_heading', mobileSizeKey: 'font_size_site_heading_mobile', label: 'تیترهای صفحات عمومی', description: 'عنوان‌ها و تیترهای صفحات داخلی' },
  { id: 'font_landing', key: 'font_landing', sizeKey: 'font_size_landing', mobileSizeKey: 'font_size_landing_mobile', label: 'متن صفحهٔ خانه', description: 'متن سکشن‌های صفحهٔ اصلی' },
  { id: 'font_landing_heading', key: 'font_landing_heading', sizeKey: 'font_size_landing_heading', mobileSizeKey: 'font_size_landing_heading_mobile', label: 'تیترهای صفحهٔ خانه', description: 'تیترهای سکشن‌های صفحهٔ اصلی' },
  { id: 'font_login', key: 'font_login', sizeKey: 'font_size_login', mobileSizeKey: 'font_size_login_mobile', label: 'متن ورود و ثبت‌نام', description: 'متن فرم‌ها و صفحات احراز هویت' },
  { id: 'font_login_heading', key: 'font_login_heading', sizeKey: 'font_size_login_heading', mobileSizeKey: 'font_size_login_heading_mobile', label: 'تیترهای ورود و ثبت‌نام', description: 'عنوان‌های صفحات احراز هویت' },
  { id: 'font_admin', key: 'font_admin', sizeKey: 'font_size_admin', mobileSizeKey: 'font_size_admin_mobile', label: 'متن پنل مدیریت', description: 'متن اصلی صفحه‌های مدیریتی' },
  { id: 'font_admin_heading', key: 'font_admin_heading', sizeKey: 'font_size_admin_heading', mobileSizeKey: 'font_size_admin_heading_mobile', label: 'تیترهای پنل مدیریت', description: 'عنوان‌ها و تیترهای پنل' },
  { id: 'font_navbar', key: 'font_navbar', sizeKey: 'font_size_navbar', mobileSizeKey: 'font_size_navbar_mobile', label: 'نوبار بالایی سایت', description: 'متن منوی اصلی و سربرگ' },
  { id: 'font_footer', key: 'font_footer', sizeKey: 'font_size_footer', mobileSizeKey: 'font_size_footer_mobile', label: 'فوتر سایت', description: 'متن بخش پایینی صفحات عمومی' },
  { id: 'font_sidebar_simple', key: 'font_sidebar_simple', sizeKey: 'font_size_sidebar_simple', mobileSizeKey: 'font_size_sidebar_simple_mobile', label: 'سایدبار سادهٔ پنل', description: 'حالت منوی گروهی و زیرمنوی کناری' },
  { id: 'font_sidebar_advanced', key: 'font_sidebar_advanced', sizeKey: 'font_size_sidebar_advanced', mobileSizeKey: 'font_size_sidebar_advanced_mobile', label: 'سایدبار پیشرفتهٔ پنل', description: 'حالت منوی بازشوندهٔ پنل مدیریت' },
  { id: 'card_title', sizeKey: 'font_size_card_title', mobileSizeKey: 'font_size_card_title_mobile', label: 'عنوان کارت‌ها', description: 'اندازهٔ عنوان کارت‌های چرخشی محصولات، پروژه‌ها، خدمات و مقالات' },
];

const TextField: React.FC<{
  label: string;
  value: string;
  dir?: 'rtl' | 'ltr';
  onChange: (value: string) => void;
}> = ({ label, value, dir = 'rtl', onChange }) => (
  <label className="block space-y-1">
    <span className="text-[11px] font-semibold text-(--theme-text-muted)">{label}</span>
    <input
      type="text"
      dir={dir}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)"
    />
  </label>
);

export const LoginAppearanceAdminPage: React.FC = () => {
  const { addToast, fetchBootstrap, setPreviewBranding } = useAppStore();
  const [tab, setTab] = useState<StudioTab>('login');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [loginCfg, setLoginCfg] = useState<LoginPageSettings>({ ...DEFAULT_LOGIN_SETTINGS });
  const [logosCfg, setLogosCfg] = useState<BrandLogosSettings>({ ...DEFAULT_BRAND_LOGOS });
  const [appearanceCfg, setAppearanceCfg] = useState<AppearanceSettings>({ ...DEFAULT_APPEARANCE_SETTINGS });
  const [pagesConfig, setPagesConfig] = useState<PagesConfigSettings>({ ...DEFAULT_PAGES_CONFIG });
  const [preloaderCfg, setPreloaderCfg] = useState<PreloaderSettings>({ ...DEFAULT_PRELOADER_SETTINGS });

  const [previewFlip, setPreviewFlip] = useState<'login' | 'register'>('login');
  const [selectedLogoKey, setSelectedLogoKey] = useState<LogoEditorKey | ''>('');
  const [selectedSystemPageKey, setSelectedSystemPageKey] = useState('');
  const [selectedFontSlot, setSelectedFontSlot] = useState<FontSlotId | ''>('');

  useEffect(() => {
    let active = true;
    apiRequest<{ data: SiteSettings }>('/admin/settings')
      .then((settingsRes) => {
        if (!active) return;
        const s = settingsRes.data;
        setSiteSettings(s);
        setLoginCfg({ ...DEFAULT_LOGIN_SETTINGS, ...(s.login || {}) });
        const savedLogos = { ...DEFAULT_BRAND_LOGOS, ...(s.logos || {}) };
        for (const key of Object.keys(savedLogos) as LogoPlacement[]) {
          if (savedLogos[key] === '/storage/logos/preloader.gif') {
            savedLogos[key] = '/storage/videos/logo-3d.mp4';
          }
        }
        setLogosCfg(savedLogos);
        setAppearanceCfg({ ...DEFAULT_APPEARANCE_SETTINGS, ...(s.appearance || {}) });
        setPagesConfig({ ...DEFAULT_PAGES_CONFIG, ...(s.pages_config || {}) });
        setPreloaderCfg(normalizePreloaderSettings(s.preloader));
      })
      .catch((error: unknown) => {
        if (!active) return;
        addToast('error', error instanceof Error ? error.message : 'بارگذاری تنظیمات ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      setPreviewBranding(null);
    };
  }, [addToast, setPreviewBranding]);

  // Live reactive preview into Zustand store
  useEffect(() => {
    if (loading) return;
    setPreviewBranding({
      login: loginCfg,
      logos: logosCfg,
      appearance: appearanceCfg,
      pages_config: pagesConfig,
      preloader: preloaderCfg,
    });
  }, [appearanceCfg, loading, loginCfg, logosCfg, pagesConfig, preloaderCfg, setPreviewBranding]);

  const updatePageOverride = (key: string, patch: Partial<PageOverrideEntry>) => {
    setPagesConfig((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), ...patch },
    }));
  };

  const handleSaveCurrentTab = async () => {
    if (!siteSettings) return;
    setSaving(true);
    try {
      let payload: Record<string, unknown>;
      switch (tab) {
        case 'login':
          payload = { login: loginCfg };
          break;
        case 'fonts':
          payload = { appearance: appearanceCfg };
          break;
        case 'logos':
          if (!siteSettings) throw new Error('اطلاعات تنظیمات سایت هنوز بارگذاری نشده است.');
          payload = {
            company: {
              ...siteSettings.company,
              logo_url: logosCfg.footer || siteSettings.company.logo_url,
              logo_small_url: logosCfg.navbar || siteSettings.company.logo_small_url,
            },
            media: {
              default_image_url: siteSettings.media?.default_image_url || DEFAULT_SITE_IMAGE_URL,
            },
            seo: {
              ...siteSettings.seo,
              meta_image: logosCfg.seo_share || siteSettings.seo.meta_image,
            },
            logos: logosCfg,
          };
          break;
        case 'pages':
          payload = { pages_config: pagesConfig };
          break;
        case 'preloader':
          payload = { preloader: preloaderCfg };
          break;
      }

      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      await fetchBootstrap();
      setPreviewBranding({
        login: loginCfg,
        logos: logosCfg,
        appearance: appearanceCfg,
        pages_config: pagesConfig,
        preloader: preloaderCfg,
      });
      addToast('success', `تنظیمات «${STUDIO_TAB_LABELS[tab]}» ذخیره و منتشر شد.`);
    } catch (error: unknown) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره تنظیمات با خطا مواجه شد.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetCurrentTab = () => {
    switch (tab) {
      case 'login':
        setLoginCfg({ ...DEFAULT_LOGIN_SETTINGS });
        break;
      case 'fonts':
        setAppearanceCfg({ ...DEFAULT_APPEARANCE_SETTINGS });
        break;
      case 'logos':
        setLogosCfg({ ...DEFAULT_BRAND_LOGOS });
        break;
      case 'pages':
        setPagesConfig((current) => ({
          ...DEFAULT_PAGES_CONFIG,
          home_spotlight: current.home_spotlight || DEFAULT_PAGES_CONFIG.home_spotlight,
        }));
        break;
      case 'preloader':
        setPreloaderCfg({ ...DEFAULT_PRELOADER_SETTINGS });
        break;
    }
    addToast('info', `تنظیمات تب «${STUDIO_TAB_LABELS[tab]}» به پیش‌فرض برگشت؛ برای ثبت، ذخیره همین تب را بزنید.`);
  };

  if (loading) {
    return <PagePreloader label="در حال بارگذاری استودیو ظاهر و لاگین..." />;
  }

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={Sparkles}
        eyebrow="Appearance & authentication studio"
        title="تنظیمات لاگین و تنظیمات ظاهری"
        description="مدیریت ورود و ثبت‌نام، فونت‌ها، لوگوهای ثابت و متحرک و متون صفحات سیستمی؛ تنظیم رنگ‌بندی در استودیو هویت بصری انجام می‌شود."
        actions={(
          <>
            <button
              type="button"
              onClick={handleResetCurrentTab}
              className="inline-flex items-center gap-1.5 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3.5 py-2.5 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted)"
            >
              <RotateCcw className="h-4 w-4" />
              <span>بازنشانی همین تب</span>
            </button>
            <EffectAction
              type="button"
              disabled={saving}
              onClick={handleSaveCurrentTab}
              style={{ backgroundColor: 'var(--theme-btn-bg)', color: 'var(--theme-btn-text)' }}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold shadow-md disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'در حال ذخیره...' : `ذخیره و انتشار «${STUDIO_TAB_LABELS[tab]}»`}</span>
            </EffectAction>
          </>
        )}
      />

      {/* Effect 022 Animated Tabs */}
      <div className="w-full min-w-0 pb-1">
        <AnimatedTabsEffect
          ariaLabel="تب‌های تنظیمات ظاهری"
          activeId={tab}
          onChange={(next) => setTab(next as StudioTab)}
          items={[
            { id: 'login', label: 'لاگین و ثبت‌نام', icon: <ShieldCheck className="h-4 w-4" /> },
            { id: 'fonts', label: 'فونت کل بخش‌ها', icon: <Type className="h-4 w-4" /> },
            { id: 'logos', label: 'لوگوها و فایل‌های متحرک', icon: <ImageIcon className="h-4 w-4" /> },
            { id: 'pages', label: 'صفحات سیستمی', icon: <FileText className="h-4 w-4" /> },
            { id: 'preloader', label: 'تنظیمات پریلودر', icon: <LoaderCircle className="h-4 w-4" /> },
          ]}
        />
      </div>

      {/* TAB 1: LOGIN & REGISTER */}
      {tab === 'login' && (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-7">
            {/* Texts */}
            <details className="group rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-extrabold text-(--theme-text) [&::-webkit-details-marker]:hidden">
                <span>متون صفحه ورود و احراز هویت دوعاملی (FA / EN)</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="برچسب امنیتی (فارسی)" value={loginCfg.badge_text_fa} onChange={(v) => setLoginCfg({ ...loginCfg, badge_text_fa: v })} />
                <TextField label="Badge Text (EN)" dir="ltr" value={loginCfg.badge_text_en} onChange={(v) => setLoginCfg({ ...loginCfg, badge_text_en: v })} />
                <TextField label="تیتر ورود (فارسی)" value={loginCfg.title_fa} onChange={(v) => setLoginCfg({ ...loginCfg, title_fa: v })} />
                <TextField label="Login Title (EN)" dir="ltr" value={loginCfg.title_en} onChange={(v) => setLoginCfg({ ...loginCfg, title_en: v })} />
                <TextField label="زیرتیتر ورود (فارسی)" value={loginCfg.subtitle_fa} onChange={(v) => setLoginCfg({ ...loginCfg, subtitle_fa: v })} />
                <TextField label="Login Subtitle (EN)" dir="ltr" value={loginCfg.subtitle_en} onChange={(v) => setLoginCfg({ ...loginCfg, subtitle_en: v })} />
                <TextField label="عنوان فرم 2FA (فارسی)" value={loginCfg.two_factor_title_fa} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_title_fa: v })} />
                <TextField label="2FA Title (EN)" dir="ltr" value={loginCfg.two_factor_title_en} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_title_en: v })} />
                <TextField label="راهنمای 2FA (فارسی)" value={loginCfg.two_factor_hint_fa} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_hint_fa: v })} />
                <TextField label="2FA Hint (EN)" dir="ltr" value={loginCfg.two_factor_hint_en} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_hint_en: v })} />
                <TextField label="برچسب ایمیل (فارسی)" value={loginCfg.email_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, email_label_fa: v })} />
                <TextField label="Email Label (EN)" dir="ltr" value={loginCfg.email_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, email_label_en: v })} />
                <TextField label="مثال ایمیل (فارسی)" dir="ltr" value={loginCfg.email_placeholder_fa} onChange={(v) => setLoginCfg({ ...loginCfg, email_placeholder_fa: v })} />
                <TextField label="Email Placeholder (EN)" dir="ltr" value={loginCfg.email_placeholder_en} onChange={(v) => setLoginCfg({ ...loginCfg, email_placeholder_en: v })} />
                <TextField label="برچسب رمز عبور (فارسی)" value={loginCfg.password_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, password_label_fa: v })} />
                <TextField label="Password Label (EN)" dir="ltr" value={loginCfg.password_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, password_label_en: v })} />
                <TextField label="دکمه ورود (فارسی)" value={loginCfg.submit_text_fa} onChange={(v) => setLoginCfg({ ...loginCfg, submit_text_fa: v })} />
                <TextField label="Submit Button (EN)" dir="ltr" value={loginCfg.submit_text_en} onChange={(v) => setLoginCfg({ ...loginCfg, submit_text_en: v })} />
                <TextField label="دکمه تایید 2FA (فارسی)" value={loginCfg.two_factor_submit_fa} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_submit_fa: v })} />
                <TextField label="2FA Submit (EN)" dir="ltr" value={loginCfg.two_factor_submit_en} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_submit_en: v })} />
                <TextField label="لینک ثبت‌نام جدید (فارسی)" value={loginCfg.register_cta_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_cta_fa: v })} />
                <TextField label="Register Link (EN)" dir="ltr" value={loginCfg.register_cta_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_cta_en: v })} />
                <TextField label="بازگشت به سایت (فارسی)" value={loginCfg.back_home_fa} onChange={(v) => setLoginCfg({ ...loginCfg, back_home_fa: v })} />
                <TextField label="Back to Site (EN)" dir="ltr" value={loginCfg.back_home_en} onChange={(v) => setLoginCfg({ ...loginCfg, back_home_en: v })} />
              </div>
              </div>
            </details>

            {/* Register Texts */}
            <details className="group rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-extrabold text-(--theme-text) [&::-webkit-details-marker]:hidden">
                <span>متون فرم ثبت‌نام (کارت چرخشی پشتی / Register)</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="تیتر ثبت‌نام (فارسی)" value={loginCfg.register_title_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_title_fa: v })} />
                <TextField label="Register Title (EN)" dir="ltr" value={loginCfg.register_title_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_title_en: v })} />
                <TextField label="زیرتیتر ثبت‌نام (فارسی)" value={loginCfg.register_subtitle_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_subtitle_fa: v })} />
                <TextField label="Register Subtitle (EN)" dir="ltr" value={loginCfg.register_subtitle_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_subtitle_en: v })} />
                <TextField label="برچسب نام و نام خانوادگی" value={loginCfg.register_name_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_name_label_fa: v })} />
                <TextField label="Full Name Label (EN)" dir="ltr" value={loginCfg.register_name_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_name_label_en: v })} />
                <TextField label="برچسب شماره تماس" value={loginCfg.register_phone_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_phone_label_fa: v })} />
                <TextField label="Phone Label (EN)" dir="ltr" value={loginCfg.register_phone_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_phone_label_en: v })} />
                <TextField label="دکمه ثبت‌نام (فارسی)" value={loginCfg.register_submit_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_submit_fa: v })} />
                <TextField label="Register Submit (EN)" dir="ltr" value={loginCfg.register_submit_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_submit_en: v })} />
                <TextField label="لینک بازگشت به ورود (فارسی)" value={loginCfg.login_cta_fa} onChange={(v) => setLoginCfg({ ...loginCfg, login_cta_fa: v })} />
                <TextField label="Sign In Link (EN)" dir="ltr" value={loginCfg.login_cta_en} onChange={(v) => setLoginCfg({ ...loginCfg, login_cta_en: v })} />
              </div>
              </div>
            </details>

            {/* Icons & Visual Colors & Effect Toggles */}
            <details className="group rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-extrabold text-(--theme-text) [&::-webkit-details-marker]:hidden">
                <span>آیکون‌های لاگین، رنگ‌بندی اختصاصی و افکت‌ها</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <IconPicker label="آیکون برچسب امنیتی" value={loginCfg.badge_icon} onChange={(v) => setLoginCfg({ ...loginCfg, badge_icon: v })} />
                <IconPicker label="آیکون ایمیل" value={loginCfg.email_icon} onChange={(v) => setLoginCfg({ ...loginCfg, email_icon: v })} />
                <IconPicker label="آیکون رمز عبور" value={loginCfg.password_icon} onChange={(v) => setLoginCfg({ ...loginCfg, password_icon: v })} />
                <IconPicker label="آیکون دکمه ورود" value={loginCfg.submit_icon} onChange={(v) => setLoginCfg({ ...loginCfg, submit_icon: v })} />
                <IconPicker label="آیکون ثبت‌نام" value={loginCfg.register_icon} onChange={(v) => setLoginCfg({ ...loginCfg, register_icon: v })} />
                <IconPicker label="آیکون 2FA" value={loginCfg.two_factor_icon} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_icon: v })} />
                <IconPicker label="آیکون کپچا" value={loginCfg.captcha_icon} onChange={(v) => setLoginCfg({ ...loginCfg, captcha_icon: v })} />
                <IconPicker label="آیکون بازگشت" value={loginCfg.back_icon} onChange={(v) => setLoginCfg({ ...loginCfg, back_icon: v })} />
              </div>

              <div className="mt-5 grid gap-3 border-t border-(--theme-border) pt-4 sm:grid-cols-5">
                {(
                  [
                    ['backdrop_color', 'پس‌زمینه کل صفحه'],
                    ['card_bg_color', 'پس‌زمینه کارت شیشه‌ای'],
                    ['accent_color', 'رنگ دکمه و تاکید'],
                    ['text_color', 'رنگ متون'],
                    ['input_bg_color', 'پس‌زمینه ورودی‌ها'],
                  ] as const
                ).map(([key, lbl]) => (
                  <label key={key} className="space-y-1 text-xs">
                    <span className="block font-medium text-(--theme-text-muted)">{lbl}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={loginCfg[key].startsWith('#') ? loginCfg[key] : '#0f172a'}
                        onChange={(e) => setLoginCfg({ ...loginCfg, [key]: e.target.value })}
                        className="h-8 w-8 cursor-pointer rounded border border-(--theme-input-border) bg-(--theme-input-bg) p-0.5"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={loginCfg[key]}
                        onChange={(e) => setLoginCfg({ ...loginCfg, [key]: e.target.value })}
                        className="min-w-0 flex-1 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2 py-1.5 font-mono text-[11px] text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                      />
                    </div>
                  </label>
                ))}
              </div>

              <div className="mt-4 grid gap-3 border-t border-(--theme-border) pt-4 sm:grid-cols-2">
                {(
                  [
                    ['enable_3d_flip', 'چرخش سه‌بعدی ورود / ثبت‌نام (Effect 083)'],
                    ['show_decorative_cube', 'مکعب شیشه‌ای سه‌بعدی (Effect 028)'],
                    ['enable_particles', 'ذرات تعاملی شبکه (Effect 051)'],
                    ['enable_bg_slideshow', 'اسلایدشو نرم پس‌زمینه (Effect 041)'],
                  ] as const
                ).map(([key, lbl]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 text-xs font-semibold text-(--theme-text)">
                    <input
                      type="checkbox"
                      checked={Boolean(loginCfg[key])}
                      onChange={(e) => setLoginCfg({ ...loginCfg, [key]: e.target.checked })}
                      className="h-4 w-4 accent-(--theme-primary)"
                    />
                    <span>{lbl}</span>
                  </label>
                ))}
              </div>
              </div>
            </details>
          </div>

          {/* Live Preview Column */}
          <div className="space-y-4 xl:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-(--theme-text)">پیش‌نمایش زنده فرم لاگین و ثبت‌نام</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewFlip('login')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${previewFlip === 'login' ? 'bg-(--theme-primary) text-(--theme-primary-foreground)' : 'bg-(--theme-surface-muted) text-(--theme-text)'}`}
                  >
                    نمای ورود
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFlip('register')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${previewFlip === 'register' ? 'bg-(--theme-primary) text-(--theme-primary-foreground)' : 'bg-(--theme-surface-muted) text-(--theme-text)'}`}
                  >
                    نمای ثبت‌نام
                  </button>
                </div>
              </div>

              <div
                className="relative overflow-hidden rounded-2xl p-5"
                style={{
                  backgroundColor: loginCfg.backdrop_color,
                  color: loginCfg.text_color,
                  fontFamily: FONT_CSS_MAP[appearanceCfg.font_login],
                }}
              >
                <div
                  className="rounded-2xl border border-white/15 p-5 shadow-2xl backdrop-blur-xl"
                  style={{ backgroundColor: loginCfg.card_bg_color }}
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 overflow-hidden rounded-xl bg-white p-1">
                        <BrandLogo
                          placement={previewFlip === 'login' ? 'login' : 'register'}
                          overrideUrl={previewFlip === 'login' ? logosCfg.login : logosCfg.register}
                          className="h-full w-full"
                        />
                      </div>
                      <span className="text-xs font-extrabold">پارس پولاد آقایی</span>
                    </div>
                    {loginCfg.show_decorative_cube && (
                      <DecorativeCube size="sm" className="h-9 w-9 rounded-lg border border-white/10 bg-white/5" />
                    )}
                  </div>

                  {previewFlip === 'login' ? (
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px]">
                        <DynamicLucideIcon name={loginCfg.badge_icon} className="h-3 w-3" />
                        <span>{loginCfg.badge_text_fa}</span>
                      </div>
                      <h3 style={{ fontFamily: FONT_CSS_MAP[appearanceCfg.font_login_heading] }} className="text-base font-extrabold">
                        <EffectText inverse>{loginCfg.title_fa}</EffectText>
                      </h3>
                      <p className="text-[11px] opacity-75">{loginCfg.subtitle_fa}</p>

                      <div className="space-y-2 pt-1 text-[11px]">
                        <div className="flex items-center gap-1.5 opacity-85">
                          <DynamicLucideIcon name={loginCfg.email_icon} className="h-3.5 w-3.5" />
                          <span>{loginCfg.email_label_fa}</span>
                        </div>
                        <div className="rounded-lg border border-white/15 px-3 py-2 text-[11px] opacity-60" style={{ backgroundColor: loginCfg.input_bg_color }}>
                          {loginCfg.email_placeholder_fa}
                        </div>
                        <div className="flex items-center gap-1.5 opacity-85">
                          <DynamicLucideIcon name={loginCfg.password_icon} className="h-3.5 w-3.5" />
                          <span>{loginCfg.password_label_fa}</span>
                        </div>
                        <div className="rounded-lg border border-white/15 px-3 py-2 text-[11px] opacity-60" style={{ backgroundColor: loginCfg.input_bg_color }}>
                          ••••••••
                        </div>
                      </div>

                      <div
                        className="mt-3 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold"
                        style={{
                          backgroundColor: loginCfg.accent_color,
                          color: pickReadableForeground(loginCfg.accent_color, '#0f172a', 4.5),
                        }}
                      >
                        <DynamicLucideIcon name={loginCfg.submit_icon} className="h-3.5 w-3.5" />
                        <span>{loginCfg.submit_text_fa}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 text-[10px] opacity-75">
                        <span className="inline-flex items-center gap-1">
                          <DynamicLucideIcon name={loginCfg.register_icon} className="h-3 w-3" />
                          {loginCfg.register_cta_fa}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <DynamicLucideIcon name={loginCfg.back_icon} className="h-3 w-3" />
                          {loginCfg.back_home_fa}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <h3 style={{ fontFamily: FONT_CSS_MAP[appearanceCfg.font_login_heading] }} className="text-base font-extrabold">
                        {loginCfg.register_title_fa}
                      </h3>
                      <p className="text-[11px] opacity-75">{loginCfg.register_subtitle_fa}</p>
                      <div className="space-y-2 text-[11px]">
                        <div>{loginCfg.register_name_label_fa}</div>
                        <div className="h-8 rounded-lg border border-white/15" style={{ backgroundColor: loginCfg.input_bg_color }} />
                        <div>{loginCfg.email_label_fa}</div>
                        <div className="h-8 rounded-lg border border-white/15" style={{ backgroundColor: loginCfg.input_bg_color }} />
                        <div>{loginCfg.register_phone_label_fa}</div>
                        <div className="h-8 rounded-lg border border-white/15" style={{ backgroundColor: loginCfg.input_bg_color }} />
                      </div>
                      <div
                        className="mt-3 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold"
                        style={{
                          backgroundColor: loginCfg.accent_color,
                          color: pickReadableForeground(loginCfg.accent_color, '#0f172a', 4.5),
                        }}
                      >
                        <DynamicLucideIcon name={loginCfg.register_icon} className="h-3.5 w-3.5" />
                        <span>{loginCfg.register_submit_fa}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FONTS */}
      {tab === 'fonts' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Type className="h-5 w-5 text-(--theme-primary-ink)" />
                <div>
                  <h2 className="text-base font-extrabold text-(--theme-text)">تنظیم فونت و اندازهٔ بخش‌های برنامه</h2>
                  <p className="text-xs text-(--theme-text-muted)">بخش موردنظر را انتخاب کنید؛ هر تنظیم جداگانه ذخیره و در همان بخش اعمال می‌شود.</p>
                </div>
              </div>
            </div>

            <SearchableSelect
              label="انتخاب بخش برای تنظیم"
              value={selectedFontSlot}
              onChange={(value) => setSelectedFontSlot(value as FontSlotId | '')}
              options={FONT_SLOTS.map((slot) => ({
                value: slot.id,
                label: slot.label,
                sublabel: slot.description,
              }))}
              placeholder="بدون انتخاب"
              allowClear
              compact
              className="max-w-2xl"
            />

            {FONT_SLOTS.filter((slot) => slot.id === selectedFontSlot).map((slot) => {
              const fontKey = slot.key;
              const fontMeta = fontKey
                ? BUNDLED_FONTS.find((font) => font.key === appearanceCfg[fontKey]) || BUNDLED_FONTS[0]
                : null;
              const fontSize = appearanceCfg[slot.sizeKey];
              const mobileSizeKey = slot.mobileSizeKey;
              const mobileFontSize = appearanceCfg[mobileSizeKey];
              return (
                <div key={slot.id} className="mt-4 space-y-4 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
                  <div className="grid gap-4 lg:grid-cols-2">
                    {fontKey && (
                      <SearchableSelect
                        label={`خانوادهٔ فونت · ${slot.label}`}
                        value={appearanceCfg[fontKey]}
                        onChange={(value) => {
                          setAppearanceCfg({ ...appearanceCfg, [fontKey]: value as FontFamilyKey });
                        }}
                        options={BUNDLED_FONTS.map((font) => ({
                          value: font.key,
                          label: font.label_fa,
                          style: { fontFamily: FONT_CSS_MAP[font.key] },
                        }))}
                        compact
                      />
                    )}
                    <label className="block space-y-2">
                      <span className="flex items-center justify-between text-[11px] font-semibold text-(--theme-text-muted)">
                        <span>اندازهٔ متن · دسکتاپ</span>
                        <output className="font-bold text-(--theme-text)">{fontSize}px</output>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        step={1}
                        value={fontSize}
                        aria-label={`اندازهٔ فونت · ${slot.label} · دسکتاپ`}
                        onChange={(event) => setAppearanceCfg({
                          ...appearanceCfg,
                          [slot.sizeKey]: Number(event.target.value),
                        })}
                        className="w-full accent-(--theme-primary)"
                      />
                      <span className="flex justify-between text-[10px] text-(--theme-text-muted)">
                        <span>۱۰px</span>
                        <span>۴۸px</span>
                      </span>
                    </label>
                    <label className="block space-y-2">
                      <span className="flex items-center justify-between text-[11px] font-semibold text-(--theme-text-muted)">
                        <span>اندازهٔ متن · موبایل</span>
                        <output className="font-bold text-(--theme-text)">{mobileFontSize}px</output>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        step={1}
                        value={mobileFontSize}
                        aria-label={`اندازهٔ فونت موبایل · ${slot.label}`}
                        onChange={(event) => setAppearanceCfg({
                          ...appearanceCfg,
                          [mobileSizeKey]: Number(event.target.value),
                        })}
                        className="w-full accent-(--theme-primary)"
                      />
                      <span className="flex justify-between text-[10px] text-(--theme-text-muted)">
                        <span>۱۰px</span>
                        <span>۴۸px</span>
                      </span>
                    </label>
                  </div>
                  <p
                    className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-3 text-(--theme-text)"
                    style={{
                      fontFamily: fontMeta ? FONT_CSS_MAP[fontMeta.key] : 'var(--font-heading)',
                      fontSize: `${fontSize}px`,
                    }}
                  >
                    {fontMeta?.sample || 'عنوان کارت‌ها'} — ۱۲۳۴۵۶۷۸۹۰
                  </p>
                </div>
              );
            })}
          </section>

        </div>
      )}

      {/* TAB 3: BRAND LOGOS & ANIMATED FILES */}
      {tab === 'logos' && (
        <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <SearchableSelect
            label="انتخاب نوع لوگو یا فایل متحرک برای ویرایش"
            value={selectedLogoKey}
            onChange={(value) => setSelectedLogoKey(value as LogoEditorKey | '')}
            options={LOGO_FIELDS.map((field) => ({ value: field.key, label: field.label }))}
            placeholder="بدون انتخاب"
            allowClear
            compact
            className="max-w-xl"
          />
          {LOGO_FIELDS.filter((field) => field.key === selectedLogoKey).map((field) => (
            <div key={field.key} className="space-y-2 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              {field.key === 'default_image' ? (
                <MediaUrlField
                  label={field.label}
                  value={siteSettings?.media?.default_image_url || DEFAULT_SITE_IMAGE_URL}
                  onChange={(url) => {
                    setSiteSettings((current) => current ? {
                      ...current,
                      media: { ...current.media, default_image_url: url },
                    } : current);
                  }}
                  folder="default-images"
                  placeholder={DEFAULT_SITE_IMAGE_URL}
                  hint={field.hint}
                />
              ) : (
                <MediaUrlField
                  label={field.label}
                  value={logosCfg[field.key]}
                  onChange={(url) => setLogosCfg({ ...logosCfg, [field.key]: url })}
                  folder="logos"
                  showAnimatedPresets
                  hint={field.hint}
                />
              )}
              {field.key === 'preloader' && logosCfg.preloader && logosCfg.preloader !== logosCfg.admin_sidebar && (
                <button
                  type="button"
                  onClick={() => setLogosCfg({ ...logosCfg, admin_sidebar: logosCfg.preloader })}
                  className="rounded-lg border border-(--theme-primary-ink)/30 px-3 py-2 text-[11px] font-semibold text-(--theme-primary-ink) hover:bg-(--theme-primary)/8"
                >
                  استفاده از این لوگو در سایدبار هم
                </button>
              )}
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveCurrentTab}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) transition-colors hover:bg-(--theme-btn-hover) disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'در حال ذخیره...' : 'ذخیره و انتشار لوگوها'}
            </button>
          </div>
        </section>
      )}

      {/* TAB 4: ALL PAGES LOGOS & TEXTS */}
      {tab === 'pages' && (
        <div className="space-y-6">
          {/* System Pages */}
          <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
            <h2 className="mb-4 text-base font-extrabold text-(--theme-text)">متون و لوگوی صفحات سیستمی</h2>
            <div className="space-y-4">
              <SearchableSelect
                label="انتخاب صفحه برای ویرایش"
                value={selectedSystemPageKey}
                onChange={setSelectedSystemPageKey}
                options={SYSTEM_PAGE_CARDS.map((card) => ({ value: card.key, label: card.label }))}
                placeholder="بدون انتخاب"
                allowClear
                compact
                className="max-w-xl"
              />
              {SYSTEM_PAGE_CARDS.filter((card) => card.key === selectedSystemPageKey).map((card) => {
                const entry = pagesConfig[card.key] || {};
                return (
                  <div key={card.key} className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold text-(--theme-primary-ink)">{card.label}</h3>
                      <span className="font-mono text-[10px] text-(--theme-text-muted)">{card.key}</span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <TextField label="تیتر (فارسی)" value={entry.title_fa || ''} onChange={(v) => updatePageOverride(card.key, { title_fa: v })} />
                      <TextField label="Title (EN)" dir="ltr" value={entry.title_en || ''} onChange={(v) => updatePageOverride(card.key, { title_en: v })} />
                      <TextField label="توضیحات (فارسی)" value={entry.subtitle_fa || ''} onChange={(v) => updatePageOverride(card.key, { subtitle_fa: v })} />
                      <TextField label="Subtitle (EN)" dir="ltr" value={entry.subtitle_en || ''} onChange={(v) => updatePageOverride(card.key, { subtitle_en: v })} />
                      {card.hasBadge && (
                        <>
                          <TextField label="نشان (Badge FA)" value={entry.badge_fa || ''} onChange={(v) => updatePageOverride(card.key, { badge_fa: v })} />
                          <TextField label="Badge (EN)" dir="ltr" value={entry.badge_en || ''} onChange={(v) => updatePageOverride(card.key, { badge_en: v })} />
                        </>
                      )}
                      {card.hasCta && (
                        <>
                          <TextField label="متن دکمه (فارسی)" value={entry.cta_fa || ''} onChange={(v) => updatePageOverride(card.key, { cta_fa: v })} />
                          <TextField label="Button Label (EN)" dir="ltr" value={entry.cta_en || ''} onChange={(v) => updatePageOverride(card.key, { cta_en: v })} />
                        </>
                      )}
                    </div>
                    <MediaUrlField
                      label="لوگو / تصویر این صفحه"
                      value={entry.logo_url || ''}
                      onChange={(url) => updatePageOverride(card.key, { logo_url: url })}
                      showAnimatedPresets
                    />
                  </div>
                );
              })}
            </div>
          </section>

        </div>
      )}
      {tab === 'preloader' && (
        <PreloaderSettingsEditor settings={preloaderCfg} onChange={setPreloaderCfg} />
      )}
    </div>
  );
};
