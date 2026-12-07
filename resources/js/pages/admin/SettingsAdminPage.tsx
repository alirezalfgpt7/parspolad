import React, { useEffect, useId, useState } from 'react';
import {
  Building2,
  BellRing,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  FileUp,
  Mail,
  MapPinned,
  MessageSquareText,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Share2,
  ShieldAlert,
  ScrollText,
  Smartphone,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import type { MobileQuickNavItem, SiteSettings, SocialLinkSetting, SmsProvider } from '../../types/index.ts';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { PagePreloader } from '../../components/common/PagePreloader.tsx';
import { AnimatedTabsEffect, EffectAction, EffectTabPanel } from '../../components/effects/index.ts';
import { DynamicLucideIcon, LUCIDE_ICON_REGISTRY } from '../../components/ui/LucideIconMap.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { ColorPicker } from '../../components/ui/ColorPicker.tsx';
import { NotificationEventsPanel } from './NotificationEventsPanel.tsx';
import {
  DEFAULT_SITE_IMAGE_URL,
  DEFAULT_INFO_BAR_ICON_COLOR,
  DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
} from '../../utils/brandingDefaults.ts';

type SettingsTabId = 'company' | 'social' | 'mobile_nav' | 'email' | 'sms' | 'events' | 'map_seo' | 'backup' | 'logs';

const settingsTabs: Array<{
  id: SettingsTabId;
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  icon: LucideIcon;
}> = [
  { id: 'company', label: 'اطلاعات شرکت و لوگو', labelEn: 'Company & branding', description: 'هویت و اطلاعات سازمانی', descriptionEn: 'Company identity and information', icon: Building2 },
  { id: 'social', label: 'نوار تماس و شبکه‌های اجتماعی', labelEn: 'Contact & social links', description: 'راه‌های ارتباطی سایت', descriptionEn: 'Website contact channels', icon: Share2 },
  { id: 'mobile_nav', label: 'منوی فوری موبایل', labelEn: 'Mobile quick menu', description: 'منوی کشویی قابل تنظیم در موبایل', descriptionEn: 'Configurable mobile slide-out navigation', icon: Smartphone },
  { id: 'email', label: 'تنظیمات ایمیل (SMTP)', labelEn: 'Email (SMTP)', description: 'پیکربندی و آزمون ارسال ایمیل', descriptionEn: 'Configure and test email delivery', icon: Mail },
  { id: 'sms', label: 'تنظیمات پنل پیامک (SMS)', labelEn: 'SMS provider', description: 'سرویس و ارسال پیامک', descriptionEn: 'SMS provider configuration', icon: MessageSquareText },
  { id: 'events', label: 'ایونت‌های اعلان', labelEn: 'Notification events', description: 'قواعد اطلاع‌رسانی رویدادها', descriptionEn: 'Notification rules for system events', icon: BellRing },
  { id: 'map_seo', label: 'نقشه، سئو و حالت نگهداری', labelEn: 'Map, SEO & maintenance', description: 'نمایش و تنظیمات سایت', descriptionEn: 'Site visibility and behavior', icon: MapPinned },
  { id: 'backup', label: 'پشتیبان‌گیری دیتابیس', labelEn: 'Database backup', description: 'نسخه‌برداری و بازیابی', descriptionEn: 'Create and restore backups', icon: Database },
  { id: 'logs', label: 'نگهداری لاگ‌ها', labelEn: 'Log retention', description: 'سیاست نگهداری گزارش‌ها', descriptionEn: 'Activity log retention policy', icon: ScrollText },
];

const englishSettingsSections: Record<string, [string, string]> = {
  'اطلاعات شرکت و لوگو': ['Company information & logos', 'Manage company name, slogan, contact details, and visual identity.'],
  'نوار تماس و شبکه‌های اجتماعی': ['Contact bar & social links', 'Configure the contact channels and social links shown on the website.'],
  'نگهداری لاگ‌های فعالیت': ['Activity log retention', 'Choose how long activity reports remain in the system.'],
  'منوی فوری موبایل': ['Mobile quick menu', 'Configure the mobile slide-out menu shown on public pages and the homepage.'],
  'تنظیمات ایمیل (SMTP)': ['Email settings (SMTP)', 'Configure email delivery and send a test message. Event templates are managed separately.'],
  'تنظیمات پنل پیامک': ['SMS provider settings', 'Configure the SMS provider; automatic event messages are controlled separately.'],
  'نقشه، سئو و تنظیمات سایت': ['Map, SEO & site settings', 'Configure factory location, search engine information, and public site behavior.'],
  'پشتیبان‌گیری و بازیابی پایگاه‌داده': ['Database backup & restore', 'Download a full or selected backup and restore it safely.'],
  'ساخت فایل پشتیبان': ['Create a backup file', 'Download all or selected tables as a JSON backup.'],
  'بازیابی از فایل پشتیبان': ['Restore from backup', 'Inspect a JSON file and perform a full or selected restore.'],
  'تأیید جایگزینی اطلاعات': ['Confirm data replacement', 'Review the selected data before replacing existing records.'],
};

interface SettingsSectionProps {
  title: string;
  description: string;
  icon: LucideIcon;
  children: React.ReactNode;
  nested?: boolean;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  description,
  icon: Icon,
  children,
  nested = false,
}) => {
  const language = useAppStore((state) => state.language);
  const [collapsed, setCollapsed] = useState(false);
  const contentId = useId();
  const localizedSection = language === 'en' ? englishSettingsSections[title] : undefined;

  return (
    <section className={`overflow-hidden rounded-2xl border bg-(--theme-card-surface) shadow-(--theme-card-shadow) ${
      nested
        ? 'border-(--theme-border)'
        : 'border-(--theme-card-border)'
    }`}>
      <button
        type="button"
        aria-expanded={!collapsed}
        aria-controls={contentId}
        onClick={() => setCollapsed((value) => !value)}
        className="group flex w-full items-center gap-3 px-4 py-4 text-start transition-colors hover:bg-(--theme-surface-muted) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--theme-primary) sm:px-5"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/12 text-(--theme-primary-ink)">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-(--theme-text)">{localizedSection?.[0] ?? title}</span>
          <span className="mt-1 block text-xs leading-5 text-(--theme-text-muted)">{localizedSection?.[1] ?? description}</span>
        </span>
        <span className="sr-only">
          {language === 'en'
            ? `${collapsed ? 'Expand' : 'Collapse'} ${localizedSection?.[0] ?? title}`
            : `${collapsed ? 'بازکردن' : 'بستن'} ${title}`}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-(--theme-text-muted) transition-transform duration-200 ${collapsed ? '' : 'rotate-180'}`}
          aria-hidden="true"
        />
      </button>
      <div
        id={contentId}
        hidden={collapsed}
        className="border-t border-(--theme-border)"
      >
        {children}
      </div>
    </section>
  );
};

interface BackupTableInfo {
  name: string;
  label_fa: string;
  label_en: string;
  sensitive: boolean;
}

interface BackupFileTable {
  name: string;
  label_fa: string;
  label_en: string;
  row_count: number;
  supported: boolean;
  restorable: boolean;
  error: string | null;
}

interface BackupInspection {
  format: string;
  version: number;
  created_at: string | null;
  legacy: boolean;
  complete: boolean;
  table_count: number;
  current_table_count: number;
  missing_tables: string[];
  unsupported_tables: string[];
  tables: BackupFileTable[];
}

async function readAdminApiResponse<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const payload = body && typeof body === 'object'
      ? body as { message?: unknown; errors?: Record<string, string[]> }
      : {};
    const validationMessage = Object.values(payload.errors ?? {}).flat()[0];
    throw new Error(
      typeof payload.message === 'string'
        ? payload.message
        : validationMessage ?? `درخواست با خطای HTTP ${response.status} روبه‌رو شد.`,
    );
  }
  return body as T;
}

const legacySocialNetworks: Array<{
  key: 'instagram_url' | 'linkedin_url' | 'aparat_url' | 'telegram_url' | 'whatsapp_url';
  name: string;
  icon: string;
}> = [
  { key: 'instagram_url', name: 'Instagram', icon: 'Instagram' },
  { key: 'linkedin_url', name: 'LinkedIn', icon: 'Linkedin' },
  { key: 'aparat_url', name: 'Aparat', icon: 'Clapperboard' },
  { key: 'telegram_url', name: 'Telegram', icon: 'Send' },
  { key: 'whatsapp_url', name: 'WhatsApp', icon: 'WhatsApp' },
];

function getLegacySocialLinks(settings: SiteSettings): SocialLinkSetting[] {
  return legacySocialNetworks.flatMap((network, index) => {
    const url = settings.company[network.key];
    return url ? [{
      id: index + 1,
      name: network.name,
      url,
      icon: network.icon,
      is_active: true,
      sync_with_theme: true,
      icon_color: DEFAULT_INFO_BAR_ICON_COLOR,
      hover_color: DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
    }] : [];
  });
}

const DEFAULT_MOBILE_QUICK_NAV: MobileQuickNavItem[] = [
  { id: 'home', label_fa: 'خانه', label_en: 'Home', icon: 'Home', href: '/', is_active: true, sort_order: 0 },
  { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'FolderKanban', href: '/projects', is_active: true, sort_order: 1 },
  { id: 'products', label_fa: 'تجهیزات', label_en: 'Equipment', icon: 'Boxes', href: '/machinery', is_active: true, sort_order: 2 },
  { id: 'organization', label_fa: 'ساختار', label_en: 'Organization', icon: 'Building2', href: '/org-chart', is_active: true, sort_order: 3 },
  { id: 'contact', label_fa: 'تماس', label_en: 'Contact', icon: 'Phone', href: '/contact', is_active: true, sort_order: 4 },
  { id: 'about', label_fa: 'درباره ما', label_en: 'About', icon: 'Eye', href: '/about', is_active: true, sort_order: 5 },
  { id: 'services', label_fa: 'خدمات', label_en: 'Services', icon: 'Wrench', href: '/services', is_active: true, sort_order: 6 },
  { id: 'news', label_fa: 'اخبار', label_en: 'News', icon: 'FileCheck2', href: '/news', is_active: true, sort_order: 7 },
];

const normalizeMobileQuickNav = (items: MobileQuickNavItem[] | undefined): MobileQuickNavItem[] => {
  if (!Array.isArray(items)) return DEFAULT_MOBILE_QUICK_NAV;

  const legacyIds = ['home', 'projects', 'products', 'organization', 'contact'];
  const itemIds = items.map((item) => item.id);
  const isLegacyDefault = itemIds.length === legacyIds.length
    && legacyIds.every((id) => itemIds.includes(id));

  return isLegacyDefault
    ? [...items, ...DEFAULT_MOBILE_QUICK_NAV.slice(5)]
    : items;
};

export const SettingsAdminPage: React.FC = () => {
  const { addToast, fetchBootstrap, token, user, logout, language } = useAppStore();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [smtpPassPlain, setSmtpPassPlain] = useState('');
  const [emailTestAddress, setEmailTestAddress] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  const [smsKeyPlain, setSmsKeyPlain] = useState('');
  const [tab, setTab] = useState<SettingsTabId>('company');
  const [settingsLoadError, setSettingsLoadError] = useState<string | null>(null);
  const [settingsLoadAttempt, setSettingsLoadAttempt] = useState(0);
  const [backupTables, setBackupTables] = useState<BackupTableInfo[]>([]);
  const [selectedBackupTables, setSelectedBackupTables] = useState<string[]>([]);
  const [loadingBackupTables, setLoadingBackupTables] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [backupInspection, setBackupInspection] = useState<BackupInspection | null>(null);
  const [selectedRestoreTables, setSelectedRestoreTables] = useState<string[]>([]);
  const [inspectingBackup, setInspectingBackup] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [restoringBackup, setRestoringBackup] = useState(false);
  const isSuperAdmin = ['super-admin', 'super_admin'].includes(user?.role ?? '');

  const updateSiteSettings = (patch: Partial<SiteSettings['site']>) => {
    setSettings((current) => current
      ? { ...current, site: { ...current.site, ...patch } }
      : current);
  };
  const updateSocialLink = (id: number, patch: Partial<SocialLinkSetting>) => {
    setSettings((current) => current
      ? {
          ...current,
          site: {
            ...current.site,
            social_links: (current.site.social_links ?? []).map((link) =>
              link.id === id ? { ...link, ...patch } : link),
          },
        }
      : current);
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    setSettingsLoadError(null);

    apiRequest<{ data: SiteSettings }>('/admin/settings', { signal: controller.signal })
      .then((r) => {
        if (!active) return;
        setSettings({
          ...r.data,
          logs: {
            activity_logs_retention_months: r.data.logs?.activity_logs_retention_months ?? 12,
          },
          site: {
            ...r.data.site,
            allow_registration: r.data.site.allow_registration === true,
            info_bar_phone_sync_with_theme: r.data.site.info_bar_phone_sync_with_theme !== false,
            info_bar_phone_icon_color: /^#[\da-f]{6}$/i.test(r.data.site.info_bar_phone_icon_color || '')
              ? r.data.site.info_bar_phone_icon_color
              : DEFAULT_INFO_BAR_ICON_COLOR,
            info_bar_phone_hover_color: /^#[\da-f]{6}$/i.test(r.data.site.info_bar_phone_hover_color || '')
              ? r.data.site.info_bar_phone_hover_color
              : DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
            social_links: (r.data.site.social_links ?? getLegacySocialLinks(r.data)).map((link) => ({
              ...link,
              sync_with_theme: link.sync_with_theme !== false,
              icon_color: /^#[\da-f]{6}$/i.test(link.icon_color || '')
                ? link.icon_color
                : DEFAULT_INFO_BAR_ICON_COLOR,
              hover_color: /^#[\da-f]{6}$/i.test(link.hover_color || '')
                ? link.hover_color
                : DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
            })),
            mobile_quick_nav: normalizeMobileQuickNav(r.data.site.mobile_quick_nav),
          },
          media: {
            ...r.data.media,
            default_image_url: r.data.media?.default_image_url || DEFAULT_SITE_IMAGE_URL,
          },
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = controller.signal.aborted
          ? 'دریافت تنظیمات بیش از ۱۲ ثانیه طول کشید. اتصال سرور را بررسی و دوباره تلاش کنید.'
          : error instanceof Error ? error.message : 'دریافت تنظیمات ناموفق بود.';
        setSettingsLoadError(message);
        addToast('error', message);
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [addToast, settingsLoadAttempt]);

  useEffect(() => {
    if (tab !== 'backup' || !isSuperAdmin || backupTables.length > 0) return;
    let active = true;
    setLoadingBackupTables(true);
    apiRequest<{ data: BackupTableInfo[] }>('/admin/backup/tables')
      .then(({ data }) => {
        if (!active) return;
        setBackupTables(data);
        setSelectedBackupTables(data.map((table) => table.name));
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'دریافت فهرست جدول‌های پشتیبان ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoadingBackupTables(false);
      });

    return () => {
      active = false;
    };
  }, [tab, isSuperAdmin, backupTables.length, addToast]);

  if (!settings) {
    if (settingsLoadError) {
      return (
        <div role="alert" className="mx-auto max-w-2xl rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 text-center shadow-(--theme-card-shadow)">
          <h1 className="text-lg font-bold text-(--theme-text)">بارگذاری تنظیمات کامل نشد</h1>
          <p className="mt-2 text-sm leading-6 text-(--theme-text-muted)">{settingsLoadError}</p>
          <button
            type="button"
            onClick={() => setSettingsLoadAttempt((attempt) => attempt + 1)}
            className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
          >
            <RotateCcw className="h-4 w-4" />
            تلاش دوباره
          </button>
        </div>
      );
    }
    return <PagePreloader label="در حال دریافت تنظیمات..." />;
  }

  const saveCurrentTab = async () => {
    if (tab === 'backup') return;

    const payload = (() => {
      switch (tab) {
        case 'company':
          return {
            company: settings.company,
            ...(settings.logos ? { logos: settings.logos } : {}),
          };
        case 'social':
          return {
            site: {
              info_bar_enabled: settings.site.info_bar_enabled,
              info_bar_phone: settings.site.info_bar_phone,
              info_bar_phone_enabled: settings.site.info_bar_phone_enabled,
              info_bar_phone_icon: settings.site.info_bar_phone_icon || 'Phone',
              info_bar_phone_sync_with_theme: settings.site.info_bar_phone_sync_with_theme !== false,
              info_bar_phone_icon_color: settings.site.info_bar_phone_icon_color || DEFAULT_INFO_BAR_ICON_COLOR,
              info_bar_phone_hover_color: settings.site.info_bar_phone_hover_color || DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
              social_links: settings.site.social_links ?? [],
            },
          };
        case 'mobile_nav':
          return {
            site: {
              mobile_quick_nav: (settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)
                .map((item, index) => ({ ...item, sort_order: index }))
                .slice(0, 12),
            },
          };
        case 'email':
          return {
            email: {
              smtp_host: settings.email.smtp_host,
              smtp_port: settings.email.smtp_port,
              smtp_user: settings.email.smtp_user,
              smtp_password_plain: smtpPassPlain || undefined,
              from_address: settings.email.from_address,
              from_name: settings.email.from_name,
            },
          };
        case 'sms':
          return {
            sms: {
              provider: settings.sms.provider,
              sender_line: settings.sms.sender_line,
              enabled: settings.sms.enabled,
              api_key_plain: smsKeyPlain || undefined,
            },
          };
        case 'logs':
          return {
            logs: {
              activity_logs_retention_months: settings.logs?.activity_logs_retention_months ?? 12,
            },
          };
        case 'map_seo':
          return {
            map: settings.map,
            seo: settings.seo,
            site: {
              maintenance_mode: settings.site.maintenance_mode,
              maintenance_message_fa: settings.site.maintenance_message_fa,
              allow_registration: settings.site.allow_registration,
              header_cta_text_fa: settings.site.header_cta_text_fa,
              header_cta_text_en: settings.site.header_cta_text_en,
              header_cta_url: settings.site.header_cta_url,
            },
        };
      }
    })();

    setSaving(true);
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await fetchBootstrap();
      addToast('success', 'تنظیمات این بخش با موفقیت ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره تنظیمات ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const testEmail = async () => {
    setTestingEmail(true);
    try {
      await apiRequest('/admin/settings/email/test', {
        method: 'POST',
        body: JSON.stringify({ to: emailTestAddress }),
      });
      addToast('success', 'ایمیل آزمایشی ارسال شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ارسال ایمیل آزمایشی ناموفق بود.');
    } finally {
      setTestingEmail(false);
    }
  };

  const downloadBackup = async () => {
    if (selectedBackupTables.length === 0) {
      addToast('error', 'برای پشتیبان‌گیری حداقل یک جدول انتخاب کنید.');
      return;
    }

    setDownloadingBackup(true);
    try {
      const params = new URLSearchParams();
      if (selectedBackupTables.length !== backupTables.length) {
        selectedBackupTables.forEach((table) => params.append('tables[]', table));
      }
      const query = params.toString();
      const response = await fetch(`/api/v1/admin/backup${query ? `?${query}` : ''}`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) await readAdminApiResponse(response);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `parspolad-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      addToast('success', selectedBackupTables.length === backupTables.length
        ? 'نسخهٔ پشتیبان کامل پایگاه‌داده دانلود شد.'
        : `نسخهٔ پشتیبان ${selectedBackupTables.length} جدول دانلود شد.`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'دریافت فایل پشتیبان ناموفق بود.');
    } finally {
      setDownloadingBackup(false);
    }
  };

  const inspectBackupFile = async (file?: File) => {
    if (!file) return;
    setRestoreFile(null);
    setBackupInspection(null);
    setSelectedRestoreTables([]);
    setInspectingBackup(true);

    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/v1/admin/backup/inspect', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: form,
      });
      const result = await readAdminApiResponse<{ data: BackupInspection }>(response);
      setRestoreFile(file);
      setBackupInspection(result.data);
      setSelectedRestoreTables(result.data.tables.filter((table) => table.restorable).map((table) => table.name));
      addToast('success', `فایل بررسی شد؛ ${result.data.tables.length} جدول در آن شناسایی شد.`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'بررسی فایل پشتیبان ناموفق بود.');
    } finally {
      setInspectingBackup(false);
    }
  };

  const restoreBackup = async () => {
    if (!restoreFile || selectedRestoreTables.length === 0) return;
    setRestoringBackup(true);
    try {
      const form = new FormData();
      form.append('file', restoreFile);
      selectedRestoreTables.forEach((table) => form.append('tables[]', table));
      const response = await fetch('/api/v1/admin/restore', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: form,
      });
      const result = await readAdminApiResponse<{ restored_tables: Array<{ name: string; row_count: number }> }>(response);
      setRestoreDialogOpen(false);
      addToast('success', `بازیابی ${result.restored_tables.length} جدول انجام شد. برای ورود امن، دوباره وارد سامانه شوید.`);
      await logout();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'بازیابی پایگاه‌داده ناموفق بود.');
    } finally {
      setRestoringBackup(false);
    }
  };

  const allBackupTablesSelected = backupTables.length > 0 && selectedBackupTables.length === backupTables.length;
  const restorableBackupTables = backupInspection?.tables.filter((table) => table.restorable) ?? [];
  const allRestoreTablesSelected = restorableBackupTables.length > 0
    && selectedRestoreTables.length === restorableBackupTables.length;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={Settings2}
        eyebrow="System settings"
        title="مرکز تنظیمات"
        description="مدیریت یکپارچهٔ پیکربندی و اطلاعات سامانه"
        actions={tab !== 'backup' && tab !== 'events' ? (
          <EffectAction
            type="button"
            onClick={saveCurrentTab}
            disabled={saving}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
          </EffectAction>
        ) : undefined}
      />

      <AnimatedTabsEffect
        ariaLabel="بخش‌های تنظیمات"
        className="settings-tabs theme-aligned-tabs"
        activeId={tab}
        onChange={(next) => setTab(next as SettingsTabId)}
        items={settingsTabs.map((item) => ({
          id: item.id,
          label: language === 'en' ? item.labelEn : item.label,
          description: language === 'en' ? item.descriptionEn : item.description,
          icon: React.createElement(item.icon, { className: 'h-4 w-4' }),
        }))}
      />

      {tab === 'company' && (
        <SettingsSection
          title="اطلاعات شرکت و لوگو"
          description="نام، شعار، اطلاعات تماس و نشان‌های بصری شرکت را مدیریت کنید."
          icon={Building2}
        >
        <EffectTabPanel className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">نام فارسی شرکت</label>
            <input value={settings.company.name_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, name_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">نام انگلیسی شرکت</label>
            <input dir="ltr" value={settings.company.name_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, name_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">شعار سازمانی</label>
            <input value={settings.company.slogan_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, slogan_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">شعار سازمانی (انگلیسی)</label>
            <input dir="ltr" value={settings.company.slogan_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, slogan_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">آدرس کارخانه</label>
            <input value={settings.company.factory_address_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, factory_address_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">تلفن کارخانه</label>
            <input dir="ltr" value={settings.company.factory_phone} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, factory_phone: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">آدرس دفتر مرکزی</label>
            <input value={settings.company.office_address_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, office_address_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">تلفن دفتر مرکزی</label>
            <input dir="ltr" value={settings.company.office_phone || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, office_phone: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">شماره امور بازرگانی</label>
            <input dir="ltr" value={settings.company.commercial_phone || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, commercial_phone: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">متن کپی‌رایت فوتر</label>
            <input value={settings.company.footer_note_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, footer_note_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">آخرین به‌روزرسانی کاتالوگ (فارسی)</label>
            <input value={settings.company.last_updated_fa || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, last_updated_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">آخرین به‌روزرسانی کاتالوگ (انگلیسی)</label>
            <input dir="ltr" value={settings.company.last_updated_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, last_updated_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">استانداردهای قابل نمایش در فوتر (فارسی)</label>
            <input value={settings.company.standards_fa || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, standards_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">استانداردهای قابل نمایش در فوتر (انگلیسی)</label>
            <input dir="ltr" value={settings.company.standards_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, standards_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div className="sm:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <MediaUrlField
                label="لوگوی اصلی سایت (تصویر یا فایل متحرک)"
                value={settings.company.logo_url || ''}
                onChange={(url) => setSettings({ ...settings, company: { ...settings.company, logo_url: url } })}
                folder="logos"
                showAnimatedPresets
              />
              <MediaUrlField
                label="نشان کوچک و لوگوی سربرگ / سایدبار"
                value={settings.company.logo_small_url || ''}
                onChange={(url) => setSettings({
                  ...settings,
                  company: { ...settings.company, logo_small_url: url },
                  logos: {
                    ...(settings.logos || {}),
                    navbar: url,
                    admin_sidebar: url,
                  },
                })}
                folder="logos"
                placeholder="/storage/logos/logo-small.png"
                showAnimatedPresets
              />
            </div>
          </div>
        </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'social' && (
        <SettingsSection
          title="نوار تماس و شبکه‌های اجتماعی"
          description="راه‌های ارتباطی و پیوندهای شبکه‌های اجتماعی قابل‌نمایش در سایت."
          icon={Share2}
        >
        <EffectTabPanel className="space-y-4 p-5">
          <div>
            <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
              <input
                type="checkbox"
                checked={settings.site.info_bar_enabled ?? true}
                onChange={(e) => setSettings({ ...settings, site: { ...settings.site, info_bar_enabled: e.target.checked } })}
              />
              <span>نمایش نوار باریک تماس و شبکه‌های اجتماعی در سربرگ سایت</span>
            </label>
            <p className="mt-2 text-xs leading-6 text-(--theme-text-muted)">
              برای هر شبکه می‌توانید نام، لینک، آیکن و وضعیت نمایش را جداگانه تنظیم کنید. رنگ آیکن‌ها به‌طور پیش‌فرض با تم همگام است و می‌توانید برای هر مورد رنگ عادی و هاور مستقل انتخاب کنید.
              گزینهٔ واتساپ در فهرست آیکن‌ها موجود است.
            </p>
          </div>

          <div className="space-y-3 border-t border-(--theme-border) pt-4">
            <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 lg:grid-cols-[minmax(8rem,1fr)_minmax(12rem,2fr)_minmax(9rem,1fr)_auto_auto]">
              <span className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-sm text-(--theme-text)">
                تلفن
              </span>
              <input
                aria-label="شماره تلفن نوار بالای صفحه"
                dir="ltr"
                type="tel"
                value={settings.site.info_bar_phone || settings.company.commercial_phone || ''}
                onChange={(event) => setSettings({
                  ...settings,
                  site: { ...settings.site, info_bar_phone: event.target.value },
                })}
                className="min-w-0 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
              />
              <div
                className="flex min-h-9 min-w-0 items-center gap-2 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5"
                style={{
                  color: settings.site.info_bar_phone_sync_with_theme !== false
                    ? 'var(--theme-header-ink)'
                    : settings.site.info_bar_phone_icon_color || DEFAULT_INFO_BAR_ICON_COLOR,
                }}
              >
                <DynamicLucideIcon name={settings.site.info_bar_phone_icon || 'Phone'} className="h-4 w-4 shrink-0" />
                <SearchableSelect
                  ariaLabel="آیکن شماره تلفن"
                  value={settings.site.info_bar_phone_icon || 'Phone'}
                  onChange={(value) => setSettings({
                    ...settings,
                    site: { ...settings.site, info_bar_phone_icon: value },
                  })}
                  options={Object.entries(LUCIDE_ICON_REGISTRY).map(([name, entry]) => ({ value: name, label: entry.label }))}
                  compact
                  portal
                  className="min-w-0 flex-1"
                  buttonClassName="border-0! bg-transparent! px-1! shadow-none!"
                />
              </div>
              <label className="flex items-center gap-2 whitespace-nowrap text-xs text-(--theme-text)">
                <input
                  type="checkbox"
                  checked={settings.site.info_bar_phone_enabled !== false}
                  onChange={(event) => setSettings({
                    ...settings,
                    site: { ...settings.site, info_bar_phone_enabled: event.target.checked },
                  })}
                  className="accent-(--theme-primary)"
                />
                <span>نمایش</span>
              </label>
              <span aria-hidden="true" className="h-9 w-9" />
            </div>
            <div className="grid gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 sm:grid-cols-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-(--theme-text)">
                <input
                  type="checkbox"
                  checked={settings.site.info_bar_phone_sync_with_theme !== false}
                  onChange={(event) => updateSiteSettings({
                    info_bar_phone_sync_with_theme: event.target.checked,
                  })}
                  className="accent-(--theme-primary)"
                />
                <span>همگام‌سازی رنگ آیکن تلفن با تم</span>
              </label>
              {settings.site.info_bar_phone_sync_with_theme === false && (
                <>
                  <ColorPicker
                    label="رنگ آیکن تلفن"
                    value={settings.site.info_bar_phone_icon_color || DEFAULT_INFO_BAR_ICON_COLOR}
                    onChange={(info_bar_phone_icon_color) => updateSiteSettings({ info_bar_phone_icon_color })}
                  />
                  <ColorPicker
                    label="رنگ هاور آیکن تلفن"
                    value={settings.site.info_bar_phone_hover_color || DEFAULT_INFO_BAR_ICON_HOVER_COLOR}
                    onChange={(info_bar_phone_hover_color) => updateSiteSettings({ info_bar_phone_hover_color })}
                  />
                </>
              )}
            </div>
            {(settings.site.social_links ?? []).map((link) => (
              <div key={link.id} className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
                <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-[minmax(8rem,1fr)_minmax(12rem,2fr)_minmax(9rem,1fr)_auto_auto]">
                  <input
                    aria-label="نام شبکه اجتماعی"
                    value={link.name}
                    onChange={(event) => updateSocialLink(link.id, { name: event.target.value })}
                    placeholder="نام شبکه"
                    className="min-w-0 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                  <input
                    aria-label={`پیوند ${link.name}`}
                    dir="ltr"
                    type="url"
                    value={link.url}
                    onChange={(event) => updateSocialLink(link.id, { url: event.target.value })}
                    placeholder="https://..."
                    className="min-w-0 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                  <div
                    className="flex min-h-9 min-w-0 items-center gap-2 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5"
                    style={{
                      color: link.sync_with_theme === false
                        ? link.icon_color || DEFAULT_INFO_BAR_ICON_COLOR
                        : 'var(--theme-header-ink)',
                    }}
                  >
                    <DynamicLucideIcon name={link.icon} fallback="Globe" className="h-4 w-4 shrink-0" />
                    <SearchableSelect
                      ariaLabel={`آیکن ${link.name}`}
                      value={link.icon}
                      onChange={(value) => updateSocialLink(link.id, { icon: value })}
                      options={Object.entries(LUCIDE_ICON_REGISTRY).map(([name, entry]) => ({ value: name, label: entry.label }))}
                      compact
                      portal
                      className="min-w-0 flex-1"
                      buttonClassName="border-0! bg-transparent! px-1! shadow-none!"
                    />
                  </div>
                  <label className="flex items-center gap-2 whitespace-nowrap text-xs text-(--theme-text)">
                    <input
                      type="checkbox"
                      checked={link.is_active}
                      onChange={(event) => updateSocialLink(link.id, { is_active: event.target.checked })}
                      className="accent-(--theme-primary)"
                    />
                    <span>نمایش</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => updateSiteSettings({
                      social_links: (settings.site.social_links ?? []).filter((item) => item.id !== link.id),
                    })}
                    aria-label={`حذف ${link.name}`}
                    className="grid h-9 w-9 place-items-center rounded-lg text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-(--theme-text)">
                    <input
                      type="checkbox"
                      checked={link.sync_with_theme !== false}
                      onChange={(event) => updateSocialLink(link.id, { sync_with_theme: event.target.checked })}
                      className="accent-(--theme-primary)"
                      aria-label={`همگام‌سازی رنگ آیکن ${link.name} با تم`}
                    />
                    <span>همگام با تم</span>
                  </label>
                  {link.sync_with_theme === false && (
                    <>
                      <ColorPicker
                        label={`رنگ آیکن ${link.name}`}
                        value={link.icon_color || DEFAULT_INFO_BAR_ICON_COLOR}
                        onChange={(icon_color) => updateSocialLink(link.id, { icon_color })}
                      />
                      <ColorPicker
                        label={`رنگ هاور ${link.name}`}
                        value={link.hover_color || DEFAULT_INFO_BAR_ICON_HOVER_COLOR}
                        onChange={(hover_color) => updateSocialLink(link.id, { hover_color })}
                      />
                    </>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const links = settings.site.social_links ?? [];
                const id = Math.max(Date.now(), ...links.map((link) => link.id)) + 1;
                setSettings({
                  ...settings,
                  site: {
                    ...settings.site,
                    social_links: [
                      ...links,
                      {
                        id,
                        name: 'شبکه اجتماعی جدید',
                        url: '',
                        icon: 'Globe',
                        is_active: true,
                        sync_with_theme: true,
                        icon_color: DEFAULT_INFO_BAR_ICON_COLOR,
                        hover_color: DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
                      },
                    ],
                  },
                });
              }}
              disabled={(settings.site.social_links?.length ?? 0) >= 12}
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-(--theme-border-strong) px-3 py-2 text-xs font-semibold text-(--theme-text-muted) transition-colors hover:border-(--theme-primary-ink) hover:text-(--theme-primary-ink) disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              افزودن شبکه اجتماعی
            </button>
          </div>
        </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'logs' && (
        <SettingsSection
          title="نگهداری لاگ‌های فعالیت"
          description="تعیین کنید گزارش‌های فعالیت تا چه مدت در سامانه باقی بمانند."
          icon={ScrollText}
        >
        <EffectTabPanel className="space-y-4 p-5">
          <div>
            <h2 className="text-sm font-bold text-(--theme-text)">مدت نگهداری لاگ‌های فعالیت</h2>
            <p className="mt-1 text-xs leading-6 text-(--theme-text-muted)">
              پاک‌سازی خودکار روزانه اجرا می‌شود و گزارش‌های قدیمی‌تر از بازه انتخابی حذف می‌شوند. اجرای زمان‌بندی‌شده نیازمند فعال بودن زمان‌بند Laravel روی سرور است.
            </p>
          </div>
          <SearchableSelect
              label="حفظ لاگ‌ها برای"
              value={String(settings.logs?.activity_logs_retention_months ?? 12)}
              onChange={(value) =>
                setSettings({
                  ...settings,
                  logs: {
                    activity_logs_retention_months: Number(value) as 1 | 3 | 6 | 12,
                  },
                })
              }
              options={[
                { value: '1', label: '۱ ماه' },
                { value: '3', label: '۳ ماه' },
                { value: '6', label: '۶ ماه' },
                { value: '12', label: '۱ سال' },
              ]}
              compact
              className="max-w-md"
          />
        </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'mobile_nav' && (
        <SettingsSection
          title="منوی فوری موبایل"
          description="منوی کشویی قابل تنظیم در موبایل"
          icon={Smartphone}
        >
          <EffectTabPanel className="space-y-4 p-5">
            <p className="text-xs leading-6 text-(--theme-text-muted)">
              این منوی کشویی از لبهٔ چپ در همهٔ صفحات عمومی، از جمله صفحهٔ خانه، در حالت موبایل نمایش داده می‌شود؛ منوی فوری کناری دسکتاپ جداگانه باقی می‌ماند.
            </p>
            <div className="space-y-3">
              {(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV).map((item, index) => (
                <div key={item.id} className="grid gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 md:grid-cols-[auto_minmax(8rem,1fr)_minmax(8rem,1fr)_minmax(10rem,1.4fr)_minmax(8rem,1fr)_auto]">
                  <label className="flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={item.is_active}
                      onChange={(event) => {
                        const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                        next[index] = { ...item, is_active: event.target.checked };
                        setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                      }}
                      className="h-4 w-4 accent-(--theme-primary)"
                      aria-label={`فعال بودن ${item.label_fa}`}
                    />
                  </label>
                  <input
                    value={item.label_fa}
                    onChange={(event) => {
                      const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                      next[index] = { ...item, label_fa: event.target.value };
                      setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                    }}
                    placeholder="نام فارسی"
                    className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                  />
                  <input
                    dir="ltr"
                    value={item.label_en}
                    onChange={(event) => {
                      const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                      next[index] = { ...item, label_en: event.target.value };
                      setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                    }}
                    placeholder="English name"
                    className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                  />
                  <SearchableSelect
                    ariaLabel={`آیکن ${item.label_fa}`}
                    value={item.icon}
                    onChange={(icon) => {
                      const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                      next[index] = { ...item, icon };
                      setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                    }}
                    options={Object.entries(LUCIDE_ICON_REGISTRY).map(([name, entry]) => ({ value: name, label: entry.label }))}
                    compact
                    portal
                  />
                  <input
                    dir="ltr"
                    value={item.href}
                    onChange={(event) => {
                      const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                      next[index] = { ...item, href: event.target.value };
                      setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                    }}
                    placeholder="/projects"
                    className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                  />
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                      }}
                      className="rounded-md p-2 text-(--theme-text-muted) disabled:opacity-30"
                      aria-label="بالا بردن آیتم"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === (settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV).length - 1}
                      onClick={() => {
                        const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                        [next[index + 1], next[index]] = [next[index], next[index + 1]];
                        setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                      }}
                      className="rounded-md p-2 text-(--theme-text-muted) disabled:opacity-30"
                      aria-label="پایین آوردن آیتم"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV).filter((_, itemIndex) => itemIndex !== index);
                        setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                      }}
                      className="rounded-md p-2 text-red-600"
                      aria-label={`حذف ${item.label_fa}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV).length < 12 && (
              <button
                type="button"
                onClick={() => {
                  const next = [...(settings.site.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)];
                  next.push({
                    id: `item-${Date.now()}`,
                    label_fa: 'آیتم جدید',
                    label_en: 'New item',
                    icon: 'Compass',
                    href: '/',
                    is_active: true,
                    sort_order: next.length,
                  });
                  setSettings({ ...settings, site: { ...settings.site, mobile_quick_nav: next } });
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink)"
              >
                <Plus className="h-4 w-4" />
                افزودن آیتم
              </button>
            )}
          </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'email' && (
        <SettingsSection
          title="تنظیمات ایمیل (SMTP)"
          description="پیکربندی اتصال ایمیل و ارسال پیام آزمایشی. قالب‌های رویدادها در بخش ایونت‌ها مدیریت می‌شوند."
          icon={Mail}
        >
        <EffectTabPanel className="space-y-6 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <input dir="ltr" placeholder="SMTP Host" value={settings.email.smtp_host} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, smtp_host: e.target.value } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input dir="ltr" type="number" placeholder="Port" value={settings.email.smtp_port} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, smtp_port: Number(e.target.value) } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input dir="ltr" placeholder="SMTP Username" value={settings.email.smtp_user} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, smtp_user: e.target.value } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input dir="ltr" type="password" placeholder="رمز عبور جدید SMTP (ذخیره رمزنگاری‌شده AES-256)" value={smtpPassPlain} onChange={(e) => setSmtpPassPlain(e.target.value)} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input dir="ltr" type="email" placeholder="آدرس فرستنده" value={settings.email.from_address} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, from_address: e.target.value } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input placeholder="نام فرستنده" value={settings.email.from_name} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, from_name: e.target.value } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          </div>
          <div className="flex flex-wrap gap-3 border-t border-(--theme-border) pt-4">
            <input dir="ltr" type="email" placeholder="آدرس دریافت‌کننده برای آزمون" value={emailTestAddress} onChange={(e) => setEmailTestAddress(e.target.value)} className="min-w-64 flex-1 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <button type="button" onClick={testEmail} disabled={testingEmail || !emailTestAddress} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:opacity-50">
              {testingEmail ? 'در حال ارسال...' : 'ارسال ایمیل آزمایشی'}
            </button>
          </div>
        </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'sms' && (
        <SettingsSection
          title="تنظیمات پنل پیامک"
          description="تنظیم اتصال سرویس‌دهندهٔ پیامک؛ ارسال خودکار هر رویداد جداگانه در بخش ایونت‌ها کنترل می‌شود."
          icon={MessageSquareText}
        >
        <EffectTabPanel className="grid gap-4 p-5 sm:grid-cols-2">
          <SearchableSelect
            label="انتخاب سامانه پیامکی"
            options={[
              { value: 'kavenegar', label: 'کاوه‌نگار (Kavenegar)' },
              { value: 'smsir', label: 'اس‌ام‌اس دات آی‌آر (SMS.ir)' },
              { value: 'melipayamak', label: 'ملی پیامک (Melipayamak)' },
            ]}
            value={settings.sms.provider}
            onChange={(v) => setSettings({ ...settings, sms: { ...settings.sms, provider: v as SmsProvider } })}
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">شماره خط ارسال‌کننده</label>
            <input dir="ltr" value={settings.sms.sender_line} onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, sender_line: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">کلید API جدید (رمزنگاری AES-256 در دیتابیس)</label>
            <input dir="ltr" type="password" placeholder="API Key..." value={smsKeyPlain} onChange={(e) => setSmsKeyPlain(e.target.value)} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
            <input type="checkbox" checked={settings.sms.enabled} onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, enabled: e.target.checked } })} className="accent-(--theme-primary)" />
            <span>سرویس ارسال پیامک فعال باشد</span>
          </label>
          <p className="text-xs leading-5 text-(--theme-text-muted) sm:col-span-2">
            این گزینه فقط دسترسی به سرویس پیامک را فعال می‌کند. روشن یا خاموش‌کردن پیامک برای ورود، RFQ و سایر رویدادها در بخش ایونت‌ها انجام می‌شود.
          </p>
        </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'events' && <NotificationEventsPanel addToast={addToast} />}

      {tab === 'map_seo' && (
        <SettingsSection
          title="نقشه، سئو و تنظیمات سایت"
          description="تنظیم موقعیت کارخانه، اطلاعات موتورهای جستجو و رفتار عمومی سایت."
          icon={MapPinned}
        >
        <EffectTabPanel className="grid gap-4 p-5 sm:grid-cols-2">
          <input value={settings.site.header_cta_text_fa || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, header_cta_text_fa: e.target.value } })} placeholder="متن دکمه اصلی هدر (فارسی)" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input dir="ltr" value={settings.site.header_cta_text_en || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, header_cta_text_en: e.target.value } })} placeholder="Header CTA text (English)" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input dir="ltr" value={settings.site.header_cta_url || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, header_cta_url: e.target.value } })} placeholder="Header CTA URL" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input value={settings.seo.site_title} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, site_title: e.target.value } })} placeholder="عنوان سئو سایت (فارسی)" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input dir="ltr" value={settings.seo.site_title_en || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, site_title_en: e.target.value } })} placeholder="SEO site title (English)" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <textarea value={settings.seo.meta_description || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, meta_description: e.target.value } })} placeholder="توضیحات متای سایت (فارسی)" rows={3} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <textarea dir="ltr" value={settings.seo.meta_description_en || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, meta_description_en: e.target.value } })} placeholder="Meta description (English)" rows={3} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input value={settings.seo.keywords || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, keywords: e.target.value } })} placeholder="کلمات کلیدی (فارسی)" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input dir="ltr" value={settings.seo.keywords_en || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, keywords_en: e.target.value } })} placeholder="SEO keywords (English)" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <SearchableSelect
              label="سیاست نمایه‌سازی موتورهای جستجو"
              value={settings.seo.robots || 'index,follow'}
              onChange={(value) => setSettings({ ...settings, seo: { ...settings.seo, robots: value as SiteSettings['seo']['robots'] } })}
              options={[
                { value: 'index,follow', label: 'نمایه‌سازی و دنبال‌کردن پیوندها' },
                { value: 'noindex,follow', label: 'عدم نمایه‌سازی، دنبال‌کردن پیوندها' },
                { value: 'noindex,nofollow', label: 'عدم نمایه‌سازی و دنبال‌کردن پیوندها' },
              ]}
              compact
          />
          <div className="sm:col-span-2">
            <MediaUrlField
              label="تصویر پیش‌نمایش اشتراک‌گذاری و شبکه‌های اجتماعی (OG Image)"
              value={settings.seo.meta_image || ''}
              onChange={(url) => setSettings({ ...settings, seo: { ...settings.seo, meta_image: url } })}
              folder="seo"
              accept=".jpg,.jpeg,.png,.webp"
              placeholder="/storage/logos/logo-main.png"
            />
          </div>
          <input type="number" step="0.0001" dir="ltr" value={settings.map.factory_lat} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, factory_lat: Number(e.target.value) } })} placeholder="Lat" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input type="number" step="0.0001" dir="ltr" value={settings.map.factory_lng} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, factory_lng: Number(e.target.value) } })} placeholder="Lng" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <label className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300 sm:col-span-2">
            <input type="checkbox" checked={settings.site.maintenance_mode} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, maintenance_mode: e.target.checked } })} className="accent-amber-600" />
            <span>فعال‌سازی حالت نگهداری موقت سایت (Maintenance Mode) برای بازدیدکنندگان عمومی</span>
          </label>
          <input value={settings.site.maintenance_message_fa || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, maintenance_message_fa: e.target.value } })} placeholder="پیام حالت نگهداری" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
            <input type="checkbox" checked={settings.site.allow_registration} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, allow_registration: e.target.checked } })} className="accent-(--theme-primary)" />
            <span>اجازهٔ ثبت‌نام کاربران جدید</span>
          </label>
        </EffectTabPanel>
        </SettingsSection>
      )}

      {tab === 'backup' && (
        <SettingsSection
          title="پشتیبان‌گیری و بازیابی پایگاه‌داده"
          description="دریافت نسخهٔ کامل یا انتخابی و بازیابی کنترل‌شده از فایل پشتیبان."
          icon={Database}
        >
        {isSuperAdmin ? (
          <div className="space-y-4 p-5">
            <EffectTabPanel className="space-y-4 rounded-xl border border-amber-300/70 bg-amber-50/80 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
                <div>
                  <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">فایل پشتیبان شامل اطلاعات حساس است</h2>
                  <p className="mt-1 text-xs leading-6 text-amber-900/80 dark:text-amber-200/80">
                    فایل کامل می‌تواند شامل حساب‌ها، هش رمز عبور و تنظیمات رمزگذاری‌شده باشد. آن را فقط در محل امن نگه دارید. نشست‌ها و توکن‌های ورود عمداً در فایل قرار نمی‌گیرند.
                  </p>
                </div>
              </div>
            </EffectTabPanel>

            <div className="grid gap-4 xl:grid-cols-2">
              <SettingsSection
                title="ساخت فایل پشتیبان"
                description="همهٔ جدول‌ها یا فقط جدول‌های انتخاب‌شده را در قالب JSON دریافت کنید."
                icon={Download}
                nested
              >
              <EffectTabPanel className="space-y-4 p-4 sm:p-5">

                <div className="flex flex-wrap items-center justify-between gap-2 border-y border-(--theme-border) py-3">
                  <p className="text-xs font-semibold text-(--theme-text-muted)">
                    {loadingBackupTables ? 'در حال خواندن فهرست جدول‌ها...' : `${selectedBackupTables.length} از ${backupTables.length} جدول انتخاب شده`}
                  </p>
                  <button
                    type="button"
                    disabled={loadingBackupTables || backupTables.length === 0}
                    onClick={() => setSelectedBackupTables(allBackupTablesSelected ? [] : backupTables.map((table) => table.name))}
                    className="text-xs font-bold text-(--theme-primary-ink) hover:underline disabled:opacity-50"
                  >
                    {allBackupTablesSelected ? 'لغو انتخاب همه' : 'انتخاب همهٔ جدول‌ها'}
                  </button>
                </div>

                <div className="grid max-h-72 gap-1 overflow-y-auto sm:grid-cols-2">
                  {backupTables.map((table) => (
                    <label key={table.name} className="flex min-w-0 cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 transition hover:bg-(--theme-surface-muted)">
                      <input
                        type="checkbox"
                        checked={selectedBackupTables.includes(table.name)}
                        onChange={() => setSelectedBackupTables((current) => current.includes(table.name)
                          ? current.filter((name) => name !== table.name)
                          : [...current, table.name])}
                        className="mt-1 h-4 w-4 shrink-0 accent-(--theme-primary)"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-(--theme-text)">{table.label_fa}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{table.label_en} · {table.name}</span>
                        {table.sensitive && <span className="mt-1 inline-block text-[9px] font-semibold text-amber-700 dark:text-amber-300">حساس / Sensitive</span>}
                      </span>
                    </label>
                  ))}
                  {!loadingBackupTables && backupTables.length === 0 && (
                    <p className="col-span-full py-8 text-center text-xs text-(--theme-text-muted)">جدولی برای پشتیبان‌گیری پیدا نشد.</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void downloadBackup()}
                  disabled={downloadingBackup || loadingBackupTables || selectedBackupTables.length === 0}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-sm font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  {downloadingBackup
                    ? 'در حال آماده‌سازی فایل...'
                    : allBackupTablesSelected
                      ? 'دانلود پشتیبان کامل'
                      : `دانلود پشتیبان ${selectedBackupTables.length} جدول`}
                </button>
              </EffectTabPanel>
              </SettingsSection>

              <SettingsSection
                title="بازیابی از فایل پشتیبان"
                description="فایل JSON را بررسی کنید و بازیابی کامل یا انتخابی انجام دهید."
                icon={RotateCcw}
                nested
              >
              <EffectTabPanel className="space-y-4 p-4 sm:p-5">

                <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-(--theme-border-strong) bg-(--theme-surface-muted) px-4 py-5 text-center transition hover:border-(--theme-primary-ink) hover:bg-(--theme-surface)">
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={(event) => {
                      void inspectBackupFile(event.target.files?.[0]);
                      event.currentTarget.value = '';
                    }}
                  />
                  <FileUp className="h-5 w-5 text-(--theme-primary-ink)" />
                  <span className="text-xs font-bold text-(--theme-text)">{inspectingBackup ? 'در حال بررسی فایل...' : 'انتخاب فایل JSON پشتیبان'}</span>
                  <span className="max-w-full truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{restoreFile?.name ?? 'Parspolad database backup · JSON'}</span>
                </label>

                {backupInspection && (
                  <div className="space-y-3">
                    <div className={`rounded-xl border p-3 text-xs leading-5 ${backupInspection.complete
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'}`}>
                      <p className="font-bold">
                        {backupInspection.complete ? 'پشتیبان کامل و سازگار' : 'فایل جزئی یا قدیمی'}
                        <span className="ms-2 font-normal">{backupInspection.table_count} جدول</span>
                      </p>
                      {backupInspection.created_at && (
                        <p className="mt-1" dir="ltr">{new Date(backupInspection.created_at).toLocaleString()}</p>
                      )}
                      {backupInspection.legacy && (
                        <p className="mt-1">این فایل از فرمت قدیمی ساخته شده؛ برخی جدول‌ها ممکن است قابل بازیابی نباشند.</p>
                      )}
                      {!backupInspection.complete && (
                        <p className="mt-1">
                          {backupInspection.missing_tables.length} جدول در فایل نیست و بازیابی نمی‌شود؛ فایل فقط داده‌های موجود در خودش را جایگزین می‌کند.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-(--theme-text-muted)">
                        {selectedRestoreTables.length} از {restorableBackupTables.length} جدول قابل بازیابی انتخاب شده
                      </p>
                      <button
                        type="button"
                        disabled={restorableBackupTables.length === 0}
                        onClick={() => setSelectedRestoreTables(allRestoreTablesSelected
                          ? []
                          : restorableBackupTables.map((table) => table.name))}
                        className="text-xs font-bold text-(--theme-primary-ink) hover:underline disabled:opacity-50"
                      >
                        {allRestoreTablesSelected ? 'لغو انتخاب همه' : 'انتخاب همهٔ جدول‌های قابل‌بازیابی'}
                      </button>
                    </div>

                    <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
                      {backupInspection.tables.map((table) => (
                        <label
                          key={table.name}
                          className={`flex min-w-0 items-start gap-2 rounded-lg px-2.5 py-2 ${table.restorable
                            ? 'cursor-pointer hover:bg-(--theme-surface-muted)'
                            : 'cursor-not-allowed opacity-50'}`}
                        >
                          <input
                            type="checkbox"
                            disabled={!table.restorable}
                            checked={selectedRestoreTables.includes(table.name)}
                            onChange={() => setSelectedRestoreTables((current) => current.includes(table.name)
                              ? current.filter((name) => name !== table.name)
                              : [...current, table.name])}
                            className="mt-1 h-4 w-4 shrink-0 accent-(--theme-primary)"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-(--theme-text)">{table.label_fa}</span>
                              <span className="shrink-0 text-[10px] tabular-nums text-(--theme-text-muted)">{table.row_count.toLocaleString('fa-IR')}</span>
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{table.label_en} · {table.name}</span>
                            {!table.restorable && table.error && <span className="mt-1 block text-[10px] text-red-600 dark:text-red-400">{table.error}</span>}
                          </span>
                        </label>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setRestoreDialogOpen(true)}
                      disabled={!restoreFile || selectedRestoreTables.length === 0 || restoringBackup}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                      بازیابی {selectedRestoreTables.length} جدول انتخاب‌شده
                    </button>
                  </div>
                )}
              </EffectTabPanel>
              </SettingsSection>
            </div>

            <ConfirmDialog
              open={restoreDialogOpen}
              onClose={() => setRestoreDialogOpen(false)}
              onConfirm={() => void restoreBackup()}
              title="تأیید جایگزینی اطلاعات"
              message={`اطلاعات فعلی ${selectedRestoreTables.length} جدول انتخاب‌شده به‌طور کامل جایگزین می‌شود؛ این عملیات ادغام نیست. در صورت خطا، تراکنش برمی‌گردد. پس از موفقیت همهٔ نشست‌ها باطل می‌شوند و باید دوباره وارد شوید. ادامه می‌دهید؟`}
              confirmLabel="جایگزینی و بازیابی"
              loading={restoringBackup}
            />
          </div>
        ) : (
          <EffectTabPanel className="m-5 rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-3 text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-5 w-5" />
              <p className="text-sm font-semibold">پشتیبان‌گیری و بازیابی فقط برای سوپرادمین فعال است.</p>
            </div>
          </EffectTabPanel>
        )}
        </SettingsSection>
      )}
    </div>
  );
};
