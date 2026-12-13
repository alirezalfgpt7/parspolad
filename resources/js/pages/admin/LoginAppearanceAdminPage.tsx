import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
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
const STUDIO_TAB_LABELS_EN: Record<StudioTab, string> = {
  login: 'Login and registration',
  fonts: 'Fonts',
  logos: 'Logos',
  pages: 'System pages',
  preloader: 'Preloader',
};

const SYSTEM_PAGE_CARDS: Array<{ key: string; label: string; hasBadge?: boolean; hasCta?: boolean }> = [
  { key: 'maintenance', label: 'صفحه حالت تعمیرات فنی' },
  { key: 'error_404', label: 'صفحه خطای ۴۰۴ (یافت نشد)', hasCta: true },
  { key: 'error_403', label: 'صفحه خطای ۴۰۳ (عدم دسترسی)', hasCta: true },
  { key: 'error_500', label: 'صفحه خطای ۵۰۰ (سرور)', hasCta: true },
];
const SYSTEM_PAGE_LABELS_EN: Record<string, string> = {
  maintenance: 'Maintenance page',
  error_404: '404 error page (not found)',
  error_403: '403 error page (access denied)',
  error_500: '500 error page (server error)',
};

type LogoEditorKey = LogoPlacement | 'default_image';

const LOGO_FIELDS: Array<{ key: LogoEditorKey; label: string; hint: string }> = [
  { key: 'navbar', label: 'لوگوی نوبار بالایی (Navbar)', hint: 'نمایش در هدر تمام صفحات عمومی (پشتیبانی از PNG/GIF/MP4)' },
  { key: 'footer', label: 'لوگوی فوتر سایت (Footer)', hint: 'نمایش در ستون معرفی فوتر پایین سایت' },
  { key: 'admin_sidebar', label: 'لوگوی سایدبار پنل مدیریت', hint: 'فقط آرم بالای سایدبار را تغییر می‌دهد؛ تنظیم پیش‌بارگذاری مستقل است.' },
  { key: 'login', label: 'لوگوی صفحه ورود (Login)', hint: 'روی کارت ورود نمایش داده می‌شود' },
  { key: 'register', label: 'لوگوی صفحه ثبت‌نام (Register)', hint: 'روی کارت پشتی (چرخشی سه‌بعدی) یا صفحه ثبت‌نام' },
  { key: 'preloader', label: 'آرم / انیمیشن پیش‌بارگذاری (Preloader)', hint: 'فقط برای صفحه پیش‌بارگذاری است و لوگوی سایدبار را تغییر نمی‌دهد.' },
  { key: 'mega_menu', label: 'تصویر پیش‌فرض پیش‌نمایش مگا منو', hint: 'وقتی برای زیرمنوی مگا منو تصویر جداگانه‌ای انتخاب نشده باشد، این تصویر نمایش داده می‌شود.' },
  { key: 'about', label: 'آرم متحرک صفحه «درباره ما»', hint: 'نمایش در هدر صفحه درباره ما (مثلاً logo-3d.mp4)' },
  { key: 'favicon', label: 'آیکون تب مرورگر (Favicon)', hint: 'فقط آیکون تب مرورگر؛ آیکون‌های نصب PWA در گزینه‌های جداگانه تنظیم می‌شوند.' },
  { key: 'pwa_icon_192', label: 'آیکون نصب PWA (۱۹۲×۱۹۲)', hint: 'PNG مربعی با اندازهٔ ۱۹۲×۱۹۲؛ برای نصب و صفحهٔ اصلی اندروید.' },
  { key: 'pwa_icon_512', label: 'آیکون نصب PWA (۵۱۲×۵۱۲)', hint: 'PNG مربعی با اندازهٔ ۵۱۲×۵۱۲؛ آیکون اصلی برنامهٔ نصب‌شده.' },
  { key: 'pwa_icon_maskable_512', label: 'آیکون maskable برنامه (۵۱۲×۵۱۲)', hint: 'PNG مربعی ۵۱۲×۵۱۲ با لوگو در محدودهٔ امن مرکزی، تا برش شکل آیکون آن را نپوشاند.' },
  { key: 'seo_share', label: 'تصویر اشتراک‌گذاری (SEO / OpenGraph)', hint: 'تصویر پیش‌فرض در تلگرام، لینکدین و موتورهای جستجو (PNG/JPG)' },
  { key: 'default_image', label: 'تصویر پیش‌فرض محتوای بدون تصویر', hint: 'این تصویر جایگزین محتوای فاقد تصویر در تمام صفحات عمومی و مدیریتی است.' },
];
const LOGO_FIELD_COPY_EN: Record<LogoEditorKey, { label: string; hint: string }> = {
  navbar: { label: 'Top navbar logo', hint: 'Shown in the header on all public pages. PNG, GIF, and MP4 are supported.' },
  footer: { label: 'Site footer logo', hint: 'Shown in the footer introduction column.' },
  admin_sidebar: { label: 'Admin sidebar logo', hint: 'Changes only the logo at the top of the sidebar; the preloader is configured separately.' },
  login: { label: 'Login page logo', hint: 'Shown on the login card.' },
  register: { label: 'Registration page logo', hint: 'Shown on the back of the 3D flip card or the registration page.' },
  preloader: { label: 'Preloader logo / animation', hint: 'Used only by the preloader and does not change the sidebar logo.' },
  mega_menu: { label: 'Default mega-menu preview image', hint: 'Shown when a mega-menu submenu does not have its own image.' },
  about: { label: 'Animated About page logo', hint: 'Shown in the About page header (for example, logo-3d.mp4).' },
  favicon: { label: 'Browser tab icon (favicon)', hint: 'Changes only the browser tab icon; installed PWA icons have separate settings.' },
  pwa_icon_192: { label: 'PWA install icon (192×192)', hint: 'Square 192×192 PNG for Android installation and home screen.' },
  pwa_icon_512: { label: 'PWA install icon (512×512)', hint: 'Square 512×512 PNG used as the main installed app icon.' },
  pwa_icon_maskable_512: { label: 'Maskable app icon (512×512)', hint: 'Square 512×512 PNG with the logo inside the central safe area.' },
  seo_share: { label: 'Social sharing image (SEO / Open Graph)', hint: 'Default image for messaging apps, LinkedIn, and search engines (PNG/JPG).' },
  default_image: { label: 'Default image for content without an image', hint: 'Used for content without an image across public and admin pages.' },
};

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
const FONT_SLOT_COPY_EN: Record<FontSlotId, { label: string; description: string }> = {
  font_site: { label: 'Public page body text', description: 'Main text on internal public pages' },
  font_site_heading: { label: 'Public page headings', description: 'Titles and headings on internal pages' },
  font_landing: { label: 'Home page body text', description: 'Text in home page sections' },
  font_landing_heading: { label: 'Home page headings', description: 'Headings in home page sections' },
  font_login: { label: 'Login and registration text', description: 'Authentication forms and pages' },
  font_login_heading: { label: 'Login and registration headings', description: 'Titles on authentication pages' },
  font_admin: { label: 'Admin panel text', description: 'Main text on admin pages' },
  font_admin_heading: { label: 'Admin panel headings', description: 'Admin page titles and headings' },
  font_navbar: { label: 'Site top navigation', description: 'Main menu and header text' },
  font_footer: { label: 'Site footer', description: 'Text at the bottom of public pages' },
  font_sidebar_simple: { label: 'Simple admin sidebar', description: 'Grouped menu and side submenu' },
  font_sidebar_advanced: { label: 'Advanced admin sidebar', description: 'Expandable admin menu' },
  card_title: { label: 'Card titles', description: 'Titles on product, project, service, and article cards' },
};

