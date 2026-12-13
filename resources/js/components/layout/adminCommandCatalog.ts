import type { LogoPlacement } from '../../types/index.ts';
import { normalizeCommandPaletteText } from '../../utils/commandPaletteHighlight.ts';

export type LogoEditorKey = LogoPlacement | 'default_image';
export type SystemPageKey = 'maintenance' | 'error_404' | 'error_403' | 'error_500';

export type AdminCommandAction =
  | { kind: 'logo-field'; key: LogoEditorKey }
  | { kind: 'system-page'; key: SystemPageKey }
  | { kind: 'menu'; key: 'header' | 'footer' }
  | { kind: 'theme-scope'; key: 'site' | 'landing' | 'admin' };

export interface AdminSearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface RegisteredSearchableControl {
  id: string;
  label: string;
  options: AdminSearchableOption[];
  trigger: HTMLButtonElement;
  select: (value: string) => boolean;
}

const searchableControls = new WeakMap<HTMLElement, RegisteredSearchableControl>();
const searchableControlListeners = new Set<() => void>();
let searchableControlVersion = 0;

const notifySearchableControlChange = (): void => {
  searchableControlVersion += 1;
  searchableControlListeners.forEach((listener) => listener());
};

export const subscribeAdminSearchableControls = (listener: () => void): (() => void) => {
  searchableControlListeners.add(listener);
  return () => searchableControlListeners.delete(listener);
};

export const getAdminSearchableControlVersion = (): number => searchableControlVersion;

export const registerAdminSearchableControl = (
  element: HTMLElement,
  control: RegisteredSearchableControl,
): (() => void) => {
  searchableControls.set(element, control);
  notifySearchableControlChange();
  return () => {
    if (searchableControls.get(element) !== control) return;
    searchableControls.delete(element);
    notifySearchableControlChange();
  };
};

export const getRegisteredAdminSearchableControl = (
  element: HTMLElement,
): RegisteredSearchableControl | undefined => searchableControls.get(element);

export const selectRegisteredAdminOption = (element: HTMLElement, value: string): boolean =>
  searchableControls.get(element)?.select(value) ?? false;

export interface LogoEditorField {
  key: LogoEditorKey;
  label: string;
  hint: string;
  aliases_fa?: string[];
  aliases_en?: string[];
}

