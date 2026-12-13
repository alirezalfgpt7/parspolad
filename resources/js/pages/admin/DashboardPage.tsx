import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  Building2,
  Check,
  ConciergeBell,
  Factory,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Handshake,
  HelpCircle,
  Image,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  Package,
  Settings2,
  ScrollText,
  Users,
  UserRound,
} from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { ActivityLog, ContactMessage, NotificationItem } from '../../types/index.ts';
import { CategoryBarChart } from '../../components/charts/IndustrialCharts.tsx';
import { PersianDatePicker, gregorianToJalali, jalaliToGregorian } from '../../components/ui/PersianDatePicker.tsx';
import { PagePreloader } from '../../components/common/PagePreloader.tsx';
import { InlineLoader } from '../../components/common/InlineLoader.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { ChevronDown } from 'lucide-react';

interface AnalyticsPoint {
  date: string;
  views: number;
}

interface AnalyticsData {
  daily: AnalyticsPoint[];
  monthly: Array<{ month: string; views: number }>;
  range: {
    from: string;
    to: string;
    total: number;
    daily: AnalyticsPoint[];
  };
}

interface DashboardChartPoint {
  name: string;
  name_fa?: string | null;
  name_en?: string | null;
  color: string;
  count: number;
}

interface DashboardData {
  stats: {
    projects_count: number;
    contracts_count: number;
    licenses_count: number;
    products_count: number;
    machinery_count: number;
    articles_count: number;
    faqs_count: number;
    albums_count: number;
    services_count: number;
    pages_count: number;
    departments_count: number;
    team_members_count: number;
    partners_count: number;
    new_messages_count: number;
    users_count: number;
  };
  charts: {
    byCategory: DashboardChartPoint[];
    byStatus: DashboardChartPoint[];
  };
  recent_messages: ContactMessage[];
  recent_logs: ActivityLog[];
  notifications: NotificationItem[];
}

type DashboardWidgetKey =
  | 'summary'
  | 'analytics'
  | 'project_charts'
  | 'recent_messages'
  | 'recent_logs'
  | 'notifications'
  | 'stat_projects'
  | 'stat_products'
  | 'stat_machinery'
  | 'stat_contracts'
  | 'stat_licenses'
  | 'stat_articles'
  | 'stat_faqs'
  | 'stat_albums'
  | 'stat_services'
  | 'stat_pages'
  | 'stat_departments'
  | 'stat_team_members'
  | 'stat_partners'
  | 'stat_messages'
  | 'stat_users';

const DASHBOARD_WIDGETS: Array<{ key: DashboardWidgetKey; labelFa: string; labelEn: string }> = [
  { key: 'summary', labelFa: 'نمایش کارت‌های آمار', labelEn: 'Show statistic cards' },
  { key: 'stat_projects', labelFa: 'پروژه‌های ثبت‌شده', labelEn: 'Projects' },
  { key: 'stat_products', labelFa: 'محصولات', labelEn: 'Products' },
  { key: 'stat_machinery', labelFa: 'ماشین‌آلات', labelEn: 'Machinery' },
  { key: 'stat_contracts', labelFa: 'قراردادهای ثبت‌شده', labelEn: 'Contracts' },
  { key: 'stat_licenses', labelFa: 'گواهینامه‌ها و استانداردها', labelEn: 'Certificates and standards' },
  { key: 'stat_articles', labelFa: 'اخبار و مقالات', labelEn: 'News and articles' },
  { key: 'stat_faqs', labelFa: 'سوالات متداول', labelEn: 'FAQs' },
  { key: 'stat_albums', labelFa: 'آلبوم‌های تصاویر', labelEn: 'Photo albums' },
  { key: 'stat_services', labelFa: 'خدمات', labelEn: 'Services' },
  { key: 'stat_pages', labelFa: 'صفحات سایت', labelEn: 'Site pages' },
  { key: 'stat_departments', labelFa: 'واحدهای سازمانی', labelEn: 'Departments' },
  { key: 'stat_team_members', labelFa: 'اعضای سازمان', labelEn: 'Team members' },
  { key: 'stat_partners', labelFa: 'شرکای سازمان', labelEn: 'Partners' },
  { key: 'stat_messages', labelFa: 'پیام‌ها و RFQ جدید', labelEn: 'New messages and RFQs' },
  { key: 'stat_users', labelFa: 'کاربران سامانه', labelEn: 'System users' },
  { key: 'analytics', labelFa: 'آمار بازدید صفحه‌ها', labelEn: 'Page view analytics' },
  { key: 'project_charts', labelFa: 'نمودارهای پروژه‌ها', labelEn: 'Project charts' },
  { key: 'recent_messages', labelFa: 'پیام‌ها و RFQهای اخیر', labelEn: 'Recent messages and RFQs' },
  { key: 'recent_logs', labelFa: 'لاگ‌های اخیر سیستم', labelEn: 'Recent system activity' },
  { key: 'notifications', labelFa: 'اعلان‌های اخیر', labelEn: 'Recent notifications' },
];

