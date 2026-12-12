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
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import type { SiteSettings, SocialLinkSetting, SmsProvider } from '../../types/index.ts';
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
import { localizedText } from '../../utils/i18n.ts';

type SettingsTabId = 'company' | 'social' | 'email' | 'sms' | 'events' | 'map_seo' | 'backup' | 'logs';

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

export const SettingsAdminPage: React.FC = () => {
  const { addToast, fetchBootstrap, token, user, logout, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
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
          ? text('دریافت تنظیمات بیش از ۱۲ ثانیه طول کشید. اتصال سرور را بررسی و دوباره تلاش کنید.', 'Loading settings took more than 12 seconds. Check the server connection and try again.')
          : error instanceof Error ? error.message : text('دریافت تنظیمات ناموفق بود.', 'Failed to load settings.');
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
        if (active) addToast('error', error instanceof Error ? error.message : text('دریافت فهرست جدول‌های پشتیبان ناموفق بود.', 'Failed to load backup tables.'));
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
          <h1 className="text-lg font-bold text-(--theme-text)">{text('بارگذاری تنظیمات کامل نشد', 'Settings could not be loaded')}</h1>
          <p className="mt-2 text-sm leading-6 text-(--theme-text-muted)">{settingsLoadError}</p>
          <button
            type="button"
            onClick={() => setSettingsLoadAttempt((attempt) => attempt + 1)}
            className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
          >
            <RotateCcw className="h-4 w-4" />
            {text('تلاش دوباره', 'Try again')}
          </button>
        </div>
      );
    }
    return <PagePreloader label={text('در حال دریافت تنظیمات...', 'Loading settings...')} />;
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
      addToast('success', text('تنظیمات این بخش با موفقیت ذخیره شد.', 'Settings saved successfully.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره تنظیمات ناموفق بود.', 'Failed to save settings.'));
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
      addToast('success', text('ایمیل آزمایشی ارسال شد.', 'Test email sent.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ارسال ایمیل آزمایشی ناموفق بود.', 'Failed to send test email.'));
    } finally {
      setTestingEmail(false);
    }
  };

  const downloadBackup = async () => {
    if (selectedBackupTables.length === 0) {
      addToast('error', text('برای پشتیبان‌گیری حداقل یک جدول انتخاب کنید.', 'Select at least one table to back up.'));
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
        ? text('نسخهٔ پشتیبان کامل پایگاه‌داده دانلود شد.', 'Full database backup downloaded.')
        : isEnglish
          ? `Backup of ${selectedBackupTables.length} tables downloaded.`
          : `نسخهٔ پشتیبان ${selectedBackupTables.length} جدول دانلود شد.`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('دریافت فایل پشتیبان ناموفق بود.', 'Failed to download backup file.'));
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
      addToast('success', isEnglish
        ? `File inspected; ${result.data.tables.length} tables found.`
        : `فایل بررسی شد؛ ${result.data.tables.length} جدول در آن شناسایی شد.`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('بررسی فایل پشتیبان ناموفق بود.', 'Failed to inspect backup file.'));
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
      addToast('success', isEnglish
        ? `${result.restored_tables.length} tables restored. Sign in again to continue securely.`
        : `بازیابی ${result.restored_tables.length} جدول انجام شد. برای ورود امن، دوباره وارد سامانه شوید.`);
      await logout();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('بازیابی پایگاه‌داده ناموفق بود.', 'Failed to restore the database.'));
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
        title={text('مرکز تنظیمات', 'Settings center')}
        description={text('مدیریت یکپارچهٔ پیکربندی و اطلاعات سامانه', 'Manage system configuration and information in one place.')}
        actions={tab !== 'backup' && tab !== 'events' ? (
          <EffectAction
            type="button"
            onClick={saveCurrentTab}
            disabled={saving}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? text('در حال ذخیره...', 'Saving...') : text('ذخیره تنظیمات', 'Save settings')}</span>
          </EffectAction>
        ) : undefined}
      />

      <AnimatedTabsEffect
        ariaLabel={text('بخش‌های تنظیمات', 'Settings sections')}
        className="settings-tabs theme-aligned-tabs"
        activeId={tab}
        onChange={(next) => setTab(next as SettingsTabId)}
        items={settingsTabs.map((item) => ({
          id: item.id,
          label: isEnglish ? item.labelEn : item.label,
          description: isEnglish ? item.descriptionEn : item.description,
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
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام فارسی شرکت', 'Company name (Persian)')}</label>
            <input value={settings.company.name_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, name_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام انگلیسی شرکت', 'Company name (English)')}</label>
            <input dir="ltr" value={settings.company.name_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, name_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شعار سازمانی', 'Company slogan (Persian)')}</label>
            <input value={settings.company.slogan_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, slogan_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شعار سازمانی (انگلیسی)', 'Company slogan (English)')}</label>
            <input dir="ltr" value={settings.company.slogan_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, slogan_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('آدرس کارخانه', 'Factory address (Persian)')}</label>
            <input value={settings.company.factory_address_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, factory_address_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">Factory address (English)</label>
            <input dir="ltr" value={settings.company.factory_address_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, factory_address_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('تلفن کارخانه', 'Factory phone')}</label>
            <input dir="ltr" value={settings.company.factory_phone} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, factory_phone: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('آدرس دفتر مرکزی', 'Head office address (Persian)')}</label>
            <input value={settings.company.office_address_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, office_address_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">Head office address (English)</label>
            <input dir="ltr" value={settings.company.office_address_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, office_address_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('تلفن دفتر مرکزی', 'Head office phone')}</label>
            <input dir="ltr" value={settings.company.office_phone || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, office_phone: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شماره امور بازرگانی', 'Commercial phone')}</label>
            <input dir="ltr" value={settings.company.commercial_phone || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, commercial_phone: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('متن کپی‌رایت فوتر', 'Footer copyright text (Persian)')}</label>
            <input value={settings.company.footer_note_fa} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, footer_note_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('آخرین به‌روزرسانی کاتالوگ (فارسی)', 'Catalog last updated (Persian)')}</label>
            <input value={settings.company.last_updated_fa || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, last_updated_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('آخرین به‌روزرسانی کاتالوگ (انگلیسی)', 'Catalog last updated (English)')}</label>
            <input dir="ltr" value={settings.company.last_updated_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, last_updated_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('استانداردهای قابل نمایش در فوتر (فارسی)', 'Footer standards (Persian)')}</label>
            <input value={settings.company.standards_fa || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, standards_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('استانداردهای قابل نمایش در فوتر (انگلیسی)', 'Footer standards (English)')}</label>
            <input dir="ltr" value={settings.company.standards_en || ''} onChange={(e) => setSettings({ ...settings, company: { ...settings.company, standards_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          </div>
          <div className="sm:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <MediaUrlField
                label={text('لوگوی اصلی سایت (تصویر یا فایل متحرک)', 'Main site logo (image or animated file)')}
                value={settings.company.logo_url || ''}
                onChange={(url) => setSettings({ ...settings, company: { ...settings.company, logo_url: url } })}
                folder="logos"
                showAnimatedPresets
              />
              <MediaUrlField
                label={text('نشان کوچک و لوگوی سربرگ / سایدبار', 'Small mark and header / sidebar logo')}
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
              <span>{text('نمایش نوار باریک تماس و شبکه‌های اجتماعی در سربرگ سایت', 'Show the contact and social links bar in the site header')}</span>
            </label>
            <p className="mt-2 text-xs leading-6 text-(--theme-text-muted)">
              {text('برای هر شبکه می‌توانید نام، لینک، آیکن و وضعیت نمایش را جداگانه تنظیم کنید. رنگ آیکن‌ها به‌طور پیش‌فرض با تم همگام است و می‌توانید برای هر مورد رنگ عادی و هاور مستقل انتخاب کنید. گزینهٔ واتساپ در فهرست آیکن‌ها موجود است.', 'Configure each social link, icon, and visibility separately. Icon colors follow the theme by default; you can set normal and hover colors per item. WhatsApp is available in the icon list.')}
            </p>
          </div>

          <div className="space-y-3 border-t border-(--theme-border) pt-4">
            <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 lg:grid-cols-[minmax(8rem,1fr)_minmax(12rem,2fr)_minmax(9rem,1fr)_auto_auto]">
              <span className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-sm text-(--theme-text)">
                {text('تلفن', 'Phone')}
              </span>
              <input
                aria-label={text('شماره تلفن نوار بالای صفحه', 'Header bar phone number')}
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
                  ariaLabel={text('آیکن شماره تلفن', 'Phone icon')}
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
                <span>{text('نمایش', 'Show')}</span>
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
                <span>{text('همگام‌سازی رنگ آیکن تلفن با تم', 'Match phone icon color to theme')}</span>
              </label>
              {settings.site.info_bar_phone_sync_with_theme === false && (
                <>
                  <ColorPicker
                    label={text('رنگ آیکن تلفن', 'Phone icon color')}
                    value={settings.site.info_bar_phone_icon_color || DEFAULT_INFO_BAR_ICON_COLOR}
                    onChange={(info_bar_phone_icon_color) => updateSiteSettings({ info_bar_phone_icon_color })}
                  />
                  <ColorPicker
                    label={text('رنگ هاور آیکن تلفن', 'Phone icon hover color')}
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
                    aria-label={text('نام شبکه اجتماعی', 'Social network name')}
                    value={link.name}
                    onChange={(event) => updateSocialLink(link.id, { name: event.target.value })}
                    placeholder={text('نام شبکه', 'Network name')}
                    className="min-w-0 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                  <input
                    aria-label={`${text('پیوند', 'Link')} ${link.name}`}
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
                      ariaLabel={`${text('آیکن', 'Icon')} ${link.name}`}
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
                    <span>{text('نمایش', 'Show')}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => updateSiteSettings({
                      social_links: (settings.site.social_links ?? []).filter((item) => item.id !== link.id),
                    })}
                    aria-label={`${text('حذف', 'Delete')} ${link.name}`}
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
                      aria-label={`${text('همگام‌سازی رنگ آیکن', 'Match icon color for')} ${link.name} ${text('با تم', 'to theme')}`}
                    />
                    <span>{text('همگام با تم', 'Match theme')}</span>
                  </label>
                  {link.sync_with_theme === false && (
                    <>
                      <ColorPicker
                        label={`${text('رنگ آیکن', 'Icon color')} ${link.name}`}
                        value={link.icon_color || DEFAULT_INFO_BAR_ICON_COLOR}
                        onChange={(icon_color) => updateSocialLink(link.id, { icon_color })}
                      />
                      <ColorPicker
                        label={`${text('رنگ هاور', 'Icon hover color')} ${link.name}`}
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
                        name: text('شبکه اجتماعی جدید', 'New social network'),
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
              {text('افزودن شبکه اجتماعی', 'Add social network')}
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
            <h2 className="text-sm font-bold text-(--theme-text)">{text('مدت نگهداری لاگ‌های فعالیت', 'Activity log retention period')}</h2>
            <p className="mt-1 text-xs leading-6 text-(--theme-text-muted)">
              {text('پاک‌سازی خودکار روزانه اجرا می‌شود و گزارش‌های قدیمی‌تر از بازه انتخابی حذف می‌شوند. اجرای زمان‌بندی‌شده نیازمند فعال بودن زمان‌بند Laravel روی سرور است.', 'Automatic cleanup runs daily and removes activity logs older than the selected period. Scheduled cleanup requires Laravel’s task scheduler to be active on the server.')}
            </p>
          </div>
          <SearchableSelect
              label={text('حفظ لاگ‌ها برای', 'Keep logs for')}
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
                { value: '1', label: text('۱ ماه', '1 month') },
                { value: '3', label: text('۳ ماه', '3 months') },
                { value: '6', label: text('۶ ماه', '6 months') },
                { value: '12', label: text('۱ سال', '1 year') },
              ]}
              compact
              className="max-w-md"
          />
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
            <input dir="ltr" type="password" placeholder={text('رمز عبور جدید SMTP (ذخیره رمزنگاری‌شده AES-256)', 'New SMTP password (encrypted with AES-256)')} value={smtpPassPlain} onChange={(e) => setSmtpPassPlain(e.target.value)} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input dir="ltr" type="email" placeholder={text('آدرس فرستنده', 'Sender email address')} value={settings.email.from_address} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, from_address: e.target.value } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <input placeholder={text('نام فرستنده', 'Sender name')} value={settings.email.from_name} onChange={(e) => setSettings({ ...settings, email: { ...settings.email, from_name: e.target.value } })} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          </div>
          <div className="flex flex-wrap gap-3 border-t border-(--theme-border) pt-4">
            <input dir="ltr" type="email" placeholder={text('آدرس دریافت‌کننده برای آزمون', 'Test recipient email address')} value={emailTestAddress} onChange={(e) => setEmailTestAddress(e.target.value)} className="min-w-64 flex-1 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
            <button type="button" onClick={testEmail} disabled={testingEmail || !emailTestAddress} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:opacity-50">
              {testingEmail ? text('در حال ارسال...', 'Sending...') : text('ارسال ایمیل آزمایشی', 'Send test email')}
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
            label={text('انتخاب سامانه پیامکی', 'SMS provider')}
            options={[
              { value: 'kavenegar', label: isEnglish ? 'Kavenegar' : 'کاوه‌نگار (Kavenegar)' },
              { value: 'smsir', label: 'SMS.ir' },
              { value: 'melipayamak', label: isEnglish ? 'Melipayamak' : 'ملی پیامک (Melipayamak)' },
            ]}
            value={settings.sms.provider}
            onChange={(v) => setSettings({ ...settings, sms: { ...settings.sms, provider: v as SmsProvider } })}
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شماره خط ارسال‌کننده', 'Sender line')}</label>
            <input dir="ltr" value={settings.sms.sender_line} onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, sender_line: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('کلید API جدید (رمزنگاری AES-256 در دیتابیس)', 'New API key (encrypted with AES-256 in the database)')}</label>
            <input dir="ltr" type="password" placeholder="API Key..." value={smsKeyPlain} onChange={(e) => setSmsKeyPlain(e.target.value)} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
            <input type="checkbox" checked={settings.sms.enabled} onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, enabled: e.target.checked } })} className="accent-(--theme-primary)" />
            <span>{text('سرویس ارسال پیامک فعال باشد', 'Enable SMS delivery')}</span>
          </label>
          <p className="text-xs leading-5 text-(--theme-text-muted) sm:col-span-2">
            {text('این گزینه فقط دسترسی به سرویس پیامک را فعال می‌کند. روشن یا خاموش‌کردن پیامک برای ورود، RFQ و سایر رویدادها در بخش ایونت‌ها انجام می‌شود.', 'This only enables the SMS provider. SMS for sign-in, RFQs, and other events is configured separately under Notification events.')}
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
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('متن دکمه اصلی هدر (فارسی)', 'Header primary button text (Persian)')}
            <input value={settings.site.header_cta_text_fa || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, header_cta_text_fa: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            Header CTA text (English)
            <input dir="ltr" value={settings.site.header_cta_text_en || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, header_cta_text_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            Header CTA URL
            <input dir="ltr" value={settings.site.header_cta_url || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, header_cta_url: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('عنوان سئو سایت (فارسی)', 'Site SEO title (Persian)')}
            <input value={settings.seo.site_title} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, site_title: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            SEO site title (English)
            <input dir="ltr" value={settings.seo.site_title_en || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, site_title_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('توضیحات متای سایت (فارسی)', 'Site meta description (Persian)')}
            <textarea value={settings.seo.meta_description || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, meta_description: e.target.value } })} rows={3} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            Meta description (English)
            <textarea dir="ltr" value={settings.seo.meta_description_en || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, meta_description_en: e.target.value } })} rows={3} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('کلمات کلیدی (فارسی)', 'Keywords (Persian)')}
            <input value={settings.seo.keywords || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, keywords: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            SEO keywords (English)
            <input dir="ltr" value={settings.seo.keywords_en || ''} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, keywords_en: e.target.value } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <SearchableSelect
              label={text('سیاست نمایه‌سازی موتورهای جستجو', 'Search engine indexing policy')}
              value={settings.seo.robots || 'index,follow'}
              onChange={(value) => setSettings({ ...settings, seo: { ...settings.seo, robots: value as SiteSettings['seo']['robots'] } })}
              options={[
                { value: 'index,follow', label: text('نمایه‌سازی و دنبال‌کردن پیوندها', 'Index pages and follow links') },
                { value: 'noindex,follow', label: text('عدم نمایه‌سازی، دنبال‌کردن پیوندها', 'Do not index pages; follow links') },
                { value: 'noindex,nofollow', label: text('عدم نمایه‌سازی و دنبال‌کردن پیوندها', 'Do not index pages or follow links') },
              ]}
              compact
          />
          <div className="sm:col-span-2">
            <MediaUrlField
              label={text('تصویر پیش‌نمایش اشتراک‌گذاری و شبکه‌های اجتماعی (OG Image)', 'Social sharing preview image (OG image)')}
              value={settings.seo.meta_image || ''}
              onChange={(url) => setSettings({ ...settings, seo: { ...settings.seo, meta_image: url } })}
              folder="seo"
              accept=".jpg,.jpeg,.png,.webp"
              placeholder="/storage/logos/logo-main.png"
            />
          </div>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('عرض جغرافیایی کارخانه', 'Factory latitude')}
            <input type="number" step="0.0001" dir="ltr" value={settings.map.factory_lat} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, factory_lat: Number(e.target.value) } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('طول جغرافیایی کارخانه', 'Factory longitude')}
            <input type="number" step="0.0001" dir="ltr" value={settings.map.factory_lng} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, factory_lng: Number(e.target.value) } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('عرض جغرافیایی دفتر مرکزی', 'Office latitude')}
            <input type="number" step="0.0001" dir="ltr" value={settings.map.office_lat} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, office_lat: Number(e.target.value) } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('طول جغرافیایی دفتر مرکزی', 'Office longitude')}
            <input type="number" step="0.0001" dir="ltr" value={settings.map.office_lng} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, office_lng: Number(e.target.value) } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
            {text('بزرگ‌نمایی نقشه', 'Map zoom')}
            <input type="number" min="1" max="20" dir="ltr" value={settings.map.zoom} onChange={(e) => setSettings({ ...settings, map: { ...settings.map, zoom: Number(e.target.value) } })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) outline-none transition focus:border-(--theme-primary)" />
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300 sm:col-span-2">
            <input type="checkbox" checked={settings.site.maintenance_mode} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, maintenance_mode: e.target.checked } })} className="accent-amber-600" />
            <span>{text('فعال‌سازی حالت نگهداری موقت سایت (Maintenance Mode) برای بازدیدکنندگان عمومی', 'Enable temporary maintenance mode for public visitors')}</span>
          </label>
          <input value={settings.site.maintenance_message_fa || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, maintenance_message_fa: e.target.value } })} placeholder={text('پیام حالت نگهداری (فارسی)', 'Maintenance message (Persian)')} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <input value={settings.site.maintenance_message_en || ''} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, maintenance_message_en: e.target.value } })} placeholder="Maintenance message (English)" dir="ltr" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)" />
          <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
            <input type="checkbox" checked={settings.site.allow_registration} onChange={(e) => setSettings({ ...settings, site: { ...settings.site, allow_registration: e.target.checked } })} className="accent-(--theme-primary)" />
            <span>{text('اجازهٔ ثبت‌نام کاربران جدید', 'Allow new user registrations')}</span>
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
                  <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">{text('فایل پشتیبان شامل اطلاعات حساس است', 'Backup files contain sensitive information')}</h2>
                  <p className="mt-1 text-xs leading-6 text-amber-900/80 dark:text-amber-200/80">
                    {text('فایل کامل می‌تواند شامل حساب‌ها، هش رمز عبور و تنظیمات رمزگذاری‌شده باشد. آن را فقط در محل امن نگه دارید. نشست‌ها و توکن‌های ورود عمداً در فایل قرار نمی‌گیرند.', 'A full backup may contain accounts, password hashes, and encrypted settings. Store it securely. Sessions and authentication tokens are intentionally excluded.')}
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
                    {loadingBackupTables
                      ? text('در حال خواندن فهرست جدول‌ها...', 'Loading table list...')
                      : isEnglish
                        ? `${selectedBackupTables.length.toLocaleString('en-US')} of ${backupTables.length.toLocaleString('en-US')} tables selected`
                        : `${selectedBackupTables.length.toLocaleString('fa-IR')} از ${backupTables.length.toLocaleString('fa-IR')} جدول انتخاب شده`}
                  </p>
                  <button
                    type="button"
                    disabled={loadingBackupTables || backupTables.length === 0}
                    onClick={() => setSelectedBackupTables(allBackupTablesSelected ? [] : backupTables.map((table) => table.name))}
                    className="text-xs font-bold text-(--theme-primary-ink) hover:underline disabled:opacity-50"
                  >
                    {allBackupTablesSelected ? text('لغو انتخاب همه', 'Clear selection') : text('انتخاب همهٔ جدول‌ها', 'Select all tables')}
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
                          <span className="truncate text-xs font-semibold text-(--theme-text)">{localizedText(language, table.label_fa, table.label_en)}</span>
                        </span>
                        {isEnglish
                          ? <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{table.name}</span>
                          : <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{table.label_en} · {table.name}</span>}
                        {table.sensitive && <span className="mt-1 inline-block text-[9px] font-semibold text-amber-700 dark:text-amber-300">{text('حساس', 'Sensitive')}</span>}
                      </span>
                    </label>
                  ))}
                  {!loadingBackupTables && backupTables.length === 0 && (
                    <p className="col-span-full py-8 text-center text-xs text-(--theme-text-muted)">{text('جدولی برای پشتیبان‌گیری پیدا نشد.', 'No tables available for backup.')}</p>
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
                    ? text('در حال آماده‌سازی فایل...', 'Preparing file...')
                    : allBackupTablesSelected
                      ? text('دانلود پشتیبان کامل', 'Download full backup')
                      : isEnglish
                        ? `Download backup of ${selectedBackupTables.length.toLocaleString('en-US')} tables`
                        : `دانلود پشتیبان ${selectedBackupTables.length.toLocaleString('fa-IR')} جدول`}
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
                  <span className="text-xs font-bold text-(--theme-text)">{inspectingBackup ? text('در حال بررسی فایل...', 'Inspecting file...') : text('انتخاب فایل JSON پشتیبان', 'Choose JSON backup file')}</span>
                  <span className="max-w-full truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{restoreFile?.name ?? 'Parspolad database backup · JSON'}</span>
                </label>

                {backupInspection && (
                  <div className="space-y-3">
                    <div className={`rounded-xl border p-3 text-xs leading-5 ${backupInspection.complete
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'}`}>
                      <p className="font-bold">
                        {backupInspection.complete ? text('پشتیبان کامل و سازگار', 'Complete and compatible backup') : text('فایل جزئی یا قدیمی', 'Partial or legacy file')}
                        <span className="ms-2 font-normal">{backupInspection.table_count.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} {text('جدول', 'tables')}</span>
                      </p>
                      {backupInspection.created_at && (
                        <p className="mt-1" dir="ltr">{new Date(backupInspection.created_at).toLocaleString()}</p>
                      )}
                      {backupInspection.legacy && (
                        <p className="mt-1">{text('این فایل از فرمت قدیمی ساخته شده؛ برخی جدول‌ها ممکن است قابل بازیابی نباشند.', 'This backup uses a legacy format; some tables may not be restorable.')}</p>
                      )}
                      {!backupInspection.complete && (
                        <p className="mt-1">
                          {isEnglish
                            ? `${backupInspection.missing_tables.length.toLocaleString('en-US')} tables are missing from the file and will not be restored; only data present in the file will be replaced.`
                            : `${backupInspection.missing_tables.length.toLocaleString('fa-IR')} جدول در فایل نیست و بازیابی نمی‌شود؛ فایل فقط داده‌های موجود در خودش را جایگزین می‌کند.`}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-(--theme-text-muted)">
                        {isEnglish
                          ? `${selectedRestoreTables.length.toLocaleString('en-US')} of ${restorableBackupTables.length.toLocaleString('en-US')} restorable tables selected`
                          : `${selectedRestoreTables.length.toLocaleString('fa-IR')} از ${restorableBackupTables.length.toLocaleString('fa-IR')} جدول قابل بازیابی انتخاب شده`}
                      </p>
                      <button
                        type="button"
                        disabled={restorableBackupTables.length === 0}
                        onClick={() => setSelectedRestoreTables(allRestoreTablesSelected
                          ? []
                          : restorableBackupTables.map((table) => table.name))}
                        className="text-xs font-bold text-(--theme-primary-ink) hover:underline disabled:opacity-50"
                      >
                        {allRestoreTablesSelected ? text('لغو انتخاب همه', 'Clear selection') : text('انتخاب همهٔ جدول‌های قابل‌بازیابی', 'Select all restorable tables')}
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
                              <span className="truncate text-xs font-semibold text-(--theme-text)">{localizedText(language, table.label_fa, table.label_en)}</span>
                              <span className="shrink-0 text-[10px] tabular-nums text-(--theme-text-muted)">{table.row_count.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}</span>
                            </span>
                            {isEnglish
                              ? <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{table.name}</span>
                              : <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)" dir="ltr">{table.label_en} · {table.name}</span>}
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
                      {isEnglish
                        ? `Restore ${selectedRestoreTables.length.toLocaleString('en-US')} selected tables`
                        : `بازیابی ${selectedRestoreTables.length.toLocaleString('fa-IR')} جدول انتخاب‌شده`}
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
              title={text('تأیید جایگزینی اطلاعات', 'Confirm data replacement')}
              message={isEnglish
                ? `All current data in the ${selectedRestoreTables.length.toLocaleString('en-US')} selected tables will be replaced; this is not a merge. The transaction will roll back if an error occurs. All sessions will be revoked after success, and you must sign in again. Continue?`
                : `اطلاعات فعلی ${selectedRestoreTables.length.toLocaleString('fa-IR')} جدول انتخاب‌شده به‌طور کامل جایگزین می‌شود؛ این عملیات ادغام نیست. در صورت خطا، تراکنش برمی‌گردد. پس از موفقیت همهٔ نشست‌ها باطل می‌شوند و باید دوباره وارد شوید. ادامه می‌دهید؟`}
              confirmLabel={text('جایگزینی و بازیابی', 'Replace and restore')}
              loading={restoringBackup}
            />
          </div>
        ) : (
          <EffectTabPanel className="m-5 rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-3 text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-5 w-5" />
              <p className="text-sm font-semibold">{text('پشتیبان‌گیری و بازیابی فقط برای سوپرادمین فعال است.', 'Backup and restore are available to super admins only.')}</p>
            </div>
          </EffectTabPanel>
        )}
        </SettingsSection>
      )}
    </div>
  );
};
