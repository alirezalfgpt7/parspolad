import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Boxes, BriefcaseBusiness, ChevronRight, Cog, Factory, Gauge, Handshake, House, Newspaper } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import { DynamicLucideIcon, LUCIDE_ICON_REGISTRY } from '../ui/LucideIconMap.tsx';
import './HomeQuickNav.css';

interface QuickNavItem {
  id: string;
  labelFa: string;
  labelEn: string;
  icon: React.ReactNode;
}

const items: QuickNavItem[] = [
  {
    id: 'home-slider',
    labelFa: 'خانه',
    labelEn: 'Home',
    icon: <House strokeWidth={1.8} />,
  },
  {
    id: 'home-performance',
    labelFa: 'شاخص‌ها',
    labelEn: 'Performance',
    icon: <Gauge strokeWidth={1.8} />,
  },
  {
    id: 'home-capabilities',
    labelFa: 'توانمندی‌ها',
    labelEn: 'Capabilities',
    icon: <Cog strokeWidth={1.8} />,
  },
  {
    id: 'home-products',
    labelFa: 'تجهیزات',
    labelEn: 'Products',
    icon: <Boxes strokeWidth={1.8} />,
  },
  {
    id: 'home-spotlight',
    labelFa: 'معرفی',
    labelEn: 'Overview',
    icon: <Factory strokeWidth={1.8} />,
  },
  {
    id: 'home-projects',
    labelFa: 'پروژه‌ها',
    labelEn: 'Projects',
    icon: <BriefcaseBusiness strokeWidth={1.8} />,
  },
  {
    id: 'home-partners',
    labelFa: 'همکاران',
    labelEn: 'Partners',
    icon: <Handshake strokeWidth={1.8} />,
  },
  {
    id: 'home-news',
    labelFa: 'اخبار',
    labelEn: 'News',
    icon: <Newspaper strokeWidth={1.8} />,
  },
];

const DEFAULT_MOBILE_QUICK_NAV = [
  { id: 'home', label_fa: 'خانه', label_en: 'Home', icon: 'Home', href: '/', is_active: true, sort_order: 0 },
  { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'FolderKanban', href: '/projects', is_active: true, sort_order: 1 },
  { id: 'products', label_fa: 'تجهیزات', label_en: 'Equipment', icon: 'Boxes', href: '/machinery', is_active: true, sort_order: 2 },
  { id: 'organization', label_fa: 'ساختار', label_en: 'Organization', icon: 'Building2', href: '/org-chart', is_active: true, sort_order: 3 },
  { id: 'contact', label_fa: 'تماس', label_en: 'Contact', icon: 'Phone', href: '/contact', is_active: true, sort_order: 4 },
  { id: 'about', label_fa: 'درباره ما', label_en: 'About', icon: 'Eye', href: '/about', is_active: true, sort_order: 5 },
  { id: 'services', label_fa: 'خدمات', label_en: 'Services', icon: 'Wrench', href: '/services', is_active: true, sort_order: 6 },
  { id: 'news', label_fa: 'اخبار', label_en: 'News', icon: 'FileCheck2', href: '/news', is_active: true, sort_order: 7 },
];

const QUICK_NAV_ROUTE_ICONS: Record<string, string> = {
  '/': 'Home',
  '/projects': 'FolderKanban',
  '/machinery': 'Boxes',
  '/products': 'Boxes',
  '/org-chart': 'Building2',
  '/contact': 'Phone',
  '/about': 'Eye',
  '/services': 'Wrench',
  '/news': 'FileCheck2',
};

const LEGACY_QUICK_NAV_ICONS = new Set(['House', 'BriefcaseBusiness', 'Shield', 'ShieldCheck']);

const getMobileQuickNavIcon = (item: (typeof DEFAULT_MOBILE_QUICK_NAV)[number]): string => {
  const path = item.href.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  const recommendedIcon = QUICK_NAV_ROUTE_ICONS[path];

  if (path === '/') return 'Home';
  if (recommendedIcon && (LEGACY_QUICK_NAV_ICONS.has(item.icon) || !LUCIDE_ICON_REGISTRY[item.icon])) {
    return recommendedIcon;
  }

  return LUCIDE_ICON_REGISTRY[item.icon] ? item.icon : recommendedIcon || 'Compass';
};