const DASHBOARD_COPY = {
  fa: {
    loadError: 'بارگذاری داشبورد ناموفق بود.',
    analyticsError: 'دریافت آمار بازدید ناموفق بود.',
    rangeError: 'برای گزارش بازه‌ای، تاریخ شروع و پایان را هر دو انتخاب کنید.',
    preloader: 'در حال آماده‌سازی داشبورد...',
    eyebrow: 'نمای کلی مدیریت',
    title: 'داشبورد مدیریت',
    description: 'نمای کلی آمار، فعالیت‌ها و وضعیت سامانه را مشاهده کنید.',
    widgetSettings: 'تنظیم ویجت‌ها',
    widgetModalTitle: 'تنظیم ویجت‌های داشبورد',
    widgetModalDescription: 'بخش‌هایی را که می‌خواهید در داشبورد نمایش داده شوند انتخاب کنید. تنظیم فقط در همین مرورگر ذخیره می‌شود.',
    done: 'انجام شد',
    cards: {
      projects: 'پروژه‌های ثبت‌شده',
      products: 'محصولات',
      machinery: 'ماشین‌آلات',
      contracts: 'قراردادهای ثبت‌شده',
      licenses: 'گواهینامه‌ها و استانداردها',
      articles: 'اخبار و مقالات',
      faqs: 'سوالات متداول',
      albums: 'آلبوم‌های تصاویر',
      services: 'خدمات',
      pages: 'صفحات سایت',
      departments: 'واحدهای سازمانی',
      teamMembers: 'اعضای سازمان',
      partners: 'شرکای سازمان',
      messages: 'پیام‌ها و RFQ جدید',
      users: 'کاربران سامانه',
    },
    pageViews: 'تعداد نمایش صفحه‌های عمومی',
    pageViewsDescription: 'هر بار بارگذاری یا تغییر مسیر صفحه شمرده می‌شود؛ این عدد بازدیدکنندهٔ یکتا نیست و بازخوانی صفحه یا درخواست‌های خودکار هم ممکن است به آن اضافه شوند. شناسه و IP ذخیره نمی‌شود.',
    fromDate: 'از تاریخ',
    toDate: 'تا تاریخ',
    applyRange: 'اعمال بازه',
    loadingAnalytics: 'در حال دریافت...',
    rangeViews: 'نمایش صفحه در بازه انتخاب‌شده',
    dailyViews: 'نمایش روزانهٔ صفحه · ۱۴ روز اخیر',
    monthlyViews: 'نمایش ماهانهٔ صفحه · ۱۲ ماه اخیر',
    projectsByCategory: 'تعداد پروژه‌ها به تفکیک دسته فنی',
    projectStatuses: 'وضعیت فعلی پروژه‌ها',
    recentMessages: 'پیام‌ها و RFQهای اخیر',
    all: 'همه',
    recentLogs: 'لاگ‌های اخیر سیستم',
    view: 'مشاهده',
    recentNotifications: 'اعلان‌های اخیر',
    notificationsCenter: 'مرکز اعلان‌ها',
    chartLabel: 'نمودار تعداد بازدید',
    system: 'سامانه',
    messageTypes: { contact: 'پیام تماس', rfq: 'درخواست همکاری', ticket: 'تیکت پشتیبانی' },
  },
  en: {
    loadError: 'Could not load the dashboard.',
    analyticsError: 'Could not load page view analytics.',
    rangeError: 'Select both a start date and an end date for a date-range report.',
    preloader: 'Preparing dashboard...',
    eyebrow: 'Administration overview',
    title: 'Administration dashboard',
    description: 'Review key metrics, recent activity, and the current system status.',
    widgetSettings: 'Dashboard widgets',
    widgetModalTitle: 'Customize dashboard widgets',
    widgetModalDescription: 'Choose which sections to show on the dashboard. Your choices are saved in this browser.',
    done: 'Done',
    cards: {
      projects: 'Projects',
      products: 'Products',
      machinery: 'Machinery',
      contracts: 'Contracts',
      licenses: 'Certificates and standards',
      articles: 'News and articles',
      faqs: 'FAQs',
      albums: 'Photo albums',
      services: 'Services',
      pages: 'Site pages',
      departments: 'Departments',
      teamMembers: 'Team members',
      partners: 'Partners',
      messages: 'New messages and RFQs',
      users: 'System users',
    },
    pageViews: 'Public page views',
    pageViewsDescription: 'Each page load or route change is counted. This is not a unique-visitor count; reloads and automated requests may also contribute. No identifier or IP address is stored.',
    fromDate: 'From date',
    toDate: 'To date',
    applyRange: 'Apply range',
    loadingAnalytics: 'Loading...',
    rangeViews: 'Page views in selected range',
    dailyViews: 'Daily page views · last 14 days',
    monthlyViews: 'Monthly page views · last 12 months',
    projectsByCategory: 'Projects by technical category',
    projectStatuses: 'Current project status',
    recentMessages: 'Recent messages and RFQs',
    all: 'View all',
    recentLogs: 'Recent system activity',
    view: 'View',
    recentNotifications: 'Recent notifications',
    notificationsCenter: 'Notification center',
    chartLabel: 'Page views chart',
    system: 'System',
    messageTypes: { contact: 'Contact message', rfq: 'RFQ', ticket: 'Support ticket' },
  },
} as const;

