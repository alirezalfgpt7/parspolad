import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';

interface AdminPageHeaderProps {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  eyebrow?: string;
  actions?: React.ReactNode;
  actionsPlacement?: 'default' | 'left';
}

const englishTitles: Record<string, string> = {
  'مدیریت دیدگاه‌های مقالات': 'Article comments',
  'مدیریت اخبار و مقالات': 'News and articles',
  'مدیریت ماشین‌آلات': 'Machinery',
  'مدیریت محتوای سایت': 'Website content',
  'مدیریت قراردادها': 'Contracts',
  'مدیریت داده‌های محتوا': 'Content records',
  'ورود و خروج اکسل': 'Excel data transfer',
  'مدیریت گواهینامه‌ها و استانداردها': 'Licenses and standards',
  'مدیریت سوالات متداول': 'Frequently asked questions',
  'کتابخانه رسانه': 'Media library',
  'مدیریت پیام‌های تماس، استعلام‌های RFQ و تیکت‌ها': 'Contact messages, RFQs & tickets',
  'تنظیمات لاگین و تنظیمات ظاهری': 'Login and appearance settings',
  'مدیریت مگا منو و منوهای هدر/فوتر': 'Mega menu and header/footer navigation',
  'دفترچهٔ ایمیل و شماره‌ها': 'Email and phone directory',
  'مدیریت آلبوم تصاویر': 'Photo albums',
  'ساختار سازمانی، مدیران و تیم فنی': 'Organization and team',
  'مدیریت محصولات': 'Products',
  'پروفایل کاربری': 'User profile',
  'مرکز اعلان‌ها (Notification Center)': 'Notification center',
  'مدیریت پروژه‌ها': 'Projects',
  'لاگ فعالیت‌های سیستم': 'System activity logs',
  'مرکز تنظیمات': 'Settings center',
  'لوگوهای اسلایدر صفحه اصلی': 'Homepage slider logos',
  'مدیریت اسلایدر صفحات': 'Page sliders',
  'مدیریت کاربران سامانه': 'User management',
};