export const HomeQuickNav: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const bootstrap = useAppStore((state) => state.bootstrap);
  const isFa = language === 'fa';
  const [activeId, setActiveId] = useState(items[0].id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [armedMobileItemId, setArmedMobileItemId] = useState<string | null>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const configuredMobileItems = (bootstrap?.site?.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)
    ?.filter((item) => item.is_active)
    .sort((a, b) => (a.sort_order - b.sort_order) || a.id.localeCompare(b.id))
    .slice(0, 12);
  const mobileItems = configuredMobileItems.length > 0
    ? configuredMobileItems
    : DEFAULT_MOBILE_QUICK_NAV;

  const navigateMobile = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    setArmedMobileItemId(null);
    if (href.startsWith('/#')) {
      const hash = href.slice(1);
      window.history.pushState(null, '', hash);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.requestAnimationFrame(() => {
        const sectionId = href.split('#')[1];
        const section = sectionId ? document.getElementById(sectionId) : null;
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }
    if (href.startsWith('#')) {
      const section = document.getElementById(href.slice(1));
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    window.history.pushState(null, '', href);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const closeMenu = () => {
      setMobileMenuOpen(false);
      setArmedMobileItemId(null);
    };
    const closeOnScroll = () => closeMenu();
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !mobileNavRef.current?.contains(event.target)) {
        closeMenu();
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu();
    };

    window.addEventListener('scroll', closeOnScroll, { passive: true });
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('scroll', closeOnScroll);
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileMenuOpen]);
  const scrollToSection = (section: HTMLElement) => {
    const headerHeight = document
      .querySelector<HTMLElement>('.public-header-shell')
      ?.getBoundingClientRect().height ?? 0;
    const top = section.getBoundingClientRect().top + window.scrollY - headerHeight;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    const updateActiveSection = () => {
      const sections = items
        .map((item) => document.getElementById(item.id))
        .filter((section): section is HTMLElement => Boolean(section));
      if (!sections.length) return;

      const headerHeight = document
        .querySelector<HTMLElement>('.public-header-shell')
        ?.getBoundingClientRect().height ?? 0;
      const activationLine = headerHeight + window.innerHeight * 0.3;
      const activeSection = [...sections]
        .reverse()
        .find((section) => section.getBoundingClientRect().top <= activationLine)
        ?? sections[0];

      setActiveId((current) => current === activeSection.id ? current : activeSection.id);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection);
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, []);

  useLayoutEffect(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'reload') {
      const previousScrollRestoration = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      setActiveId(items[0].id);
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

      return () => {
        window.history.scrollRestoration = previousScrollRestoration;
      };
    }

    const hashId = window.location.hash.slice(1);
    if (!items.some((item) => item.id === hashId)) return;

    setActiveId(hashId);
    const frame = window.requestAnimationFrame(() => {
      const section = document.getElementById(hashId);
      if (section) scrollToSection(section);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const navigateTo = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const section = document.getElementById(id);
    if (!section) return;

    event.preventDefault();
    window.history.pushState(null, '', `#${id}`);
    setActiveId(id);
    scrollToSection(section);
  };

  return (
    <nav
      className="home-quick-nav"
      dir={isFa ? 'rtl' : 'ltr'}
      aria-label={isFa ? 'ناوبری بخش‌های صفحه اصلی' : 'Homepage section navigation'}
    >
      {mobileItems.length > 0 && (
        <div
          className="home-mobile-quick-nav-drawer"
          ref={mobileNavRef}
          dir="ltr"
        >
          <button
            type="button"
            className="home-mobile-quick-nav-trigger rounded-full"
            aria-label={mobileMenuOpen
              ? (isFa ? 'بستن منوی سریع' : 'Close quick navigation')
              : (isFa ? 'باز کردن منوی سریع' : 'Open quick navigation')}
            aria-expanded={mobileMenuOpen}
            aria-controls="home-mobile-quick-nav-panel"
            onClick={() => {
              setArmedMobileItemId(null);
              setMobileMenuOpen((open) => !open);
            }}
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <div
            id="home-mobile-quick-nav-panel"
            className="home-mobile-quick-nav-panel"
            data-open={mobileMenuOpen}
            dir={isFa ? 'rtl' : 'ltr'}
            role="navigation"
            aria-label={isFa ? 'منوی سریع موبایل' : 'Mobile quick navigation'}
            aria-hidden={!mobileMenuOpen}
          >
            {mobileItems.map((item, index) => {
              const active = item.href === '/'
                ? window.location.pathname === '/'
                : item.href.startsWith('/') && window.location.pathname.startsWith(item.href);
              const label = isFa ? item.label_fa : item.label_en;
              const isArmed = armedMobileItemId === item.id;
              const iconName = getMobileQuickNavIcon(item);
              return (
                <a
                  key={item.id}
                  href={item.href}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className="home-mobile-quick-nav-item"
                  data-active={active}
                  data-armed={isArmed}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  aria-describedby={isArmed ? 'home-mobile-quick-nav-tooltip' : undefined}
                  style={{ animationDelay: `${index * 35}ms` }}
                  onClick={(event) => {
                    if (armedMobileItemId !== item.id) {
                      event.preventDefault();
                      setArmedMobileItemId(item.id);
                      return;
                    }
                    navigateMobile(event, item.href);
                  }}
                >
                  <span className="home-mobile-quick-nav-icon" data-icon={iconName}>
                    <DynamicLucideIcon name={iconName} fallback="Compass" className="h-4 w-4" />
                  </span>
                  {isArmed && (
                    <span
                      id="home-mobile-quick-nav-tooltip"
                      className="home-mobile-quick-nav-title"
                      role="tooltip"
                      aria-live="polite"
                    >
                      {label}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </div>
      )}
      <div className="home-quick-nav-list">
        {items.map((item, index) => {
          const active = activeId === item.id;
          const label = isFa ? item.labelFa : item.labelEn;

          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="home-quick-nav-tab"
              data-active={active}
              data-index={index + 1}
              aria-current={active ? 'location' : undefined}
              aria-label={`${item.labelFa} — ${item.labelEn}`}
              onClick={(event) => navigateTo(event, item.id)}
            >
              <span className="home-quick-nav-icon">
                {item.icon}
              </span>

              <span className="home-quick-nav-copy">
                <span className="home-quick-nav-title">{label}</span>
                <span className="home-quick-nav-subtitle">
                  {isFa ? item.labelEn : item.labelFa}
                </span>
              </span>

              <span className="home-quick-nav-active-mark" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </nav>
  );
};