const DEFAULT_DASHBOARD_WIDGETS: Record<DashboardWidgetKey, boolean> = {
  summary: true,
  analytics: true,
  project_charts: true,
  recent_messages: true,
  recent_logs: true,
  notifications: true,
  stat_projects: true,
  stat_products: true,
  stat_machinery: true,
  stat_contracts: true,
  stat_licenses: true,
  stat_articles: true,
  stat_faqs: true,
  stat_albums: true,
  stat_services: true,
  stat_pages: true,
  stat_departments: true,
  stat_team_members: true,
  stat_partners: true,
  stat_messages: true,
  stat_users: true,
};
const DASHBOARD_WIDGETS_STORAGE_KEY = 'ppa:admin-dashboard-widgets-v2';
const DASHBOARD_COLLAPSED_STORAGE_KEY = 'ppa:admin-dashboard-collapsed';

const readDashboardWidgets = (): Record<DashboardWidgetKey, boolean> => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(DASHBOARD_WIDGETS_STORAGE_KEY) || 'null');
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return DEFAULT_DASHBOARD_WIDGETS;
    return Object.fromEntries(
      DASHBOARD_WIDGETS.map(({ key }) => [
        key,
        typeof (stored as Record<string, unknown>)[key] === 'boolean'
          ? (stored as Record<DashboardWidgetKey, boolean>)[key]
          : true,
      ]),
    ) as Record<DashboardWidgetKey, boolean>;
  } catch (error) {
    if (error instanceof SyntaxError) return DEFAULT_DASHBOARD_WIDGETS;
    console.error('Unable to read dashboard widget preferences.', error);
    return DEFAULT_DASHBOARD_WIDGETS;
  }
};

