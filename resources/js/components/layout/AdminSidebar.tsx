import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  ArrowLeftRight,
  Bell,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cog,
  FileSpreadsheet,
  FileText,
  Files,
  FolderKanban,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  MessagesSquare,
  Newspaper,
  Package,
  Palette,
  Search,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Users,
  UserCircle,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { Language, User } from '../../types/index.ts';
import { cn } from '../../utils/i18n.ts';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import '../effects/ProResponsiveSidebar.css';

export interface AdminNavItem {
  to: string;
  label_fa: string;
  label_en: string;
  icon: LucideIcon;
  requiredPermission?: string;
}

interface AdminNavGroup {
  id: string;
  label_fa: string;
  label_en: string;
  icon: LucideIcon;
  items: AdminNavItem[];
}

export const adminNavGroups: AdminNavGroup[] = [
  {
    id: 'overview',
    label_fa: 'نمای کلی',
    label_en: 'Overview',
    icon: LayoutDashboard,
    items: [
      { to: '/admin', label_fa: 'داشبورد مدیریتی', label_en: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    id: 'content',
    label_fa: 'محتوا و دارایی‌های سازمان',
    label_en: 'Content & corporate assets',
    icon: Layers,
    items: [
      { to: '/admin/projects', label_fa: 'مدیریت پروژه‌ها', label_en: 'Projects', icon: FolderKanban },
      { to: '/admin/products', label_fa: 'مدیریت محصولات', label_en: 'Products', icon: Package },
      { to: '/admin/machinery', label_fa: 'ماشین‌آلات', label_en: 'Machinery', icon: Cog },
      { to: '/admin/contracts', label_fa: 'مدیریت قراردادها', label_en: 'Contracts', icon: FileSpreadsheet },
      { to: '/admin/licenses', label_fa: 'مدیریت گواهینامه‌ها', label_en: 'Licenses & Certificates', icon: Award },
      { to: '/admin/articles', label_fa: 'اخبار و مقالات', label_en: 'News & Articles', icon: Newspaper },
      { to: '/admin/faqs', label_fa: 'سوالات متداول', label_en: 'FAQs', icon: HelpCircle },
      { to: '/admin/albums', label_fa: 'آلبوم تصاویر', label_en: 'Photo Albums', icon: Images },
      { to: '/admin/organization', label_fa: 'ساختار سازمانی و شرکا', label_en: 'Org & Partners', icon: Building2 },
    ],
  },
  {
    id: 'website',
    label_fa: 'تنظیمات وب‌سایت',
    label_en: 'Website configuration',
    icon: Palette,
    items: [
      { to: '/admin/content', label_fa: 'صفحات و مدیریت محتوای سایت', label_en: 'Pages & Site Content', icon: FileText },
      { to: '/admin/content-records', label_fa: 'مقادیر فیلدهای پویا', label_en: 'Dynamic Field Values', icon: Files },
      { to: '/admin/data-transfer', label_fa: 'ورود و خروج اکسل', label_en: 'Excel Data Transfer', icon: ArrowLeftRight },
      { to: '/admin/slider', label_fa: 'اسلایدر صفحه اول', label_en: 'Hero Slider', icon: Sliders },
      { to: '/admin/menus', label_fa: 'منو و مگامنو', label_en: 'Menus & Mega Menu', icon: Layers },
      { to: '/admin/themes', label_fa: 'تم و رنگ‌بندی صفحات', label_en: 'Themes & Colors', icon: Palette },
      { to: '/admin/login-appearance', label_fa: 'ظاهر، لوگو و صفحات ورود', label_en: 'Appearance & Login', icon: Sparkles },
      { to: '/admin/media', label_fa: 'کتابخانه رسانه و فایل‌ها', label_en: 'Media Library', icon: ImageIcon },
      { to: '/admin/settings', label_fa: 'تنظیمات و پشتیبان‌گیری', label_en: 'Settings & Backup', icon: Settings },
    ],
  },
  {
    id: 'operations',
    label_fa: 'سازمان و ارتباطات',
    label_en: 'Organization & communication',
    icon: Building2,
    items: [
      { to: '/admin/messages', label_fa: 'پیام‌ها و RFQ', label_en: 'Messages & RFQ', icon: MessageSquare },
      { to: '/admin/live-chat', label_fa: 'گفتگوی آنلاین', label_en: 'Live Chat', icon: MessagesSquare },
      { to: '/admin/comments', label_fa: 'دیدگاه‌های مقالات', label_en: 'Article Comments', icon: MessageSquare },
      { to: '/admin/notification-recipients', label_fa: 'دفترچهٔ ایمیل و شماره‌ها', label_en: 'Email & phone directory', icon: Users, requiredPermission: 'settings.manage' },
    ],
  },
  {
    id: 'system',
    label_fa: 'سیستم و دسترسی',
    label_en: 'System & access',
    icon: Settings,
    items: [
      { to: '/admin/users', label_fa: 'کاربران و ماتریس نقش‌ها', label_en: 'Users & RBAC', icon: Shield },
      { to: '/admin/reports', label_fa: 'لاگ‌های فعالیت سیستم', label_en: 'Activity Logs', icon: FileSpreadsheet },
      { to: '/admin/profile', label_fa: 'پروفایل و امنیت 2FA', label_en: 'Profile & 2FA', icon: UserCircle },
      { to: '/admin/notifications', label_fa: 'مرکز اعلان‌ها', label_en: 'Notifications', icon: Bell, requiredPermission: 'notifications.view' },
    ],
  },
];

export const adminNavItems = adminNavGroups.flatMap((group) => group.items);

export const getAdminNavGroupsForUser = (user: User | null) => adminNavGroups
  .map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.requiredPermission || user?.permissions.includes(item.requiredPermission)),
  }))
  .filter((group) => group.items.length > 0);