const englishDescriptions: Record<string, string> = {
  'دیدگاه‌ها تا زمان تأیید مدیر برای بازدیدکنندگان نمایش داده نمی‌شوند.': 'Comments remain hidden from visitors until approved by an administrator.',
  'خبرها و مقاله‌های دوزبانه، دسته‌بندی، نویسنده، کاور و زمان انتشار را مدیریت کنید.': 'Manage bilingual news and articles, categories, authors, cover images, and publication dates.',
  'مشخصات ماشین‌آلات را مدیریت کنید؛ تکمیل هیچ‌یک از فیلدها الزامی نیست.': 'Manage machinery details; all fields are optional.',
  'محتوای مسیرهای عمومی موجود و سکشن‌های صفحهٔ خانه را در بخش‌های جداگانه مدیریت کنید.': 'Manage public pages and homepage sections in separate workspaces.',
  'جست‌وجو، مرتب‌سازی و مدیریت قراردادها با بارگذاری صفحه‌ای.': 'Search, sort, and manage contracts with paginated results.',
  'بخش موردنظر را انتخاب کنید، اطلاعات همان بخش را جست‌وجو و مرتب کنید و فقط در صورت نیاز فرم افزودن یا ویرایش را باز کنید.': 'Choose a content area, search and sort its records, and open an editor when needed.',
  'مدیریت یکپارچه ورود و خروج داده‌های محتوا و دارایی‌های سازمان': 'Import and export content data and organization assets.',
  'فهرست جدولی، جست‌وجو و بارگذاری صفحه‌ای؛ نمایش کارتی گواهینامه‌ها در سایت عمومی باقی می‌ماند.': 'Manage licenses in a searchable, paginated table; the public site keeps its card layout.',
  'پرسش‌ها و پاسخ‌های منتشرشده در صفحهٔ سوالات متداول را مدیریت کنید.': 'Manage the questions and answers published on the FAQ page.',
  'مدیریت متمرکز فایل‌های بارگذاری‌شده در فضای ذخیره‌سازی سایت.': 'Manage files uploaded to the website storage.',
  'درخواست‌های همکاری و استعلام قیمت، پیام‌های فرم تماس و گفتگوهای پیگیری تیکت را بررسی و پاسخ دهید.': 'Review and respond to partnership requests, RFQs, contact messages, and ticket conversations.',
  'مدیریت ورود و ثبت‌نام، فونت‌ها، لوگوهای ثابت و متحرک و متون صفحات سیستمی؛ تنظیم رنگ‌بندی در استودیو هویت بصری انجام می‌شود.': 'Manage authentication, fonts, static and animated logos, and system-page text. Configure colors in the visual identity studio.',
  'زیرمنوها در مگا منوی سایت به‌شکل فهرست متنی نمایش داده می‌شوند؛ با رفتن نشانگر یا فوکوس روی هر مورد، تصویر و توضیح همان مورد در پیش‌نمایش دیده می‌شود. برای تغییر ترتیب، دستگیره کنار آیتم را بکشید و سپس منو را ذخیره کنید.': 'Mega-menu submenus appear as text lists. Hover or focus an item to preview its image and description; drag the handle to reorder, then save.',
  'اطلاعات تماس را دسته‌بندی، ویرایش و با عملیات گروهی مدیریت کنید.': 'Categorize and edit contact details, and manage them with bulk actions.',
  'آلبوم‌های عمومی را با تصاویر کتابخانه بسازید و چیدمان، تعداد ردیف و ستون و افکت نمایش آن‌ها را تنظیم کنید.': 'Create public albums from library images and configure their layout and display effects.',
  'تعریف واحدهای سازمانی، مدیران کلیدی، ترتیب نمایش چارت و تصویر هر عضو.': 'Define organizational units, key managers, chart order, and member photos.',
  'اطلاعات محصول، گالری تصاویر، ویدئوها و مستندات قابل دانلود را مدیریت کنید.': 'Manage product details, image galleries, videos, and downloadable documents.',
  'اطلاعات حساب، تصویر آواتار و تنظیمات احراز هویت دو مرحله‌ای را مدیریت کنید.': 'Manage account details, avatar, and two-factor authentication settings.',
  'اعلان‌های پنل را مدیریت کنید یا پیام سفارشی برای مخاطبان بفرستید.': 'Manage panel notifications or send custom messages to recipients.',
  'پروژه‌ها و دسته‌های فنی را جست‌وجو، مشاهده و مدیریت کنید.': 'Search, view, and manage projects and technical categories.',
  'مشاهده، خروجی اکسل و پاک‌سازی لاگ‌های فعالیت سیستم': 'View, export, and clean up system activity logs.',
  'مدیریت یکپارچهٔ پیکربندی و اطلاعات سامانه': 'Manage application configuration and system information.',
  'حساب‌های کاربری، نقش‌ها و دسترسی‌های سامانه را مدیریت کنید.': 'Manage user accounts, roles, and system permissions.',
};

export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  icon: Icon,
  title,
  description,
  eyebrow,
  actions,
  actionsPlacement = 'default',
}) => {
  const language = useAppStore((state) => state.language);
  const actionsOnPhysicalLeft = actionsPlacement === 'left';
  const localizedTitle = language === 'en' ? englishTitles[title] ?? title : title;
  const localizedDescription = language === 'en' && typeof description === 'string'
    ? englishDescriptions[description] ?? description
    : description;

  return (
    <header className="flex flex-col gap-5 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow) sm:p-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-start gap-4 lg:flex-1">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-(--theme-primary)/10 text-(--theme-primary-ink)">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--theme-primary-ink)">{eyebrow}</p>}
          <h1 className="mt-1 text-xl font-black text-(--theme-text) sm:text-2xl">{localizedTitle}</h1>
          {localizedDescription && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-(--theme-text-muted)">{localizedDescription}</p>}
        </div>
      </div>
      {actions && (
        <div className={`flex min-w-0 flex-wrap items-center gap-2 [&_a]:min-h-11 [&_button]:min-h-11 ${
          actionsOnPhysicalLeft
            ? 'lg:flex-none'
            : 'lg:flex-1 lg:justify-end'
        }`}>
          {actions}
        </div>
      )}
    </header>
  );
};