export const DashboardPage: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const text = DASHBOARD_COPY[language];
  const numberLocale = language === 'fa' ? 'fa-IR' : 'en-US';
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [widgetSettingsOpen, setWidgetSettingsOpen] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState(readDashboardWidgets);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(DASHBOARD_COLLAPSED_STORAGE_KEY) || '{}');
      return stored && typeof stored === 'object' ? stored : {};
    } catch {
      return {};
    }
  });
  const [dashboardCardStyle, setDashboardCardStyle] = useState<'solid' | 'glass'>(() => {
    try {
      return localStorage.getItem('ppa:admin-dashboard-card-style') === 'glass' ? 'glass' : 'solid';
    } catch {
      return 'solid';
    }
  });
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [rangeFrom, setRangeFrom] = useState('');
  const [rangeTo, setRangeTo] = useState('');
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');

  const loadAnalytics = async (from = '', to = '') => {
    setAnalyticsLoading(true);
    setAnalyticsError('');

    try {
      if (Boolean(from) !== Boolean(to)) {
        throw new Error(text.rangeError);
      }

      const query = from && to
        ? `?from=${encodeURIComponent(jalaliToGregorian(from))}&to=${encodeURIComponent(jalaliToGregorian(to))}`
        : '';
      const result = await apiRequest<AnalyticsData>(`/admin/analytics${query}`);
      setAnalytics(result);
      setRangeFrom(gregorianToJalali(result.range.from));
      setRangeTo(gregorianToJalali(result.range.to));
    } catch (error) {
      setAnalyticsError(error instanceof Error ? error.message : text.analyticsError);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    apiRequest<DashboardData>('/admin/dashboard')
      .then(setData)
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : text.loadError));
    loadAnalytics();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.adminDashboardCards = dashboardCardStyle;
  }, [dashboardCardStyle]);

  if (!data) {
    return loadError
      ? <div role="alert" className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{loadError}</div>
      : <p role="status" className="m-6 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-4 text-sm text-(--theme-text-muted)">{text.preloader}</p>;
  }

  const cards = [
    { key: 'stat_projects', label: text.cards.projects, val: data.stats.projects_count, icon: FolderKanban, to: '/admin/projects', color: 'sky' },
    { key: 'stat_products', label: text.cards.products, val: data.stats.products_count, icon: Package, to: '/admin/products', color: 'violet' },
    { key: 'stat_machinery', label: text.cards.machinery, val: data.stats.machinery_count, icon: Factory, to: '/admin/machinery', color: 'amber' },
    { key: 'stat_contracts', label: text.cards.contracts, val: data.stats.contracts_count, icon: FileSpreadsheet, to: '/admin/contracts', color: 'emerald' },
    { key: 'stat_licenses', label: text.cards.licenses, val: data.stats.licenses_count, icon: Award, to: '/admin/licenses', color: 'rose' },
    { key: 'stat_articles', label: text.cards.articles, val: data.stats.articles_count, icon: Newspaper, to: '/admin/articles', color: 'cyan' },
    { key: 'stat_faqs', label: text.cards.faqs, val: data.stats.faqs_count, icon: HelpCircle, to: '/admin/faqs', color: 'indigo' },
    { key: 'stat_albums', label: text.cards.albums, val: data.stats.albums_count, icon: Image, to: '/admin/albums', color: 'fuchsia' },
    { key: 'stat_services', label: text.cards.services, val: data.stats.services_count, icon: ConciergeBell, to: '/admin/content-records?resource=services', color: 'teal' },
    { key: 'stat_pages', label: text.cards.pages, val: data.stats.pages_count, icon: FileText, to: '/admin/content', color: 'blue' },
    { key: 'stat_departments', label: text.cards.departments, val: data.stats.departments_count, icon: Building2, to: '/admin/organization', color: 'orange' },
    { key: 'stat_team_members', label: text.cards.teamMembers, val: data.stats.team_members_count, icon: UserRound, to: '/admin/organization', color: 'lime' },
    { key: 'stat_partners', label: text.cards.partners, val: data.stats.partners_count, icon: Handshake, to: '/admin/organization', color: 'purple' },
    { key: 'stat_messages', label: text.cards.messages, val: data.stats.new_messages_count, icon: MessageSquare, to: '/admin/messages', color: 'red' },
    { key: 'stat_users', label: text.cards.users, val: data.stats.users_count, icon: Users, to: '/admin/users', color: 'slate' },
  ] as const;
  const projectCategories = data.charts.byCategory.map((category) => ({
    ...category,
    name: language === 'fa'
      ? category.name_fa || category.name
      : category.name_en || category.name_fa || category.name,
  }));
  const projectStatuses = data.charts.byStatus.map((status) => ({
    ...status,
    name: language === 'fa'
      ? status.name_fa || status.name
      : status.name_en || status.name_fa || status.name,
  }));

  const cardColors = {
    sky: 'from-sky-500/12 to-cyan-500/5 text-sky-700 dark:text-sky-300',
    violet: 'from-violet-500/12 to-purple-500/5 text-violet-700 dark:text-violet-300',
    amber: 'from-amber-500/12 to-orange-500/5 text-amber-700 dark:text-amber-300',
    emerald: 'from-emerald-500/12 to-teal-500/5 text-emerald-700 dark:text-emerald-300',
    rose: 'from-rose-500/12 to-pink-500/5 text-rose-700 dark:text-rose-300',
    cyan: 'from-cyan-500/12 to-sky-500/5 text-cyan-700 dark:text-cyan-300',
    indigo: 'from-indigo-500/12 to-blue-500/5 text-indigo-700 dark:text-indigo-300',
    fuchsia: 'from-fuchsia-500/12 to-pink-500/5 text-fuchsia-700 dark:text-fuchsia-300',
    teal: 'from-teal-500/12 to-emerald-500/5 text-teal-700 dark:text-teal-300',
    blue: 'from-blue-500/12 to-indigo-500/5 text-blue-700 dark:text-blue-300',
    orange: 'from-orange-500/12 to-amber-500/5 text-orange-700 dark:text-orange-300',
    lime: 'from-lime-500/12 to-green-500/5 text-lime-700 dark:text-lime-300',
    purple: 'from-purple-500/12 to-violet-500/5 text-purple-700 dark:text-purple-300',
    red: 'from-red-500/12 to-rose-500/5 text-red-700 dark:text-red-300',
    slate: 'from-slate-500/12 to-gray-500/5 text-slate-700 dark:text-slate-300',
  } as const;

  const toggleWidget = (key: DashboardWidgetKey) => {
    setVisibleWidgets((current) => {
      const next = { ...current, [key]: !current[key] };
      try {
        localStorage.setItem(DASHBOARD_WIDGETS_STORAGE_KEY, JSON.stringify(next));
      } catch (error) {
        console.error('Unable to save dashboard widget preferences.', error);
      }
      return next;
    });
  };

  const toggleCollapsedSection = (key: string) => {
    setCollapsedSections((current) => {
      const next = { ...current, [key]: !current[key] };
      try {
        localStorage.setItem(DASHBOARD_COLLAPSED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Collapse state is optional if storage is unavailable.
      }
      return next;
    });
  };

  return (
    <div className="space-y-6" dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <AdminPageHeader
        icon={LayoutDashboard}
        eyebrow={text.eyebrow}
        title={text.title}
        description={text.description}
        actions={(
          <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setWidgetSettingsOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-sm font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted)"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            {text.widgetSettings}
          </button>
          </div>
        )}
      />
      <Modal
        open={widgetSettingsOpen}
        onClose={() => setWidgetSettingsOpen(false)}
        title={text.widgetModalTitle}
        closeLabel={language === 'fa' ? 'بستن' : 'Close'}
        size="md"
      >
        <div className="space-y-3">
          <p className="text-sm leading-6 text-(--theme-text-muted)">{text.widgetModalDescription}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {DASHBOARD_WIDGETS.map(({ key, labelFa, labelEn }) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 text-sm text-(--theme-text)">
                <input
                  type="checkbox"
                  checked={visibleWidgets[key]}
                  onChange={() => toggleWidget(key)}
                  className="h-4 w-4 accent-(--theme-primary)"
                />
                <span>{language === 'fa' ? labelFa : labelEn}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end border-t border-(--theme-border) pt-3">
            <button type="button" onClick={() => setWidgetSettingsOpen(false)} className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-sm font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover)">
              <Check className="h-4 w-4" aria-hidden="true" />
              {text.done}
            </button>
          </div>
        </div>
      </Modal>
      {visibleWidgets.summary && <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-5 tabular-nums">
        {cards.filter((card) => visibleWidgets[card.key]).map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.key}
              className={`dashboard-glass-card relative overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) bg-gradient-to-br shadow-(--theme-card-shadow) ${cardColors[c.color]} min-h-24 sm:min-h-28`}
            >
              <Link
                to={c.to}
                className="group relative flex min-h-24 items-center justify-between p-3 transition-all duration-300 motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-lg motion-safe:focus-visible:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary) sm:min-h-28 sm:p-5"
              >
                  <span className="pointer-events-none absolute -end-8 -top-8 h-24 w-24 rounded-full bg-current opacity-[0.035] transition-transform duration-500 motion-safe:group-hover:scale-150" />
                  <div className="relative">
                    <p
                      data-command-search-id={`dashboard-card-${c.key}`}
                      className="text-xs text-(--theme-text-muted) transition-colors group-hover:text-current"
                    >
                      {c.label}
                    </p>
                    <p className="mt-1.5 text-xl font-extrabold text-(--theme-text)">{c.val.toLocaleString(numberLocale)}</p>
                  </div>
                  <div className="relative rounded-xl bg-current/10 p-2.5 transition-transform duration-300 motion-safe:group-hover:rotate-6 motion-safe:group-hover:scale-110">
                    <Icon className="h-5 w-5 text-current" />
                  </div>
              </Link>
            </div>
          );
        })}
      </div>}

      {visibleWidgets.analytics && <section className="dashboard-glass-section space-y-5 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 data-command-search-id="dashboard-card-analytics" className="text-sm font-bold text-(--theme-text)">{text.pageViews}</h2>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-(--theme-text-muted)">{text.pageViewsDescription}</p>
          </div>
          <button
            type="button"
            onClick={() => toggleCollapsedSection('analytics')}
            className="grid h-9 w-9 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted)"
            aria-label={collapsedSections.analytics
              ? (language === 'fa' ? 'بازکردن تعداد نمایش صفحه‌های عمومی' : 'Expand public page views')
              : (language === 'fa' ? 'جمع کردن تعداد نمایش صفحه‌های عمومی' : 'Collapse public page views')}
            aria-expanded={!collapsedSections.analytics}
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${collapsedSections.analytics ? '-rotate-90' : 'rotate-180'}`} />
          </button>
        </div>
        {!collapsedSections.analytics && (
          <>
          <div className="flex flex-wrap items-end justify-end gap-3">
            <label className="w-40 text-xs text-(--theme-text)">
              {text.fromDate}
              {language === 'fa'
                ? <PersianDatePicker value={rangeFrom} onChange={setRangeFrom} className="mt-1" />
                : (
                  <input
                    type="date"
                    dir="ltr"
                    value={rangeFrom ? jalaliToGregorian(rangeFrom) : ''}
                    onChange={(event) => setRangeFrom(event.target.value ? gregorianToJalali(event.target.value) : '')}
                    className="mt-1 min-h-10 w-full rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 text-sm text-(--theme-text)"
                  />
                )}
            </label>
            <label className="w-40 text-xs text-(--theme-text)">
              {text.toDate}
              {language === 'fa'
                ? <PersianDatePicker value={rangeTo} onChange={setRangeTo} className="mt-1" />
                : (
                  <input
                    type="date"
                    dir="ltr"
                    value={rangeTo ? jalaliToGregorian(rangeTo) : ''}
                    onChange={(event) => setRangeTo(event.target.value ? gregorianToJalali(event.target.value) : '')}
                    className="mt-1 min-h-10 w-full rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 text-sm text-(--theme-text)"
                  />
                )}
            </label>
            <button
              type="button"
              onClick={() => loadAnalytics(rangeFrom, rangeTo)}
              disabled={analyticsLoading}
              className="rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-60"
            >
              {analyticsLoading ? <InlineLoader label={text.loadingAnalytics} /> : text.applyRange}
            </button>
          </div>

        {analyticsError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{analyticsError}</p>}

        {analytics && (
          <>
            <div className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <p data-command-search-id="dashboard-card-range-views" className="text-xs text-(--theme-text-muted)">{text.rangeViews}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-(--theme-text)">{analytics.range.total.toLocaleString(numberLocale)}</p>
              <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                {formatDashboardDate(analytics.range.from, language)}{language === 'fa' ? ' تا ' : ' – '}{formatDashboardDate(analytics.range.to, language)}
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <h3 data-command-search-id="dashboard-card-daily-views" className="mb-3 text-xs font-semibold text-(--theme-text)">{text.dailyViews}</h3>
                <AnalyticsBars points={buildDailySeries(analytics.daily, 14, language)} language={language} label={text.chartLabel} />
              </div>
              <div>
                <h3 data-command-search-id="dashboard-card-monthly-views" className="mb-3 text-xs font-semibold text-(--theme-text)">{text.monthlyViews}</h3>
                <AnalyticsBars points={buildMonthlySeries(analytics.monthly, 12, language)} language={language} label={text.chartLabel} />
              </div>
            </div>
          </>
        )}
          </>
        )}
      </section>}

      {visibleWidgets.project_charts && <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="dashboard-glass-card rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 data-command-search-id="dashboard-card-projects-by-category" className="text-sm font-bold text-(--theme-text)">{text.projectsByCategory}</h2>
            <button
              type="button"
              onClick={() => toggleCollapsedSection('project_categories')}
              className="grid h-8 w-8 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted)"
              aria-label={collapsedSections.project_categories
                ? (language === 'fa' ? 'بازکردن تعداد پروژه‌ها به تفکیک دسته فنی' : 'Expand projects by category')
                : (language === 'fa' ? 'جمع کردن تعداد پروژه‌ها به تفکیک دسته فنی' : 'Collapse projects by category')}
              aria-expanded={!collapsedSections.project_categories}
            >
              <ChevronDown className={`h-4 w-4 transition-transform ${collapsedSections.project_categories ? '-rotate-90' : 'rotate-180'}`} />
            </button>
          </div>
          {!collapsedSections.project_categories && <CategoryBarChart data={projectCategories} language={language} />}
        </div>
        <div className="dashboard-glass-card rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 data-command-search-id="dashboard-card-project-statuses" className="text-sm font-bold text-(--theme-text)">{text.projectStatuses}</h2>
            <button
              type="button"
              onClick={() => toggleCollapsedSection('project_statuses')}
              className="grid h-8 w-8 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted)"
              aria-label={collapsedSections.project_statuses
                ? (language === 'fa' ? 'بازکردن وضعیت فعلی پروژه‌ها' : 'Expand project status')
                : (language === 'fa' ? 'جمع کردن وضعیت فعلی پروژه‌ها' : 'Collapse project status')}
              aria-expanded={!collapsedSections.project_statuses}
            >
              <ChevronDown className={`h-4 w-4 transition-transform ${collapsedSections.project_statuses ? '-rotate-90' : 'rotate-180'}`} />
            </button>
          </div>
          {!collapsedSections.project_statuses && <CategoryBarChart data={projectStatuses} language={language} />}
        </div>
      </div>}

      {(visibleWidgets.recent_messages || visibleWidgets.recent_logs || visibleWidgets.notifications) && <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {visibleWidgets.recent_messages && (
        <div className="dashboard-glass-card rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <div className="mb-3 flex items-center justify-between">
            <h2 data-command-search-id="dashboard-card-recent-messages" className="text-sm font-bold text-(--theme-text)">{text.recentMessages}</h2>
            <div className="flex items-center gap-2">
              <Link to="/admin/messages" className="text-xs font-semibold text-(--theme-link) hover:underline">{text.all}</Link>
              <button type="button" onClick={() => toggleCollapsedSection('recent_messages')} className="grid h-8 w-8 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted)" aria-label={collapsedSections.recent_messages ? 'Expand recent messages' : 'Collapse recent messages'}>
                <ChevronDown className={`h-4 w-4 transition-transform ${collapsedSections.recent_messages ? '-rotate-90' : 'rotate-180'}`} />
              </button>
            </div>
          </div>
          {!collapsedSections.recent_messages && (
          <div tabIndex={0} className="h-72 space-y-3 overflow-y-auto md:overflow-hidden md:hover:overflow-y-auto md:focus-within:overflow-y-auto">
            {data.recent_messages.map((m) => (
              <div key={m.id} className="border-b border-(--theme-border) pb-2.5 text-xs last:border-0">
                <div className="font-semibold text-(--theme-text)">{m.subject}</div>
                <div className="mt-0.5 text-(--theme-text-muted)">{m.name} · {text.messageTypes[m.type]}</div>
              </div>
            ))}
          </div>
          )}
        </div>
        )}

        {visibleWidgets.recent_logs && (
        <div className="dashboard-glass-card rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-(--theme-text)">
              <ScrollText className="h-4 w-4 text-(--theme-primary-ink)" />
              <span data-command-search-id="dashboard-card-recent-logs">{text.recentLogs}</span>
            </h2>
            <div className="flex items-center gap-2">
              <Link to="/admin/reports" className="text-xs font-semibold text-(--theme-link) hover:underline">{text.view}</Link>
              <button type="button" onClick={() => toggleCollapsedSection('recent_logs')} className="grid h-8 w-8 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted)" aria-label={collapsedSections.recent_logs ? 'Expand recent logs' : 'Collapse recent logs'}>
                <ChevronDown className={`h-4 w-4 transition-transform ${collapsedSections.recent_logs ? '-rotate-90' : 'rotate-180'}`} />
              </button>
            </div>
          </div>
          {!collapsedSections.recent_logs && (
          <div tabIndex={0} className="h-72 space-y-2.5 overflow-y-auto md:overflow-hidden md:hover:overflow-y-auto md:focus-within:overflow-y-auto">
            {data.recent_logs.map((l) => (
              <div key={l.id} className="border-b border-(--theme-border) pb-2 text-xs last:border-0">
                <div className="font-medium text-(--theme-text)">
                  {language === 'fa' ? l.subject_label : l.subject_label_en || l.subject_label}
                </div>
                <div className="mt-0.5 flex justify-between text-[11px] text-(--theme-text-muted)">
                  <span>
                    {language === 'fa'
                      ? l.user_name
                      : l.user_name_en || (l.user_name === 'سامانه' ? text.system : l.user_name)}
                  </span>
                  <span className="font-mono">{formatActivityAction(l, language)}</span>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
        )}

        {visibleWidgets.notifications && (
        <div className="dashboard-glass-card rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-(--theme-text)">
              <Bell className="h-4 w-4 text-amber-500" />
              <span data-command-search-id="dashboard-card-recent-notifications">{text.recentNotifications}</span>
            </h2>
            <div className="flex items-center gap-2">
              <Link to="/admin/notifications" className="text-xs font-semibold text-(--theme-link) hover:underline">{text.notificationsCenter}</Link>
              <button type="button" onClick={() => toggleCollapsedSection('notifications')} className="grid h-8 w-8 place-items-center rounded-lg border border-(--theme-border) text-(--theme-text-muted)" aria-label={collapsedSections.notifications ? 'Expand recent notifications' : 'Collapse recent notifications'}>
                <ChevronDown className={`h-4 w-4 transition-transform ${collapsedSections.notifications ? '-rotate-90' : 'rotate-180'}`} />
              </button>
            </div>
          </div>
          {!collapsedSections.notifications && (
          <div tabIndex={0} className="h-72 space-y-3 overflow-y-auto md:overflow-hidden md:hover:overflow-y-auto md:focus-within:overflow-y-auto">
            {data.notifications.map((n) => (
              <div key={n.id} className="border-b border-(--theme-border) pb-2.5 text-xs last:border-0">
                <div className="font-semibold text-(--theme-text)">{language === 'fa' ? n.title_fa : n.title_en || n.title_fa}</div>
                <p className="mt-0.5 text-(--theme-text-muted)">{language === 'fa' ? n.body_fa : n.body_en || n.body_fa}</p>
              </div>
            ))}
          </div>
          )}
        </div>
        )}
      </div>}
    </div>
  );
};

interface AnalyticsBarPoint {
  key: string;
  label: string;
  value: number;
}

const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const formatDashboardDate = (date: string, language: 'fa' | 'en'): string => {
  if (language === 'fa') return gregorianToJalali(date);
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return date;
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
};

const formatActivityAction = (log: ActivityLog, language: 'fa' | 'en'): string => {
  if (language === 'fa' || !log.action_key) return log.action;

  const actions: Record<string, string> = {
    created: 'Created',
    updated: 'Updated',
    deleted: 'Deleted',
  };
  const action = actions[log.action_key];
  if (!action) return log.action;

  const subjectType = log.subject_type
    .split('\\')
    .at(-1)
    ?.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  const subjectLabel = log.subject_label_en || log.subject_label;
  return `${action}${subjectType ? ` ${subjectType}` : ''}${subjectLabel ? `: ${subjectLabel}` : ''}`;
};

const buildDailySeries = (points: AnalyticsPoint[], dayCount: number, language: 'fa' | 'en'): AnalyticsBarPoint[] => {
  const viewsByDate = new Map(points.map((point) => [point.date, point.views]));
  const today = new Date();

  return Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dayCount + index + 1);
    const key = toDateKey(date);

    return {
      key,
      label: date.toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US', { day: '2-digit' }),
      value: viewsByDate.get(key) ?? 0,
    };
  });
};

const buildMonthlySeries = (
  points: AnalyticsData['monthly'],
  monthCount: number,
  language: 'fa' | 'en',
): AnalyticsBarPoint[] => {
  const viewsByMonth = new Map(points.map((point) => [point.month, point.views]));
  const currentMonth = new Date();

  return Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - monthCount + index + 1, 1);
    const key = toDateKey(date).slice(0, 7);

    return {
      key,
      label: date.toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US', { month: 'short' }),
      value: viewsByMonth.get(key) ?? 0,
    };
  });
};

const AnalyticsBars: React.FC<{
  points: AnalyticsBarPoint[];
  language: 'fa' | 'en';
  label: string;
}> = ({ points, language, label }) => {
  const maxValue = Math.max(1, ...points.map((point) => point.value));
  const numberLocale = language === 'fa' ? 'fa-IR' : 'en-US';

  return (
    <div
      role="img"
      aria-label={label}
      className="flex h-36 items-end gap-1 border-b border-(--theme-border)"
    >
      {points.map((point) => (
        <div key={point.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="h-3 text-[9px] tabular-nums leading-3 text-(--theme-text-muted)">
            {point.value.toLocaleString(numberLocale)}
          </span>
          <div className="flex h-24 w-full items-end justify-center">
            <div
              title={`${point.label}: ${point.value.toLocaleString(numberLocale)}`}
              className="effect-chart-column w-3 max-w-full rounded-t bg-(--theme-primary) opacity-85 transition-[height] duration-300"
              style={{ height: `${point.value === 0 ? 3 : Math.max(6, (point.value / maxValue) * 100)}%` }}
            />
          </div>
          <span className="h-3 text-[9px] leading-3 text-(--theme-text-muted)">{point.label}</span>
        </div>
      ))}
    </div>
  );
};