interface AdminSidebarProps {
  user: User | null;
  language: Language;
  mini: boolean;
  mobileOpen: boolean;
  onToggleMini: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
  dockOpposite?: boolean;
}

export type AdminSidebarMode = 'simple' | 'advanced';

const SIDEBAR_MODE_STORAGE_KEY = 'ppa_admin_sidebar_mode';
const SIDEBAR_GROUPS_STORAGE_KEY = 'ppa_admin_sidebar_groups';
const SIDEBAR_SIMPLE_GROUP_STORAGE_KEY = 'ppa_admin_sidebar_simple_group';
const SIDEBAR_SCROLL_STORAGE_KEY = 'ppa_admin_sidebar_scroll';

const readSidebarMode = (): AdminSidebarMode => {
  try {
    const saved = window.localStorage.getItem(SIDEBAR_MODE_STORAGE_KEY);
    return saved === 'advanced' ? 'advanced' : 'simple';
  } catch (error) {
    console.warn('Could not read admin sidebar mode:', error);
    return 'simple';
  }
};

const readSimpleGroup = (): string | null => {
  try {
    const saved = window.localStorage.getItem(SIDEBAR_SIMPLE_GROUP_STORAGE_KEY);
    return adminNavGroups.some((group) => group.id === saved) ? saved : null;
  } catch (error) {
    console.warn('Could not read the selected admin sidebar group:', error);
    return null;
  }
};

const defaultOpenGroups = (mode: AdminSidebarMode, pathname: string): Record<string, boolean> =>
  Object.fromEntries(adminNavGroups.map((group) => [
    group.id,
    mode === 'advanced' || group.items.some((item) => item.to === pathname),
  ]));