export const LOGO_FIELDS: LogoEditorField[] = [
  { key: 'navbar', label: 'لوگوی نوبار بالایی (Navbar)', hint: 'نمایش در هدر تمام صفحات عمومی (پشتیبانی از PNG/GIF/MP4)', aliases_fa: ['لوگو هدر سایت', 'لوگوی نوار بالا'], aliases_en: ['navbar logo', 'header logo'] },
  { key: 'footer', label: 'لوگوی فوتر سایت (Footer)', hint: 'نمایش در ستون معرفی فوتر پایین سایت', aliases_fa: ['لوگو پایین سایت'], aliases_en: ['footer logo'] },
  { key: 'admin_sidebar', label: 'لوگوی سایدبار پنل مدیریت', hint: 'فقط آرم بالای سایدبار را تغییر می‌دهد؛ تنظیم پیش‌بارگذاری مستقل است.', aliases_fa: ['لوگو سایدبار', 'لوگوی سایدبار', 'لوگو پنل مدیریت'], aliases_en: ['sidebar logo', 'admin sidebar logo'] },
  { key: 'login', label: 'لوگوی صفحه ورود (Login)', hint: 'روی کارت ورود نمایش داده می‌شود', aliases_fa: ['لوگو ورود', 'لوگوی لاگین'], aliases_en: ['login logo', 'sign in logo'] },
  { key: 'register', label: 'لوگوی صفحه ثبت‌نام (Register)', hint: 'روی کارت پشتی (چرخشی سه‌بعدی) یا صفحه ثبت‌نام', aliases_fa: ['لوگوی ثبت نام'], aliases_en: ['registration logo', 'register logo'] },
  { key: 'preloader', label: 'آرم / انیمیشن پیش‌بارگذاری (Preloader)', hint: 'فقط برای صفحه پیش‌بارگذاری است و لوگوی سایدبار را تغییر نمی‌دهد.', aliases_fa: ['لوگوی لودینگ', 'آرم بارگذاری'], aliases_en: ['preloader logo', 'loading animation'] },
  { key: 'mega_menu', label: 'تصویر پیش‌فرض پیش‌نمایش مگا منو', hint: 'وقتی برای زیرمنوی مگا منو تصویر جداگانه‌ای انتخاب نشده باشد، این تصویر نمایش داده می‌شود.', aliases_fa: ['تصویر مگامنو'], aliases_en: ['mega menu image'] },
  { key: 'about', label: 'آرم متحرک صفحه «درباره ما»', hint: 'نمایش در هدر صفحه درباره ما (مثلاً logo-3d.mp4)', aliases_fa: ['لوگوی درباره ما'], aliases_en: ['about page logo'] },
  { key: 'favicon', label: 'آیکون تب مرورگر (Favicon)', hint: 'فقط آیکون تب مرورگر؛ آیکون‌های نصب PWA در گزینه‌های جداگانه تنظیم می‌شوند.', aliases_fa: ['فاوآیکون'], aliases_en: ['favicon', 'browser tab icon'] },
  { key: 'pwa_icon_192', label: 'آیکون نصب PWA (۱۹۲×۱۹۲)', hint: 'PNG مربعی با اندازهٔ ۱۹۲×۱۹۲؛ برای نصب و صفحهٔ اصلی اندروید.', aliases_fa: ['آیکون برنامه ۱۹۲'], aliases_en: ['192 app icon'] },
  { key: 'pwa_icon_512', label: 'آیکون نصب PWA (۵۱۲×۵۱۲)', hint: 'PNG مربعی با اندازهٔ ۵۱۲×۵۱۲؛ آیکون اصلی برنامهٔ نصب‌شده.', aliases_fa: ['آیکون برنامه ۵۱۲'], aliases_en: ['512 app icon'] },
  { key: 'pwa_icon_maskable_512', label: 'آیکون maskable برنامه (۵۱۲×۵۱۲)', hint: 'PNG مربعی ۵۱۲×۵۱۲ با لوگو در محدودهٔ امن مرکزی، تا برش شکل آیکون آن را نپوشاند.', aliases_fa: ['آیکون ماسک‌پذیر برنامه'], aliases_en: ['maskable app icon'] },
  { key: 'seo_share', label: 'تصویر اشتراک‌گذاری (SEO / OpenGraph)', hint: 'تصویر پیش‌فرض در تلگرام، لینکدین و موتورهای جستجو (PNG/JPG)', aliases_fa: ['تصویر سئو', 'تصویر شبکه اجتماعی'], aliases_en: ['social sharing image', 'open graph image'] },
  { key: 'default_image', label: 'تصویر پیش‌فرض محتوای بدون تصویر', hint: 'این تصویر جایگزین محتوای فاقد تصویر در تمام صفحات عمومی و مدیریتی است.', aliases_fa: ['تصویر جایگزین پیش‌فرض'], aliases_en: ['default content image', 'fallback image'] },
];