const getStudioTabLabel = (tab: StudioTab, isEnglish: boolean) =>
  isEnglish ? STUDIO_TAB_LABELS_EN[tab] : STUDIO_TAB_LABELS[tab];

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

type TextAlignment = 'left' | 'center' | 'right';

const getFlexAlignment = (alignment: TextAlignment, language: 'fa' | 'en') => alignment === 'center'
  ? 'center'
  : (alignment === 'right') === (language === 'fa') ? 'flex-start' : 'flex-end';

const TextAlignmentControl: React.FC<{
  label: string;
  value: TextAlignment;
  language: 'fa' | 'en';
  onChange: (value: TextAlignment) => void;
}> = ({ label, value, language, onChange }) => {
  const options = [
    { value: 'right', icon: <AlignRight className="h-3.5 w-3.5" />, fa: 'راست‌چین', en: 'Align right' },
    { value: 'center', icon: <AlignCenter className="h-3.5 w-3.5" />, fa: 'وسط‌چین', en: 'Align center' },
    { value: 'left', icon: <AlignLeft className="h-3.5 w-3.5" />, fa: 'چپ‌چین', en: 'Align left' },
  ] as const;

  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-(--theme-border) bg-(--theme-surface-muted) p-0.5"
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const optionLabel = language === 'fa' ? option.fa : option.en;
        return (
          <button
            key={option.value}
            type="button"
            aria-label={`${label}: ${optionLabel}`}
            aria-pressed={value === option.value}
            title={optionLabel}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              value === option.value
                ? 'bg-(--theme-primary) text-(--theme-primary-foreground)'
                : 'text-(--theme-text-muted) hover:bg-(--theme-surface) hover:text-(--theme-text)'
            }`}
          >
            {option.icon}
          </button>
        );
      })}
    </div>
  );
};

const AlignedTextField: React.FC<{
  label: string;
  value: string;
  alignment: TextAlignment;
  alignmentLabel: string;
  language: 'fa' | 'en';
  onChange: (value: string) => void;
  onAlignmentChange: (value: TextAlignment) => void;
}> = ({ label, value, alignment, alignmentLabel, language, onChange, onAlignmentChange }) => (
  <div className="flex min-w-0 items-end gap-2">
    <div className="min-w-0 flex-1">
      <TextField label={label} value={value} onChange={onChange} />
    </div>
    <TextAlignmentControl
      label={alignmentLabel}
      value={alignment}
      language={language}
      onChange={onAlignmentChange}
    />
  </div>
);

export const LoginAppearanceAdminPage: React.FC = () => {
  const { addToast, fetchBootstrap, setPreviewBranding, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (fa: string, en: string) => isEnglish ? en : fa;
  const localizedValue = (fa?: string | null, en?: string | null) => (isEnglish ? en || fa : fa) || '';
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
  const badgeText = localizedValue(loginCfg.badge_text_fa, loginCfg.badge_text_en).trim();

  useEffect(() => {
    let active = true;
    apiRequest<{ data: SiteSettings }>('/admin/settings')
      .then((settingsRes) => {
        if (!active) return;
        const s = settingsRes.data;
        setSiteSettings(s);
        const legacyAlignment = s.login?.brand_text_alignment ?? 'right';
        setLoginCfg({
          ...DEFAULT_LOGIN_SETTINGS,
          ...(s.login || {}),
          badge_text_fa: s.login?.badge_text_fa === null
            ? ''
            : s.login?.badge_text_fa ?? DEFAULT_LOGIN_SETTINGS.badge_text_fa,
          badge_text_en: s.login?.badge_text_en === null
            ? ''
            : s.login?.badge_text_en ?? DEFAULT_LOGIN_SETTINGS.badge_text_en,
          brand_slogan_fa: Object.prototype.hasOwnProperty.call(s.login ?? {}, 'brand_slogan_fa')
            ? s.login?.brand_slogan_fa ?? ''
            : s.company?.slogan_fa ?? '',
          brand_slogan_en: Object.prototype.hasOwnProperty.call(s.login ?? {}, 'brand_slogan_en')
            ? s.login?.brand_slogan_en ?? ''
            : s.company?.slogan_en ?? '',
          brand_slogan_alignment: s.login?.brand_slogan_alignment ?? legacyAlignment,
          brand_logo_position: s.login?.brand_logo_position ?? DEFAULT_LOGIN_SETTINGS.brand_logo_position,
          brand_logo_alignment: s.login?.brand_logo_alignment ?? legacyAlignment,
          badge_text_alignment: s.login?.badge_text_alignment ?? legacyAlignment,
          title_alignment: s.login?.title_alignment ?? legacyAlignment,
          subtitle_alignment: s.login?.subtitle_alignment ?? legacyAlignment,
        });
        const savedLogos = { ...DEFAULT_BRAND_LOGOS, ...(s.logos || {}) };
        for (const key of Object.keys(savedLogos) as LogoPlacement[]) {
          if (key !== 'mega_menu' && savedLogos[key] === '/storage/logos/preloader.gif') {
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
        addToast('error', error instanceof Error ? error.message : text('بارگذاری تنظیمات ناموفق بود.', 'Failed to load settings.'));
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
          if (!siteSettings) throw new Error(text('اطلاعات تنظیمات سایت هنوز بارگذاری نشده است.', 'Site settings have not loaded yet.'));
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
      addToast('success', text(`تنظیمات «${STUDIO_TAB_LABELS[tab]}» ذخیره و منتشر شد.`, `${getStudioTabLabel(tab, true)} settings saved and published.`));
    } catch (error: unknown) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره تنظیمات با خطا مواجه شد.', 'Failed to save settings.'));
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
    addToast('info', text(
      `تنظیمات تب «${STUDIO_TAB_LABELS[tab]}» به پیش‌فرض برگشت؛ برای ثبت، ذخیره همین تب را بزنید.`,
      `${getStudioTabLabel(tab, true)} settings have been reset. Save this tab to apply the defaults.`,
    ));
  };

  if (loading) {
    return <PagePreloader label={text('در حال بارگذاری استودیو ظاهر و لاگین...', 'Loading appearance and login studio...')} />;
  }

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        icon={Sparkles}
        eyebrow="Appearance & authentication studio"
        title={text('تنظیمات لاگین و تنظیمات ظاهری', 'Login and appearance settings')}
        description={text('مدیریت ورود و ثبت‌نام، فونت‌ها، لوگوهای ثابت و متحرک و متون صفحات سیستمی؛ تنظیم رنگ‌بندی در استودیو هویت بصری انجام می‌شود.', 'Manage login and registration, fonts, static and animated logos, and system page text. Configure colors in the visual identity studio.')}
        actions={(
          <>
            <button
              type="button"
              onClick={handleResetCurrentTab}
              className="inline-flex items-center gap-1.5 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3.5 py-2.5 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted)"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{text('بازنشانی همین تب', 'Reset this tab')}</span>
            </button>
            <EffectAction
              type="button"
              disabled={saving}
              onClick={handleSaveCurrentTab}
              style={{ backgroundColor: 'var(--theme-btn-bg)', color: 'var(--theme-btn-text)' }}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold shadow-md disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? text('در حال ذخیره...', 'Saving...') : `${text('ذخیره و انتشار', 'Save and publish')} «${getStudioTabLabel(tab, isEnglish)}»`}</span>
            </EffectAction>
          </>
        )}
      />

      {/* Effect 022 Animated Tabs */}
      <div className="w-full min-w-0 pb-1">
        <AnimatedTabsEffect
          ariaLabel={text('تب‌های تنظیمات ظاهری', 'Appearance settings tabs')}
          activeId={tab}
          onChange={(next) => setTab(next as StudioTab)}
          items={[
            { id: 'login', label: getStudioTabLabel('login', isEnglish), icon: <ShieldCheck className="h-4 w-4" /> },
            { id: 'fonts', label: text('فونت کل بخش‌ها', 'Fonts for all sections'), icon: <Type className="h-4 w-4" /> },
            { id: 'logos', label: text('لوگوها و فایل‌های متحرک', 'Logos and animated media'), icon: <ImageIcon className="h-4 w-4" /> },
            { id: 'pages', label: getStudioTabLabel('pages', isEnglish), icon: <FileText className="h-4 w-4" /> },
            { id: 'preloader', label: text('تنظیمات پریلودر', 'Preloader settings'), icon: <LoaderCircle className="h-4 w-4" /> },
          ]}
        />
      </div>

      {/* TAB 1: LOGIN & REGISTER */}
      {tab === 'login' && (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-7">
            <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
              <div>
                <h2 className="text-sm font-extrabold text-(--theme-text)">
                  {text('متن معرفی سربرگ صفحه ورود', 'Login page brand text')}
                </h2>
                <p className="mt-1 text-xs text-(--theme-text-muted)">
                  {text('تراز هر نوشته مستقل است؛ اگر متن معرفی خالی باشد، نمایش داده نمی‌شود.', 'Each text has its own alignment. An empty brand text is hidden.')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <AlignedTextField
                  label={text('متن معرفی فارسی', 'Brand text (Persian)')}
                  value={loginCfg.brand_slogan_fa ?? ''}
                  alignment={loginCfg.brand_slogan_alignment}
                  alignmentLabel={text('تراز متن معرفی فارسی', 'Persian brand text alignment')}
                  language={language}
                  onChange={(value) => setLoginCfg({ ...loginCfg, brand_slogan_fa: value })}
                  onAlignmentChange={(value) => setLoginCfg({ ...loginCfg, brand_slogan_alignment: value })}
                />
                <TextField
                  label="Brand Text (EN)"
                  dir="ltr"
                  value={loginCfg.brand_slogan_en ?? ''}
                  onChange={(value) => setLoginCfg({ ...loginCfg, brand_slogan_en: value })}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-(--theme-text)">
                  {text('جایگاه لوگو', 'Logo position')}
                </span>
                <div
                  className="inline-flex items-center gap-1 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-1"
                  role="group"
                  aria-label={text('جایگاه لوگوی سربرگ ورود', 'Login brand logo position')}
                >
                  {([
                    { value: 'inline', label: text('کنار نوشته‌ها', 'Beside text') },
                    { value: 'top', label: text('بالای نوشته‌ها', 'Above text') },
                  ] as const).map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={loginCfg.brand_logo_position === value}
                      onClick={() => setLoginCfg({ ...loginCfg, brand_logo_position: value })}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                        loginCfg.brand_logo_position === value
                          ? 'bg-(--theme-primary) text-(--theme-primary-foreground)'
                          : 'text-(--theme-text-muted) hover:bg-(--theme-surface) hover:text-(--theme-text)'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="ms-2 text-xs font-bold text-(--theme-text)">
                  {text('تراز لوگو', 'Logo alignment')}
                </span>
                <TextAlignmentControl
                  label={text('تراز لوگوی سربرگ ورود', 'Login brand logo alignment')}
                  value={loginCfg.brand_logo_alignment}
                  language={language}
                  onChange={(value) => setLoginCfg({ ...loginCfg, brand_logo_alignment: value })}
                />
              </div>
              <label className="block space-y-2">
                <span className="flex items-center justify-between gap-3 text-xs font-bold text-(--theme-text)">
                  <span>{text('اندازه لوگوی صفحه ورود', 'Login page logo size')}</span>
                  <span dir="ltr" className="font-mono text-(--theme-text-muted)">{loginCfg.brand_logo_size}px</span>
                </span>
                <input
                  type="range"
                  min={32}
                  max={128}
                  step={4}
                  value={loginCfg.brand_logo_size}
                  onChange={(event) => setLoginCfg({ ...loginCfg, brand_logo_size: Number(event.target.value) })}
                  aria-label={text('اندازه لوگوی صفحه ورود', 'Login page logo size')}
                  className="w-full accent-(--theme-primary)"
                />
              </label>
            </section>

            {/* Texts */}
            <details className="group rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-extrabold text-(--theme-text) [&::-webkit-details-marker]:hidden">
                <span>{text('متون صفحه ورود و احراز هویت دوعاملی (FA / EN)', 'Login and two-factor authentication text (FA / EN)')}</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <AlignedTextField
                  label={text('برچسب امنیتی (فارسی)', 'Security badge (Persian)')}
                  value={loginCfg.badge_text_fa}
                  alignment={loginCfg.badge_text_alignment}
                  alignmentLabel={text('تراز برچسب امنیتی فارسی', 'Persian security badge alignment')}
                  language={language}
                  onChange={(v) => setLoginCfg({ ...loginCfg, badge_text_fa: v })}
                  onAlignmentChange={(v) => setLoginCfg({ ...loginCfg, badge_text_alignment: v })}
                />
                <TextField label="Badge Text (EN)" dir="ltr" value={loginCfg.badge_text_en} onChange={(v) => setLoginCfg({ ...loginCfg, badge_text_en: v })} />
                <AlignedTextField
                  label={text('تیتر ورود (فارسی)', 'Login title (Persian)')}
                  value={loginCfg.title_fa}
                  alignment={loginCfg.title_alignment}
                  alignmentLabel={text('تراز تیتر ورود فارسی', 'Persian login title alignment')}
                  language={language}
                  onChange={(v) => setLoginCfg({ ...loginCfg, title_fa: v })}
                  onAlignmentChange={(v) => setLoginCfg({ ...loginCfg, title_alignment: v })}
                />
                <TextField label="Login Title (EN)" dir="ltr" value={loginCfg.title_en} onChange={(v) => setLoginCfg({ ...loginCfg, title_en: v })} />
                <AlignedTextField
                  label={text('زیرتیتر ورود (فارسی)', 'Login subtitle (Persian)')}
                  value={loginCfg.subtitle_fa}
                  alignment={loginCfg.subtitle_alignment}
                  alignmentLabel={text('تراز زیرتیتر ورود فارسی', 'Persian login subtitle alignment')}
                  language={language}
                  onChange={(v) => setLoginCfg({ ...loginCfg, subtitle_fa: v })}
                  onAlignmentChange={(v) => setLoginCfg({ ...loginCfg, subtitle_alignment: v })}
                />
                <TextField label="Login Subtitle (EN)" dir="ltr" value={loginCfg.subtitle_en} onChange={(v) => setLoginCfg({ ...loginCfg, subtitle_en: v })} />
                <TextField label={text('عنوان فرم 2FA (فارسی)', '2FA form title (Persian)')} value={loginCfg.two_factor_title_fa} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_title_fa: v })} />
                <TextField label="2FA Title (EN)" dir="ltr" value={loginCfg.two_factor_title_en} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_title_en: v })} />
                <TextField label={text('راهنمای 2FA (فارسی)', '2FA instructions (Persian)')} value={loginCfg.two_factor_hint_fa} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_hint_fa: v })} />
                <TextField label="2FA Hint (EN)" dir="ltr" value={loginCfg.two_factor_hint_en} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_hint_en: v })} />
                <TextField label={text('برچسب ایمیل (فارسی)', 'Email label (Persian)')} value={loginCfg.email_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, email_label_fa: v })} />
                <TextField label="Email Label (EN)" dir="ltr" value={loginCfg.email_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, email_label_en: v })} />
                <TextField label={text('مثال ایمیل (فارسی)', 'Email placeholder (Persian)')} dir="ltr" value={loginCfg.email_placeholder_fa} onChange={(v) => setLoginCfg({ ...loginCfg, email_placeholder_fa: v })} />
                <TextField label="Email Placeholder (EN)" dir="ltr" value={loginCfg.email_placeholder_en} onChange={(v) => setLoginCfg({ ...loginCfg, email_placeholder_en: v })} />
                <TextField label={text('برچسب رمز عبور (فارسی)', 'Password label (Persian)')} value={loginCfg.password_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, password_label_fa: v })} />
                <TextField label="Password Label (EN)" dir="ltr" value={loginCfg.password_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, password_label_en: v })} />
                <TextField label={text('دکمه ورود (فارسی)', 'Login button (Persian)')} value={loginCfg.submit_text_fa} onChange={(v) => setLoginCfg({ ...loginCfg, submit_text_fa: v })} />
                <TextField label="Submit Button (EN)" dir="ltr" value={loginCfg.submit_text_en} onChange={(v) => setLoginCfg({ ...loginCfg, submit_text_en: v })} />
                <TextField label={text('دکمه تایید 2FA (فارسی)', '2FA submit button (Persian)')} value={loginCfg.two_factor_submit_fa} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_submit_fa: v })} />
                <TextField label="2FA Submit (EN)" dir="ltr" value={loginCfg.two_factor_submit_en} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_submit_en: v })} />
                <TextField label={text('لینک ثبت‌نام جدید (فارسی)', 'Registration link (Persian)')} value={loginCfg.register_cta_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_cta_fa: v })} />
                <TextField label="Register Link (EN)" dir="ltr" value={loginCfg.register_cta_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_cta_en: v })} />
                <TextField label={text('بازگشت به سایت (فارسی)', 'Back to site (Persian)')} value={loginCfg.back_home_fa} onChange={(v) => setLoginCfg({ ...loginCfg, back_home_fa: v })} />
                <TextField label="Back to Site (EN)" dir="ltr" value={loginCfg.back_home_en} onChange={(v) => setLoginCfg({ ...loginCfg, back_home_en: v })} />
              </div>
              </div>
            </details>

            {/* Register Texts */}
            <details className="group rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-extrabold text-(--theme-text) [&::-webkit-details-marker]:hidden">
                <span>{text('متون فرم ثبت‌نام (کارت چرخشی پشتی / Register)', 'Registration form text (reverse side of flip card)')}</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label={text('تیتر ثبت‌نام (فارسی)', 'Registration title (Persian)')} value={loginCfg.register_title_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_title_fa: v })} />
                <TextField label="Register Title (EN)" dir="ltr" value={loginCfg.register_title_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_title_en: v })} />
                <TextField label={text('زیرتیتر ثبت‌نام (فارسی)', 'Registration subtitle (Persian)')} value={loginCfg.register_subtitle_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_subtitle_fa: v })} />
                <TextField label="Register Subtitle (EN)" dir="ltr" value={loginCfg.register_subtitle_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_subtitle_en: v })} />
                <TextField label={text('برچسب نام و نام خانوادگی', 'Full name label (Persian)')} value={loginCfg.register_name_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_name_label_fa: v })} />
                <TextField label="Full Name Label (EN)" dir="ltr" value={loginCfg.register_name_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_name_label_en: v })} />
                <TextField label={text('برچسب شماره تماس', 'Phone label (Persian)')} value={loginCfg.register_phone_label_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_phone_label_fa: v })} />
                <TextField label="Phone Label (EN)" dir="ltr" value={loginCfg.register_phone_label_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_phone_label_en: v })} />
                <TextField label={text('دکمه ثبت‌نام (فارسی)', 'Registration button (Persian)')} value={loginCfg.register_submit_fa} onChange={(v) => setLoginCfg({ ...loginCfg, register_submit_fa: v })} />
                <TextField label="Register Submit (EN)" dir="ltr" value={loginCfg.register_submit_en} onChange={(v) => setLoginCfg({ ...loginCfg, register_submit_en: v })} />
                <TextField label={text('لینک بازگشت به ورود (فارسی)', 'Sign-in link (Persian)')} value={loginCfg.login_cta_fa} onChange={(v) => setLoginCfg({ ...loginCfg, login_cta_fa: v })} />
                <TextField label="Sign In Link (EN)" dir="ltr" value={loginCfg.login_cta_en} onChange={(v) => setLoginCfg({ ...loginCfg, login_cta_en: v })} />
              </div>
              </div>
            </details>

            {/* Icons & Visual Colors & Effect Toggles */}
            <details className="group rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-extrabold text-(--theme-text) [&::-webkit-details-marker]:hidden">
                <span>{text('آیکون‌های لاگین، رنگ‌بندی اختصاصی و افکت‌ها', 'Login icons, custom colors, and effects')}</span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <IconPicker label={text('آیکون برچسب امنیتی', 'Security badge icon')} value={loginCfg.badge_icon} onChange={(v) => setLoginCfg({ ...loginCfg, badge_icon: v })} />
                <IconPicker label={text('آیکون ایمیل', 'Email icon')} value={loginCfg.email_icon} onChange={(v) => setLoginCfg({ ...loginCfg, email_icon: v })} />
                <IconPicker label={text('آیکون رمز عبور', 'Password icon')} value={loginCfg.password_icon} onChange={(v) => setLoginCfg({ ...loginCfg, password_icon: v })} />
                <IconPicker label={text('آیکون دکمه ورود', 'Login button icon')} value={loginCfg.submit_icon} onChange={(v) => setLoginCfg({ ...loginCfg, submit_icon: v })} />
                <IconPicker label={text('آیکون ثبت‌نام', 'Registration icon')} value={loginCfg.register_icon} onChange={(v) => setLoginCfg({ ...loginCfg, register_icon: v })} />
                <IconPicker label={text('آیکون 2FA', '2FA icon')} value={loginCfg.two_factor_icon} onChange={(v) => setLoginCfg({ ...loginCfg, two_factor_icon: v })} />
                <IconPicker label={text('آیکون کپچا', 'CAPTCHA icon')} value={loginCfg.captcha_icon} onChange={(v) => setLoginCfg({ ...loginCfg, captcha_icon: v })} />
                <IconPicker label={text('آیکون بازگشت', 'Back icon')} value={loginCfg.back_icon} onChange={(v) => setLoginCfg({ ...loginCfg, back_icon: v })} />
              </div>

              <div className="mt-5 grid gap-3 border-t border-(--theme-border) pt-4 sm:grid-cols-5">
                {(
                  [
                    ['backdrop_color', text('پس‌زمینه کل صفحه', 'Page background')],
                    ['card_bg_color', text('پس‌زمینه کارت شیشه‌ای', 'Glass card background')],
                    ['accent_color', text('رنگ دکمه و تاکید', 'Button and accent color')],
                    ['text_color', text('رنگ متون', 'Text color')],
                    ['input_bg_color', text('پس‌زمینه ورودی‌ها', 'Input background')],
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
                    ['enable_3d_flip', text('چرخش سه‌بعدی ورود / ثبت‌نام (Effect 083)', '3D login/registration flip (Effect 083)')],
                    ['show_decorative_cube', text('مکعب شیشه‌ای سه‌بعدی (Effect 028)', '3D glass cube (Effect 028)')],
                    ['enable_particles', text('ذرات تعاملی شبکه (Effect 051)', 'Interactive network particles (Effect 051)')],
                    ['enable_bg_slideshow', text('اسلایدشو نرم پس‌زمینه (Effect 041)', 'Smooth background slideshow (Effect 041)')],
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
                <span className="text-xs font-extrabold text-(--theme-text)">{text('پیش‌نمایش زنده فرم لاگین و ثبت‌نام', 'Live login and registration preview')}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewFlip('login')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${previewFlip === 'login' ? 'bg-(--theme-primary) text-(--theme-primary-foreground)' : 'bg-(--theme-surface-muted) text-(--theme-text)'}`}
                  >
                    {text('نمای ورود', 'Login preview')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFlip('register')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${previewFlip === 'register' ? 'bg-(--theme-primary) text-(--theme-primary-foreground)' : 'bg-(--theme-surface-muted) text-(--theme-text)'}`}
                  >
                    {text('نمای ثبت‌نام', 'Registration preview')}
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
                  <div className="relative mb-4 flex w-full items-center">
                    <div
                      className={`flex min-w-0 gap-2.5 ${loginCfg.brand_logo_position === 'top' ? 'w-full flex-col' : 'w-full items-center'}`}
                      style={{
                        justifyContent: loginCfg.brand_logo_position === 'top'
                          ? undefined
                          : getFlexAlignment(loginCfg.brand_logo_alignment, language),
                        alignItems: loginCfg.brand_logo_position === 'top'
                          ? getFlexAlignment(loginCfg.brand_logo_alignment, language)
                          : 'center',
                      }}
                    >
                      <div
                        className="shrink-0 overflow-hidden rounded-xl bg-white p-1"
                        style={{ width: `${loginCfg.brand_logo_size}px`, height: `${loginCfg.brand_logo_size}px` }}
                      >
                        <BrandLogo
                          placement={previewFlip === 'login' ? 'login' : 'register'}
                          overrideUrl={previewFlip === 'login' ? logosCfg.login : logosCfg.register}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0" style={{ textAlign: loginCfg.brand_logo_alignment }}>
                        <span className="block truncate text-xs font-extrabold">{isEnglish ? 'Pars Poolad Aghaee' : 'پارس پولاد آقایی'}</span>
                        {((isEnglish ? loginCfg.brand_slogan_en : loginCfg.brand_slogan_fa)
                          ?? (isEnglish ? siteSettings?.company.slogan_en : siteSettings?.company.slogan_fa))?.trim() && (
                          <span style={{ textAlign: loginCfg.brand_slogan_alignment }} className="block truncate text-[9px] opacity-75">
                            {(isEnglish ? loginCfg.brand_slogan_en : loginCfg.brand_slogan_fa)
                              ?? (isEnglish ? siteSettings?.company.slogan_en : siteSettings?.company.slogan_fa)}
                          </span>
                        )}
                      </div>
                    </div>
                    {loginCfg.show_decorative_cube && (
                      <DecorativeCube size="sm" className="absolute end-0 top-0 h-9 w-9 rounded-lg border border-white/10 bg-white/5" />
                    )}
                  </div>

                  {previewFlip === 'login' ? (
                    <div className="space-y-3">
                      {badgeText && (
                        <div className="flex w-full" style={{ justifyContent: getFlexAlignment(loginCfg.badge_text_alignment, language) }}>
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px]">
                            <DynamicLucideIcon name={loginCfg.badge_icon} className="h-3 w-3" />
                            <span>{badgeText}</span>
                          </div>
                        </div>
                      )}
                      <h3
                        style={{
                          fontFamily: FONT_CSS_MAP[appearanceCfg.font_login_heading],
                          textAlign: loginCfg.title_alignment,
                        }}
                        className="text-base font-extrabold"
                      >
                        <EffectText inverse>{localizedValue(loginCfg.title_fa, loginCfg.title_en)}</EffectText>
                      </h3>
                      <p style={{ textAlign: loginCfg.subtitle_alignment }} className="text-[11px] opacity-75">
                        {localizedValue(loginCfg.subtitle_fa, loginCfg.subtitle_en)}
                      </p>

                      <div className="space-y-2 pt-1 text-[11px]">
                        <div className="flex items-center gap-1.5 opacity-85">
                          <DynamicLucideIcon name={loginCfg.email_icon} className="h-3.5 w-3.5" />
                          <span>{localizedValue(loginCfg.email_label_fa, loginCfg.email_label_en)}</span>
                        </div>
                        <div className="rounded-lg border border-white/15 px-3 py-2 text-[11px] opacity-60" style={{ backgroundColor: loginCfg.input_bg_color }}>
                          {localizedValue(loginCfg.email_placeholder_fa, loginCfg.email_placeholder_en)}
                        </div>
                        <div className="flex items-center gap-1.5 opacity-85">
                          <DynamicLucideIcon name={loginCfg.password_icon} className="h-3.5 w-3.5" />
                          <span>{localizedValue(loginCfg.password_label_fa, loginCfg.password_label_en)}</span>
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
                        <span>{localizedValue(loginCfg.submit_text_fa, loginCfg.submit_text_en)}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 text-[10px] opacity-75">
                        <span className="inline-flex items-center gap-1">
                          <DynamicLucideIcon name={loginCfg.register_icon} className="h-3 w-3" />
                          {localizedValue(loginCfg.register_cta_fa, loginCfg.register_cta_en)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <DynamicLucideIcon name={loginCfg.back_icon} className="h-3 w-3" />
                          {localizedValue(loginCfg.back_home_fa, loginCfg.back_home_en)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <h3 style={{ fontFamily: FONT_CSS_MAP[appearanceCfg.font_login_heading] }} className="text-base font-extrabold">
                        {localizedValue(loginCfg.register_title_fa, loginCfg.register_title_en)}
                      </h3>
                      <p className="text-[11px] opacity-75">{localizedValue(loginCfg.register_subtitle_fa, loginCfg.register_subtitle_en)}</p>
                      <div className="space-y-2 text-[11px]">
                        <div>{localizedValue(loginCfg.register_name_label_fa, loginCfg.register_name_label_en)}</div>
                        <div className="h-8 rounded-lg border border-white/15" style={{ backgroundColor: loginCfg.input_bg_color }} />
                        <div>{localizedValue(loginCfg.email_label_fa, loginCfg.email_label_en)}</div>
                        <div className="h-8 rounded-lg border border-white/15" style={{ backgroundColor: loginCfg.input_bg_color }} />
                        <div>{localizedValue(loginCfg.register_phone_label_fa, loginCfg.register_phone_label_en)}</div>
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
                        <span>{localizedValue(loginCfg.register_submit_fa, loginCfg.register_submit_en)}</span>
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
                  <h2 className="text-base font-extrabold text-(--theme-text)">{text('تنظیم فونت و اندازهٔ بخش‌های برنامه', 'Configure fonts and sizes across the application')}</h2>
                  <p className="text-xs text-(--theme-text-muted)">{text('بخش موردنظر را انتخاب کنید؛ هر تنظیم جداگانه ذخیره و در همان بخش اعمال می‌شود.', 'Choose a section. Each setting is saved separately and applied to that section.')}</p>
                </div>
              </div>
            </div>

            <SearchableSelect
              label={text('انتخاب بخش برای تنظیم', 'Choose a section to configure')}
              value={selectedFontSlot}
              onChange={(value) => setSelectedFontSlot(value as FontSlotId | '')}
              options={FONT_SLOTS.map((slot) => ({
                value: slot.id,
                label: isEnglish ? FONT_SLOT_COPY_EN[slot.id].label : slot.label,
                sublabel: isEnglish ? FONT_SLOT_COPY_EN[slot.id].description : slot.description,
              }))}
              placeholder={text('بدون انتخاب', 'No selection')}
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
                        label={`${text('خانوادهٔ فونت', 'Font family')} · ${isEnglish ? FONT_SLOT_COPY_EN[slot.id].label : slot.label}`}
                        value={appearanceCfg[fontKey]}
                        onChange={(value) => {
                          setAppearanceCfg({ ...appearanceCfg, [fontKey]: value as FontFamilyKey });
                        }}
                        options={BUNDLED_FONTS.map((font) => ({
                          value: font.key,
                          label: isEnglish ? font.label_en : font.label_fa,
                          style: { fontFamily: FONT_CSS_MAP[font.key] },
                        }))}
                        compact
                      />
                    )}
                    <label className="block space-y-2">
                      <span className="flex items-center justify-between text-[11px] font-semibold text-(--theme-text-muted)">
                        <span>{text('اندازهٔ متن · دسکتاپ', 'Text size · desktop')}</span>
                        <output className="font-bold text-(--theme-text)">{fontSize}px</output>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        step={1}
                        value={fontSize}
                        aria-label={`${text('اندازهٔ فونت', 'Font size')} · ${isEnglish ? FONT_SLOT_COPY_EN[slot.id].label : slot.label} · ${text('دسکتاپ', 'desktop')}`}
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
                        <span>{text('اندازهٔ متن · موبایل', 'Text size · mobile')}</span>
                        <output className="font-bold text-(--theme-text)">{mobileFontSize}px</output>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        step={1}
                        value={mobileFontSize}
                        aria-label={`${text('اندازهٔ فونت موبایل', 'Mobile font size')} · ${isEnglish ? FONT_SLOT_COPY_EN[slot.id].label : slot.label}`}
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
                    {isEnglish
                      ? 'Precision wellhead and downhole engineering — 1234567890'
                      : `${fontMeta?.sample || 'عنوان کارت‌ها'} — ۱۲۳۴۵۶۷۸۹۰`}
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
            label={text('انتخاب نوع لوگو یا فایل متحرک برای ویرایش', 'Select a logo or animated media to edit')}
            value={selectedLogoKey}
            onChange={(value) => setSelectedLogoKey(value as LogoEditorKey | '')}
            options={LOGO_FIELDS.map((field) => ({ value: field.key, label: isEnglish ? LOGO_FIELD_COPY_EN[field.key].label : field.label }))}
            placeholder={text('بدون انتخاب', 'No selection')}
            allowClear
            compact
            className="max-w-xl"
          />
          {LOGO_FIELDS.filter((field) => field.key === selectedLogoKey).map((field) => {
            const fieldLabel = isEnglish ? LOGO_FIELD_COPY_EN[field.key].label : field.label;
            const fieldHint = isEnglish ? LOGO_FIELD_COPY_EN[field.key].hint : field.hint;
            const isPwaIcon = field.key.startsWith('pwa_icon_');
            return (
            <div key={field.key} className="space-y-2 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              {field.key === 'default_image' ? (
                <MediaUrlField
                  label={fieldLabel}
                  value={siteSettings?.media?.default_image_url || DEFAULT_SITE_IMAGE_URL}
                  onChange={(url) => {
                    setSiteSettings((current) => current ? {
                      ...current,
                      media: { ...current.media, default_image_url: url },
                    } : current);
                  }}
                  folder="default-images"
                  placeholder={DEFAULT_SITE_IMAGE_URL}
                  hint={fieldHint}
                />
              ) : (
                <MediaUrlField
                  label={fieldLabel}
                  value={logosCfg[field.key]}
                  onChange={(url) => setLogosCfg({ ...logosCfg, [field.key]: url })}
                  folder="logos"
                  accept={isPwaIcon ? '.png' : undefined}
                  publicOnly={isPwaIcon}
                  showAnimatedPresets={!isPwaIcon}
                  hint={fieldHint}
                />
              )}
              {field.key === 'preloader' && logosCfg.preloader && logosCfg.preloader !== logosCfg.admin_sidebar && (
                <button
                  type="button"
                  onClick={() => setLogosCfg({ ...logosCfg, admin_sidebar: logosCfg.preloader })}
                  className="rounded-lg border border-(--theme-primary-ink)/30 px-3 py-2 text-[11px] font-semibold text-(--theme-primary-ink) hover:bg-(--theme-primary)/8"
                >
                  {text('استفاده از این لوگو در سایدبار هم', 'Use this logo in the sidebar too')}
                </button>
              )}
            </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveCurrentTab}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-xs font-bold text-(--theme-btn-text) transition-colors hover:bg-(--theme-btn-hover) disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? text('در حال ذخیره...', 'Saving...') : text('ذخیره و انتشار لوگوها', 'Save and publish logos')}
            </button>
          </div>
        </section>
      )}

      {/* TAB 4: ALL PAGES LOGOS & TEXTS */}
      {tab === 'pages' && (
        <div className="space-y-6">
          {/* System Pages */}
          <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
            <h2 className="mb-4 text-base font-extrabold text-(--theme-text)">{text('متون و لوگوی صفحات سیستمی', 'System page text and logos')}</h2>
            <div className="space-y-4">
              <SearchableSelect
                label={text('انتخاب صفحه برای ویرایش', 'Select a page to edit')}
                value={selectedSystemPageKey}
                onChange={setSelectedSystemPageKey}
                options={SYSTEM_PAGE_CARDS.map((card) => ({ value: card.key, label: isEnglish ? SYSTEM_PAGE_LABELS_EN[card.key] : card.label }))}
                placeholder={text('بدون انتخاب', 'No selection')}
                allowClear
                compact
                className="max-w-xl"
              />
              {SYSTEM_PAGE_CARDS.filter((card) => card.key === selectedSystemPageKey).map((card) => {
                const entry = pagesConfig[card.key] || {};
                return (
                  <div key={card.key} className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold text-(--theme-primary-ink)">{isEnglish ? SYSTEM_PAGE_LABELS_EN[card.key] : card.label}</h3>
                      <span className="font-mono text-[10px] text-(--theme-text-muted)">{card.key}</span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <TextField label={text('تیتر (فارسی)', 'Title (Persian)')} value={entry.title_fa || ''} onChange={(v) => updatePageOverride(card.key, { title_fa: v })} />
                      <TextField label="Title (EN)" dir="ltr" value={entry.title_en || ''} onChange={(v) => updatePageOverride(card.key, { title_en: v })} />
                      <TextField label={text('توضیحات (فارسی)', 'Description (Persian)')} value={entry.subtitle_fa || ''} onChange={(v) => updatePageOverride(card.key, { subtitle_fa: v })} />
                      <TextField label="Subtitle (EN)" dir="ltr" value={entry.subtitle_en || ''} onChange={(v) => updatePageOverride(card.key, { subtitle_en: v })} />
                      {card.hasBadge && (
                        <>
                          <TextField label={text('نشان (Badge FA)', 'Badge (Persian)')} value={entry.badge_fa || ''} onChange={(v) => updatePageOverride(card.key, { badge_fa: v })} />
                          <TextField label="Badge (EN)" dir="ltr" value={entry.badge_en || ''} onChange={(v) => updatePageOverride(card.key, { badge_en: v })} />
                        </>
                      )}
                      {card.hasCta && (
                        <>
                          <TextField label={text('متن دکمه (فارسی)', 'Button label (Persian)')} value={entry.cta_fa || ''} onChange={(v) => updatePageOverride(card.key, { cta_fa: v })} />
                          <TextField label="Button Label (EN)" dir="ltr" value={entry.cta_en || ''} onChange={(v) => updatePageOverride(card.key, { cta_en: v })} />
                        </>
                      )}
                    </div>
                    <MediaUrlField
                      label={text('لوگو / تصویر این صفحه', 'Page logo / image')}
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