const readOpenGroups = (mode: AdminSidebarMode, pathname: string): Record<string, boolean> => {
  try {
    const saved = window.localStorage.getItem(`${SIDEBAR_GROUPS_STORAGE_KEY}_${mode}`)
      || (mode === 'advanced' ? window.localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY) : null);
    if (!saved) return defaultOpenGroups(mode, pathname);

    const parsed: unknown = JSON.parse(saved);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return defaultOpenGroups(mode, pathname);
    }

    const values = parsed as Record<string, unknown>;
    const defaults = defaultOpenGroups(mode, pathname);
    return Object.fromEntries(adminNavGroups.map((group) => {
      const isOpen = values[group.id];
      return [
        group.id,
        typeof isOpen === 'boolean' ? isOpen : defaults[group.id],
      ];
    }));
  } catch (error) {
    console.warn('Could not read admin sidebar group preferences:', error);
    return defaultOpenGroups(mode, pathname);
  }
};

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  user,
  language,
  mini,
  mobileOpen,
  onToggleMini,
  onCloseMobile,
  onLogout,
  dockOpposite = false,
}) => {
  const location = useLocation();
  const company = useAppStore((state) => state.bootstrap?.company);
  const companyName = language === 'fa'
    ? company?.name_fa || 'پارس پولاد آقایی'
    : company?.name_en || 'Pars Poolad Aghaee';
  const activeGroup = adminNavGroups.find((group) =>
    group.items.some((item) => item.to === location.pathname)
  );
  const previousPath = useRef(location.pathname);
  const sidebarRef = useRef<HTMLElement>(null);
  const sidebarNavRef = useRef<HTMLElement>(null);
  const sidebarSettingsRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [sidebarMode, setSidebarMode] = useState<AdminSidebarMode>(readSidebarMode);
  const [sidebarSettingsOpen, setSidebarSettingsOpen] = useState(false);
  const [simpleOpenGroup, setSimpleOpenGroup] = useState<string | null>(
    () => activeGroup?.id ?? readSimpleGroup(),
  );
  const [renderedSimpleGroupId, setRenderedSimpleGroupId] = useState<string | null>(
    () => activeGroup?.id ?? readSimpleGroup(),
  );
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    () => readOpenGroups(sidebarMode, location.pathname),
  );
  const sidebarScrollStorageKey = `${SIDEBAR_SCROLL_STORAGE_KEY}_${user?.id ?? 'guest'}`;

  useEffect(() => {
    const sidebarNav = sidebarNavRef.current;
    if (!sidebarNav) return;

    try {
      const savedScrollTop = window.sessionStorage.getItem(sidebarScrollStorageKey);
      if (savedScrollTop !== null) {
        const scrollTop = Number(savedScrollTop);
        if (Number.isFinite(scrollTop) && scrollTop >= 0) sidebarNav.scrollTop = scrollTop;
      }
    } catch (error) {
      console.warn('Could not restore admin sidebar scroll position:', error);
    }
  }, [sidebarScrollStorageKey]);

  const saveSidebarScroll = (event: React.UIEvent<HTMLElement>) => {
    try {
      window.sessionStorage.setItem(sidebarScrollStorageKey, String(event.currentTarget.scrollTop));
    } catch (error) {
      console.warn('Could not save admin sidebar scroll position:', error);
    }
  };

  useEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    if (activeGroup) {
      setOpenGroups((groups) => ({ ...groups, [activeGroup.id]: true }));
      setSimpleOpenGroup(activeGroup.id);
      setRenderedSimpleGroupId(activeGroup.id);
    }
  }, [activeGroup, location.pathname]);

  useEffect(() => {
    if (mobileOpen) setSimpleOpenGroup(null);
  }, [mobileOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_MODE_STORAGE_KEY, sidebarMode);
    } catch (error) {
      console.warn('Could not save admin sidebar mode:', error);
    }
  }, [sidebarMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(`${SIDEBAR_GROUPS_STORAGE_KEY}_${sidebarMode}`, JSON.stringify(openGroups));
    } catch (error) {
      console.warn('Could not save admin sidebar group preferences:', error);
    }
  }, [openGroups, sidebarMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SIDEBAR_SIMPLE_GROUP_STORAGE_KEY,
        simpleOpenGroup || 'closed',
      );
    } catch (error) {
      console.warn('Could not save the selected admin sidebar group:', error);
    }
  }, [simpleOpenGroup]);

  useEffect(() => {
    if (!sidebarSettingsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !sidebarSettingsRef.current?.contains(event.target)) {
        setSidebarSettingsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarSettingsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarSettingsOpen]);

  useEffect(() => {
    if (sidebarMode !== 'simple' || !simpleOpenGroup) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !sidebarRef.current?.contains(event.target)) {
        setSimpleOpenGroup(null);
        setSearchQuery('');
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSimpleOpenGroup(null);
        setSearchQuery('');
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarMode, simpleOpenGroup]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((groups) => ({ ...groups, [groupId]: !groups[groupId] }));
  };

  const changeSidebarMode = (mode: AdminSidebarMode) => {
    setSidebarMode(mode);
    setOpenGroups(readOpenGroups(mode, location.pathname));
    setSimpleOpenGroup(activeGroup?.id ?? null);
    setRenderedSimpleGroupId(activeGroup?.id ?? null);
    setSidebarSettingsOpen(false);
  };

  const toggleSimpleGroup = (groupId: string) => {
    if (simpleOpenGroup === groupId && !query) {
      setSimpleOpenGroup(null);
      return;
    }
    setRenderedSimpleGroupId(groupId);
    setSimpleOpenGroup(groupId);
  };

  const closeSimpleSubmenu = () => {
    setSimpleOpenGroup(null);
    setSearchQuery('');
  };

  const handleMainNavClick = (event: React.MouseEvent<HTMLElement>) => {
    if (sidebarMode !== 'simple' || !activeSimpleGroup) return;
    if (
      event.target instanceof Element
      && event.target.closest('button, a, input')
    ) return;
    closeSimpleSubmenu();
  };

  const handleMiniSearchExpand = () => {
    onToggleMini();
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 80);
  };

  const query = searchQuery.trim().toLocaleLowerCase();
  const visibleGroups = getAdminNavGroupsForUser(user)
    .map((group) => {
      const groupLabel = language === 'fa' ? group.label_fa : group.label_en;
      const groupMatches = Boolean(query) && groupLabel.toLocaleLowerCase().includes(query);
      return {
        ...group,
        items: group.items.filter((item) => {
          const label = language === 'fa' ? item.label_fa : item.label_en;
          return !query || groupMatches || label.toLocaleLowerCase().includes(query);
        }),
      };
    })
    .filter((group) => group.items.length > 0);
  const simpleVisibleGroup = visibleGroups.find((group) => group.id === simpleOpenGroup)
    || (query ? visibleGroups[0] : undefined);
  const activeSimpleGroup = sidebarMode === 'simple' ? simpleVisibleGroup : undefined;
  const renderedSimpleGroup = activeSimpleGroup
    || visibleGroups.find((group) => group.id === renderedSimpleGroupId);
  const submenuOpensRight = (language === 'en') !== dockOpposite;

  useEffect(() => {
    if (activeSimpleGroup) setRenderedSimpleGroupId(activeSimpleGroup.id);
  }, [activeSimpleGroup?.id]);

  const renderNavItem = (item: AdminNavItem, index: number, showLabel = false) => {
    const Icon = item.icon;
    const active = location.pathname === item.to;
    const label = language === 'fa' ? item.label_fa : item.label_en;

    return (
      <li
        key={item.to}
        style={{ animationDelay: `${index * 35}ms` }}
        className="effect-sidebar-item"
      >
        <Link
          to={item.to}
          onClick={onCloseMobile}
          title={mini && !showLabel ? label : undefined}
          aria-label={mini && !showLabel ? label : undefined}
          aria-current={active ? 'page' : undefined}
          className={cn('admin-sidebar-link admin-sidebar-dot-link', active && 'is-active')}
        >
          {!mini && <span className="admin-sidebar-dot" aria-hidden="true" />}
          <span className="admin-sidebar-icon">
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
          {(!mini || showLabel) && <span className="admin-sidebar-copy">{label}</span>}
        </Link>
      </li>
    );
  };

  return (
    <aside
      ref={sidebarRef}
      id="admin-sidebar"
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      data-mobile-open={mobileOpen}
      data-sidebar-mode={sidebarMode}
      data-simple-submenu-open={Boolean(activeSimpleGroup)}
      className={cn('admin-sidebar', mini ? 'admin-sidebar--mini' : 'admin-sidebar--wide')}
    >
      <button
        type="button"
        onClick={mobileOpen ? onCloseMobile : onToggleMini}
        className="admin-sidebar-collapse-straddle"
        title={mobileOpen
          ? language === 'fa' ? 'بستن منوی مدیریت' : 'Close sidebar'
          : mini ? (language === 'fa' ? 'باز کردن منو' : 'Expand') : (language === 'fa' ? 'حالت مینی' : 'Collapse')}
        aria-label={mobileOpen
          ? language === 'fa' ? 'بستن منوی مدیریت' : 'Close sidebar'
          : mini ? (language === 'fa' ? 'باز کردن منو' : 'Expand sidebar') : (language === 'fa' ? 'حالت مینی' : 'Collapse sidebar')}
      >
        {mobileOpen
          ? <X className="h-3.5 w-3.5" />
          : mini ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
      </button>

      <div className="admin-sidebar-header">
        <div className="admin-sidebar-brand">
          <Link to="/" className="admin-sidebar-brand-link" aria-label={companyName}>
            <span className="admin-sidebar-logo">
              <BrandLogo placement="admin_sidebar" alt="" className="h-full w-full" />
            </span>
            {!mini && (
              <span className="admin-sidebar-brand-copy">
                <span className="admin-sidebar-brand-name">{companyName}</span>
                <span className="admin-sidebar-brand-caption">
                  {language === 'fa' ? 'پنل مدیریت' : 'Admin Panel'}
                </span>
              </span>
            )}
          </Link>
        </div>

        <Link
          to="/admin/profile"
          onClick={onCloseMobile}
          title={mini ? (language === 'fa' ? 'پروفایل' : 'Profile') : undefined}
          aria-label={language === 'fa' ? 'پروفایل کاربری' : 'User profile'}
          className="admin-sidebar-profile"
        >
          <ZeroBrokenImage
            src={user?.avatar || '/storage/logos/logo-small.png'}
            alt=""
            className="admin-sidebar-avatar"
          />
          {!mini && (
            <span className="admin-sidebar-profile-copy">
              <span className="admin-sidebar-profile-name">{user?.name || 'مدیر پرتال'}</span>
              <span className="admin-sidebar-profile-role">{user?.email || 'مدیریت سامانه'}</span>
            </span>
          )}
        </Link>
      </div>

      <div className={cn('admin-sidebar-search', mini && 'admin-sidebar-search--mini')}>
        {mini ? (
          <button
            type="button"
            onClick={handleMiniSearchExpand}
            className="admin-sidebar-search-button"
            title={language === 'fa' ? 'جستجوی منو' : 'Search menu'}
            aria-label={language === 'fa' ? 'جستجوی منو' : 'Search menu'}
          >
            <Search className="h-4 w-4" />
          </button>
        ) : (
          <>
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={language === 'fa' ? 'جستجو در منو...' : 'Search menu...'}
              aria-label={language === 'fa' ? 'جستجو در منوی مدیریت' : 'Search admin menu'}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="admin-sidebar-search-clear"
                aria-label={language === 'fa' ? 'پاک کردن جستجو' : 'Clear search'}
              >
                ×
              </button>
            )}
          </>
        )}
      </div>

      <nav
        ref={sidebarNavRef}
        onClick={handleMainNavClick}
        onScroll={saveSidebarScroll}
        className="admin-sidebar-scroll admin-sidebar-nav"
        aria-label={language === 'fa' ? 'منوی مدیریت' : 'Admin navigation'}
      >
        {visibleGroups.length > 0 ? sidebarMode === 'simple' ? visibleGroups.map((group) => {
          const GroupIcon = group.icon;
          const isOpen = activeSimpleGroup?.id === group.id;
          const groupLabel = language === 'fa' ? group.label_fa : group.label_en;

          return (
            <div key={group.id} className="admin-sidebar-section">
              <button
                type="button"
                onClick={() => toggleSimpleGroup(group.id)}
                aria-expanded={isOpen}
                aria-controls={isOpen ? 'admin-sidebar-submenu' : undefined}
                title={mini ? groupLabel : undefined}
                aria-label={mini ? groupLabel : undefined}
                className={cn('admin-sidebar-group-toggle admin-sidebar-simple-group-toggle', isOpen && 'is-active')}
              >
                <GroupIcon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                {!mini && <span className="min-w-0 flex-1 truncate">{groupLabel}</span>}
                {!mini && (submenuOpensRight
                  ? <ChevronRight className="h-4 w-4 shrink-0" />
                  : <ChevronLeft className="h-4 w-4 shrink-0" />)}
              </button>
            </div>
          );
        }) : visibleGroups.map((group) => {
          const GroupIcon = group.icon;
          const isOpen = mini || Boolean(query) || Boolean(openGroups[group.id]);
          const groupLabel = language === 'fa' ? group.label_fa : group.label_en;

          return (
            <section key={group.id} aria-label={groupLabel} className="admin-sidebar-section">
              {!mini && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="admin-sidebar-group-toggle"
                >
                  <GroupIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                  <span className="min-w-0 flex-1 truncate">{groupLabel}</span>
                  <ChevronDown
                    className={cn('h-3.5 w-3.5 shrink-0 transition-transform duration-200', isOpen && 'rotate-180')}
                  />
                </button>
              )}
              <div className="effect-sidebar-items" data-open={isOpen}>
                <ul className={cn('admin-sidebar-list', !mini && 'admin-sidebar-sublist')}>
                  {group.items.map((item, index) => renderNavItem(item, index))}
                </ul>
              </div>
            </section>
          );
        }) : (
          <p className="admin-sidebar-empty">
            {language === 'fa' ? 'موردی پیدا نشد.' : 'No items found.'}
          </p>
        )}
      </nav>

      {sidebarMode === 'simple' && renderedSimpleGroup && (
        <div
          id="admin-sidebar-submenu"
          role="region"
          aria-label={language === 'fa' ? renderedSimpleGroup.label_fa : renderedSimpleGroup.label_en}
          aria-hidden={!activeSimpleGroup}
          inert={!activeSimpleGroup}
          data-open={Boolean(activeSimpleGroup)}
          onTransitionEnd={(event) => {
            if (
              event.target === event.currentTarget
              && event.propertyName === 'transform'
              && !activeSimpleGroup
            ) {
              setRenderedSimpleGroupId(null);
            }
          }}
          className="admin-sidebar-submenu-flyout"
        >
          <div className="admin-sidebar-submenu-header">
            <button
              type="button"
              onClick={closeSimpleSubmenu}
              className="admin-sidebar-submenu-back"
              aria-label={language === 'fa' ? 'بازگشت به گروه‌های اصلی' : 'Back to main groups'}
            >
              {language === 'fa' ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              <span>{language === 'fa' ? 'گروه‌های اصلی' : 'Main groups'}</span>
            </button>
            <h2 className="admin-sidebar-submenu-title">
              {language === 'fa' ? renderedSimpleGroup.label_fa : renderedSimpleGroup.label_en}
            </h2>
          </div>
          <ul className="admin-sidebar-list admin-sidebar-submenu-list">
            {renderedSimpleGroup.items.map((item, index) => renderNavItem(item, index, true))}
          </ul>
        </div>
      )}

      <div className="admin-sidebar-footer">
        <div className="admin-sidebar-footer-actions">
          <div className="admin-sidebar-settings-anchor" ref={sidebarSettingsRef}>
            <button
              type="button"
              onClick={() => setSidebarSettingsOpen((open) => !open)}
              className="admin-sidebar-footer-action"
              title={language === 'fa' ? 'تنظیمات تم و سایدبار' : 'Theme and sidebar settings'}
              aria-label={language === 'fa' ? 'تنظیمات تم و سایدبار' : 'Theme and sidebar settings'}
              aria-haspopup="menu"
              aria-expanded={sidebarSettingsOpen}
              aria-controls="admin-sidebar-settings"
            >
              <Settings className="h-4 w-4 shrink-0" />
            </button>
            {sidebarSettingsOpen && (
              <div className="admin-sidebar-settings-popover">
                <p className="admin-sidebar-settings-title">
                  {language === 'fa' ? 'حالت نمایش سایدبار' : 'Sidebar display mode'}
                </p>
                <div
                  id="admin-sidebar-settings"
                  role="menu"
                  aria-label={language === 'fa' ? 'تنظیمات سایدبار' : 'Sidebar settings'}
                >
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={sidebarMode === 'simple'}
                    onClick={() => changeSidebarMode('simple')}
                    className="admin-sidebar-settings-option"
                  >
                    {language === 'fa' ? 'سایدبار ساده' : 'Simple sidebar'}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={sidebarMode === 'advanced'}
                    onClick={() => changeSidebarMode('advanced')}
                    className="admin-sidebar-settings-option"
                  >
                    {language === 'fa' ? 'سایدبار پیشرفته' : 'Advanced sidebar'}
                  </button>
                  <Link
                    to="/admin/themes"
                    role="menuitem"
                    onClick={() => {
                      setSidebarSettingsOpen(false);
                      onCloseMobile();
                    }}
                    className="admin-sidebar-settings-option admin-sidebar-theme-link"
                  >
                    <Settings className="h-4 w-4" />
                    {language === 'fa' ? 'تنظیمات تم' : 'Theme settings'}
                  </Link>
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="admin-sidebar-footer-action admin-sidebar-logout"
            title={language === 'fa' ? 'خروج از حساب' : 'Sign out'}
            aria-label={language === 'fa' ? 'خروج از حساب' : 'Sign out'}
          >
            <LogOut className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </aside>
  );
};