export const LOGO_FIELD_COPY_EN: Record<LogoEditorKey, { label: string; hint: string }> = {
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

export const SYSTEM_PAGE_CARDS: Array<{
  key: SystemPageKey;
  label: string;
  hasBadge?: boolean;
  hasCta?: boolean;
}> = [
  { key: 'maintenance', label: 'صفحه حالت تعمیرات فنی' },
  { key: 'error_404', label: 'صفحه خطای ۴۰۴ (یافت نشد)', hasCta: true },
  { key: 'error_403', label: 'صفحه خطای ۴۰۳ (عدم دسترسی)', hasCta: true },
  { key: 'error_500', label: 'صفحه خطای ۵۰۰ (سرور)', hasCta: true },
];

export const SYSTEM_PAGE_LABELS_EN: Record<SystemPageKey, string> = {
  maintenance: 'Maintenance page',
  error_404: '404 error page (not found)',
  error_403: '403 error page (access denied)',
  error_500: '500 error page (server error)',
};

export interface AdminDeepCommand {
  id: string;
  route: string;
  label_fa: string;
  label_en: string;
  aliases_fa?: string[];
  aliases_en?: string[];
  requiredPermission?: string;
  targetId?: string;
  targetLabel_fa?: string;
  targetLabel_en?: string;
  action?: AdminCommandAction;
}

const logoCommands: AdminDeepCommand[] = LOGO_FIELDS.map((field) => ({
  id: `logo-${field.key}`,
  route: '/admin/login-appearance',
  label_fa: field.label,
  label_en: LOGO_FIELD_COPY_EN[field.key].label,
  aliases_fa: field.aliases_fa,
  aliases_en: field.aliases_en,
  targetId: `login-logo-${field.key}`,
  targetLabel_fa: field.label,
  targetLabel_en: LOGO_FIELD_COPY_EN[field.key].label,
  action: { kind: 'logo-field', key: field.key },
}));

const themeCommands: AdminDeepCommand[] = [
  { id: 'theme-presets', route: '/admin/themes', label_fa: 'کتابچهٔ تم‌های آماده', label_en: 'Theme presets', targetLabel_fa: 'کتابچهٔ تم‌های آماده', targetLabel_en: 'Theme presets' },
  { id: 'theme-visual-style', route: '/admin/themes', label_fa: 'زبان بصری', label_en: 'Visual style', targetLabel_fa: 'زبان بصری', targetLabel_en: 'Visual style' },
  ...([
    ['site', 'صفحات عمومی', 'Public pages'],
    ['landing', 'لندینگ', 'Landing page'],
    ['admin', 'پنل مدیریت', 'Admin panel'],
  ] as const).map(([scope, scopeLabelFa, scopeLabelEn]) => ({
    id: `theme-button-shape-${scope}`,
    route: '/admin/themes',
    label_fa: `فرم دکمه‌ها — ${scopeLabelFa}`,
    label_en: `Button shape — ${scopeLabelEn}`,
    targetLabel_fa: 'فرم دکمه‌ها',
    targetLabel_en: 'Button shape',
    action: { kind: 'theme-scope' as const, key: scope },
  })),
  { id: 'theme-button-effect', route: '/admin/themes', label_fa: 'افکت دکمه', label_en: 'Button effect', targetLabel_fa: 'افکت دکمه', targetLabel_en: 'Button effect' },
  { id: 'theme-button-preview', route: '/admin/themes', label_fa: 'پیش‌نمایش دکمه‌ها', label_en: 'Button preview', targetLabel_fa: 'پیش‌نمایش دکمه‌ها', targetLabel_en: 'Button preview' },
  { id: 'theme-colors', route: '/admin/themes', label_fa: 'رنگ‌های این بخش', label_en: 'Colors for this section', targetLabel_fa: 'رنگ‌های این بخش', targetLabel_en: 'Colors for this section' },
  { id: 'theme-dashboard-appearance', route: '/admin/themes', label_fa: 'تنظیمات ظاهری داشبورد', label_en: 'Dashboard appearance', targetLabel_fa: 'تنظیمات ظاهری داشبورد', targetLabel_en: 'Dashboard appearance' },
];

const dashboardCardCommands: AdminDeepCommand[] = [
  ...([
    ['stat_projects', 'پروژه‌های ثبت‌شده', 'Registered projects'],
    ['stat_products', 'محصولات', 'Products'],
    ['stat_machinery', 'ماشین‌آلات', 'Machinery'],
    ['stat_contracts', 'قراردادهای ثبت‌شده', 'Registered contracts'],
    ['stat_licenses', 'گواهینامه‌ها و استانداردها', 'Certificates and standards'],
    ['stat_articles', 'اخبار و مقالات', 'News and articles'],
    ['stat_faqs', 'سوالات متداول', 'FAQs'],
    ['stat_albums', 'آلبوم‌های تصاویر', 'Photo albums'],
    ['stat_services', 'خدمات', 'Services'],
    ['stat_pages', 'صفحات سایت', 'Site pages'],
    ['stat_departments', 'واحدهای سازمانی', 'Departments'],
    ['stat_team_members', 'اعضای سازمان', 'Team members'],
    ['stat_partners', 'شرکای سازمان', 'Partners'],
    ['stat_messages', 'پیام‌ها و RFQ جدید', 'New messages and RFQs'],
    ['stat_users', 'کاربران سامانه', 'System users'],
  ] as const).map(([key, labelFa, labelEn]) => ({
    id: `dashboard-card-${key}`,
    route: '/admin',
    label_fa: labelFa,
    label_en: labelEn,
    targetId: `dashboard-card-${key}`,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
  ...([
    ['analytics', 'تعداد نمایش صفحه‌های عمومی', 'Public page views', ['آمار بازدید صفحه‌ها', 'تعداد بازدید']],
    ['range-views', 'نمایش صفحه در بازه انتخاب‌شده', 'Page views in selected range', []],
    ['daily-views', 'نمایش روزانهٔ صفحه · ۱۴ روز اخیر', 'Daily page views · last 14 days', []],
    ['monthly-views', 'نمایش ماهانهٔ صفحه · ۱۲ ماه اخیر', 'Monthly page views · last 12 months', []],
    ['projects-by-category', 'تعداد پروژه‌ها به تفکیک دسته فنی', 'Projects by technical category', []],
    ['project-statuses', 'وضعیت فعلی پروژه‌ها', 'Current project status', []],
    ['recent-messages', 'پیام‌ها و RFQهای اخیر', 'Recent messages and RFQs', []],
    ['recent-logs', 'لاگ‌های اخیر سیستم', 'Recent system activity', []],
    ['recent-notifications', 'اعلان‌های اخیر', 'Recent notifications', []],
  ] as const).map(([key, labelFa, labelEn, aliasesFa]) => ({
    id: `dashboard-card-${key}`,
    route: '/admin',
    label_fa: labelFa,
    label_en: labelEn,
    aliases_fa: [...aliasesFa],
    targetId: `dashboard-card-${key}`,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
];

const contentCommands: AdminDeepCommand[] = [
  { id: 'content-public-pagination', route: '/admin/content', label_fa: 'صفحه‌بندی فهرست‌های عمومی', label_en: 'Public listing pagination', targetLabel_fa: 'صفحه‌بندی فهرست‌های عمومی', targetLabel_en: 'Public listing pagination' },
];

const systemPageAliases: Partial<Record<SystemPageKey, { fa: string[]; en: string[] }>> = {
  maintenance: {
    fa: ['تعمیرات', 'صفحه تعمیرات', 'حالت تعمیرات'],
    en: ['maintenance mode', 'maintenance screen'],
  },
  error_404: {
    fa: ['404', 'خطای 404', 'صفحه 404', 'صفحه خطای 404', 'صفحه پیدا نشد', 'یافت نشد'],
    en: ['404', '404 page', '404 error', 'not found', 'page not found'],
  },
  error_403: {
    fa: ['403', 'خطای 403', 'صفحه 403', 'صفحه عدم دسترسی', 'دسترسی ممنوع'],
    en: ['403', '403 page', '403 error', 'access denied', 'forbidden'],
  },
  error_500: {
    fa: ['500', 'خطای 500', 'صفحه 500', 'خطای سرور'],
    en: ['500', '500 page', '500 error', 'server error'],
  },
};

const systemPageCommands: AdminDeepCommand[] = SYSTEM_PAGE_CARDS.map((page) => ({
  id: `system-page-${page.key}`,
  route: '/admin/login-appearance',
  label_fa: page.label,
  label_en: SYSTEM_PAGE_LABELS_EN[page.key],
  aliases_fa: systemPageAliases[page.key]?.fa,
  aliases_en: systemPageAliases[page.key]?.en,
  targetId: `system-page-${page.key}`,
  targetLabel_fa: page.label,
  targetLabel_en: SYSTEM_PAGE_LABELS_EN[page.key],
  action: { kind: 'system-page', key: page.key },
}));

const tabCommands: AdminDeepCommand[] = [
  ...[
    ['pages', 'صفحات عمومی', 'Public pages'],
    ['home', 'بخش‌های خانه', 'Homepage sections'],
    ['services', 'خدمات مهندسی', 'Engineering services'],
    ['banners', 'بنرها و CTA', 'Banners & CTAs'],
    ['kpis', 'شاخص‌های آماری', 'Key metrics'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `content-tab-${id}`,
    route: '/admin/content',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
  ...[
    ['company', 'اطلاعات شرکت و لوگو', 'Company & branding'],
    ['social', 'نوار تماس و شبکه‌های اجتماعی', 'Contact & social links'],
    ['email', 'تنظیمات ایمیل (SMTP)', 'Email (SMTP)'],
    ['sms', 'تنظیمات پنل پیامک (SMS)', 'SMS provider'],
    ['events', 'ایونت‌های اعلان', 'Notification events'],
    ['map_seo', 'نقشه، سئو و حالت نگهداری', 'Map, SEO & maintenance'],
    ['backup', 'پشتیبان‌گیری دیتابیس', 'Database backup'],
    ['logs', 'نگهداری لاگ‌ها', 'Log retention'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `settings-tab-${id}`,
    route: '/admin/settings',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
  ...[
    ['structure', 'ساختار', 'Structure'],
    ['team', 'مدیران و کارکنان', 'Managers & employees'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `organization-tab-${id}`,
    route: '/admin/organization',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
  ...[
    ['inbox', 'اعلان‌های پنل', 'Panel notifications'],
    ['custom', 'ارسال پیام سفارشی', 'Send custom message'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `notifications-tab-${id}`,
    route: '/admin/notifications',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
    requiredPermission: id === 'custom' ? 'settings.manage' : undefined,
  })),
  ...[
    ['slides', 'اسلایدهای صفحات', 'Page slides'],
    ['partners', 'لوگوهای اسلایدر صفحه اصلی', 'Homepage partner logos'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `slider-tab-${id}`,
    route: '/admin/slider',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
  ...[
    ['users', 'کاربران', 'Users'],
    ['roles', 'نقش‌ها و دسترسی‌ها', 'Roles & permissions'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `users-tab-${id}`,
    route: '/admin/users',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
  {
    id: 'menu-mobile-quick-nav',
    route: '/admin/menus',
    label_fa: 'منوی فوری موبایل',
    label_en: 'Mobile quick navigation',
    targetLabel_fa: 'منوی فوری موبایل',
    targetLabel_en: 'Mobile quick navigation',
  },
  ...[
    ['login', 'لاگین و ثبت‌نام', 'Login and registration'],
    ['fonts', 'فونت کل بخش‌ها', 'Fonts for all sections'],
    ['logos', 'لوگوها و فایل‌های متحرک', 'Logos and animated media'],
    ['pages', 'صفحات سیستمی', 'System pages'],
    ['preloader', 'تنظیمات پریلودر', 'Preloader settings'],
  ].map(([id, labelFa, labelEn]) => ({
    id: `appearance-tab-${id}`,
    route: '/admin/login-appearance',
    label_fa: labelFa,
    label_en: labelEn,
    targetLabel_fa: labelFa,
    targetLabel_en: labelEn,
  })),
];

const menuCommands: AdminDeepCommand[] = [
  {
    id: 'menu-header',
    route: '/admin/menus',
    label_fa: 'منوی سربرگ',
    label_en: 'Header menu',
    aliases_fa: ['منوی اصلی سایت', 'منوی هدر', 'مگامنو'],
    aliases_en: ['header navigation', 'mega menu'],
    targetId: 'menu-tab-header',
    targetLabel_fa: 'منوی سربرگ',
    targetLabel_en: 'Header menu',
    action: { kind: 'menu', key: 'header' },
  },
  {
    id: 'menu-footer',
    route: '/admin/menus',
    label_fa: 'منوی فوتر',
    label_en: 'Footer menu',
    aliases_fa: ['منوی پایین صفحه'],
    aliases_en: ['footer navigation'],
    targetId: 'menu-tab-footer',
    targetLabel_fa: 'منوی فوتر',
    targetLabel_en: 'Footer menu',
    action: { kind: 'menu', key: 'footer' },
  },
];

export const adminDeepCommands: AdminDeepCommand[] = [
  ...logoCommands,
  ...themeCommands,
  ...dashboardCardCommands,
  ...contentCommands,
  ...systemPageCommands,
  ...tabCommands,
  ...menuCommands,
];

const editDistance = (left: string, right: string): number => {
  const source = Array.from(left);
  const target = Array.from(right);
  const matrix = Array.from({ length: source.length + 1 }, () =>
    Array<number>(target.length + 1).fill(0));

  for (let row = 0; row <= source.length; row += 1) matrix[row][0] = row;
  for (let column = 0; column <= target.length; column += 1) matrix[0][column] = column;

  for (let row = 1; row <= source.length; row += 1) {
    for (let column = 1; column <= target.length; column += 1) {
      const substitution = source[row - 1] === target[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + substitution,
      );
      if (
        row > 1
        && column > 1
        && source[row - 1] === target[column - 2]
        && source[row - 2] === target[column - 1]
      ) {
        matrix[row][column] = Math.min(matrix[row][column], matrix[row - 2][column - 2] + 1);
      }
    }
  }

  return matrix[source.length][target.length];
};

export const scoreAdminCommand = (query: string, searchTerms: string[]): number | null => {
  const normalizedQuery = normalizeCommandPaletteText(query.trim());
  if (!normalizedQuery) return 0;

  const tokens = normalizedQuery.split(/[\s،,./\\:؛()[\]_-]+/u).filter(Boolean);
  const candidates = searchTerms
    .map((term) => normalizeCommandPaletteText(term))
    .filter(Boolean);
  if (tokens.length === 0 || candidates.length === 0) return null;

  let score = 0;
  let hasApproximateToken = false;
  const words = candidates.flatMap((candidate) =>
    candidate.split(/[\s،,./\\:؛()[\]_-]+/u).filter(Boolean));
  for (const token of tokens) {
    let bestMatch = 0;
    for (const word of words) {
      if (word === token) bestMatch = Math.max(bestMatch, 24);
      else if (word.startsWith(token)) bestMatch = Math.max(bestMatch, 18);
      else if (word.includes(token)) bestMatch = Math.max(bestMatch, 12);
    }
    if (bestMatch === 0) {
      if (token.length < 4) return null;
      const maxDistance = token.length >= 10 ? 2 : 1;
      const nearestDistance = words.reduce((nearest, word) => {
        if (Math.abs(word.length - token.length) > maxDistance) return nearest;
        return Math.min(nearest, editDistance(token, word));
      }, maxDistance + 1);
      if (nearestDistance > maxDistance) return null;
      bestMatch = nearestDistance === 1 ? 5 : 2;
      hasApproximateToken = true;
    }
    score += bestMatch;
  }

  if (candidates.some((candidate) => candidate === normalizedQuery)) score += 100;
  else if (candidates.some((candidate) => candidate.startsWith(normalizedQuery))) score += 60;
  else if (candidates.some((candidate) => candidate.includes(normalizedQuery))) score += 35;
  return hasApproximateToken ? score - 10_000 : score;
};
