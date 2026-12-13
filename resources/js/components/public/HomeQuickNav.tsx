import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  Boxes,
  BriefcaseBusiness,
  ChevronDown,
  Cog,
  Factory,
  Gauge,
  Handshake,
  House,
  Menu,
  Newspaper,
  Plus,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import type { MobileQuickNavItem } from '../../types/index.ts';
import { DEFAULT_MOBILE_QUICK_NAV } from '../../utils/mobileQuickNav.ts';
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

const getMobileQuickNavIcon = (item: MobileQuickNavItem): string => {
  const path = item.href.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  const recommendedIcon = QUICK_NAV_ROUTE_ICONS[path];
  if (path === '/' && item.href.includes('#')) {
    return LUCIDE_ICON_REGISTRY[item.icon] ? item.icon : 'Compass';
  }
  if (path === '/') return 'Home';
  if (recommendedIcon && (LEGACY_QUICK_NAV_ICONS.has(item.icon) || !LUCIDE_ICON_REGISTRY[item.icon])) {
    return recommendedIcon;
  }
  return LUCIDE_ICON_REGISTRY[item.icon] ? item.icon : recommendedIcon || 'Compass';
};

const WAVE_VIEW_HEIGHT = 96;
const WAVE_CAPSULE_TOP = 22;
const WAVE_CAPSULE_BOTTOM = 86;

const buildNeonWavePath = (width: number, crestCenterX: number): string => {
  const safeWidth = Math.max(260, width);
  const pad = 6;
  const top = WAVE_CAPSULE_TOP;
  const bottom = WAVE_CAPSULE_BOTTOM;
  const radius = (bottom - top) / 2;
  const peakY = 4;
  const leftFlatMin = pad + radius;
  const rightFlatMax = safeWidth - pad - radius;
  const cx = Math.min(Math.max(crestCenterX, leftFlatMin + 12), rightFlatMax - 12);

  const idealHalf = Math.min(62, Math.max(44, safeWidth * 0.165));
  const halfLeft = Math.min(idealHalf, Math.max(18, cx - leftFlatMin));
  const halfRight = Math.min(idealHalf, Math.max(18, rightFlatMax - cx));
  const leftStart = cx - halfLeft;
  const rightEnd = cx + halfRight;

  const c1L = halfLeft * 0.54;
  const c2L = halfLeft * 0.34;
  const c1R = halfRight * 0.54;
  const c2R = halfRight * 0.34;

  return [
    `M ${leftFlatMin} ${top}`,
    leftStart > leftFlatMin ? `L ${leftStart} ${top}` : '',
    `C ${leftStart + c1L} ${top}, ${cx - c2L} ${peakY}, ${cx} ${peakY}`,
    `C ${cx + c2R} ${peakY}, ${rightEnd - c1R} ${top}, ${rightEnd} ${top}`,
    rightEnd < rightFlatMax ? `L ${rightFlatMax} ${top}` : '',
    `A ${radius} ${radius} 0 0 1 ${rightFlatMax} ${bottom}`,
    `L ${leftFlatMin} ${bottom}`,
    `A ${radius} ${radius} 0 0 1 ${leftFlatMin} ${top}`,
    'Z',
  ].filter(Boolean).join(' ');
};

export const HomeQuickNav: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const bootstrap = useAppStore((state) => state.bootstrap);
  const isFa = language === 'fa';
  const [activeId, setActiveId] = useState(items[0].id);
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  const [mobileBarOpen, setMobileBarOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [barWidth, setBarWidth] = useState(380);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const waveBarRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Record<string, HTMLElement | null>>({});
  const collapseTimerRef = useRef<number | null>(null);
  const pendingSectionObserverRef = useRef<MutationObserver | null>(null);
  const pendingSectionTimeoutRef = useRef<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `neon-wave-clip-${uid}`;
  const strokeGradId = `neon-wave-stroke-${uid}`;
  const sheenGradId = `neon-wave-sheen-${uid}`;

  const configuredMobileItems = (bootstrap?.site?.mobile_quick_nav ?? DEFAULT_MOBILE_QUICK_NAV)
    ?.filter((item) => item.is_active)
    .sort((a, b) => (a.sort_order - b.sort_order) || a.id.localeCompare(b.id))
    .slice(0, 12);
  const mobileItems = configuredMobileItems.length > 0
    ? configuredMobileItems
    : DEFAULT_MOBILE_QUICK_NAV;

  const hasOverflowItems = mobileItems.length > 5;
  const barPrimaryItems = hasOverflowItems ? mobileItems.slice(0, 4) : mobileItems;
  const overflowItems = hasOverflowItems ? mobileItems.slice(4) : [];

  const isMobileHrefActive = useCallback((href: string) => {
    const sectionId = href.startsWith('/#')
      ? href.slice(2)
      : href.startsWith('#')
        ? href.slice(1)
        : null;
    if (sectionId) return currentPath === '/' && activeId === sectionId;
    if (href === '/') return currentPath === '/' && activeId === items[0].id;
    return href.startsWith('/') && currentPath.startsWith(href);
  }, [activeId, currentPath]);

  const hasActiveOverflow = overflowItems.some((item) => isMobileHrefActive(item.href));
  const activePrimaryItem = barPrimaryItems.find((item) => isMobileHrefActive(item.href));
  const fallbackCrestKey = hasOverflowItems
    ? '__more__'
    : barPrimaryItems[Math.floor(barPrimaryItems.length / 2)]?.id ?? '';
  const activeCrestKey = moreMenuOpen
    ? '__more__'
    : hasActiveOverflow
      ? '__more__'
      : activePrimaryItem?.id ?? fallbackCrestKey;

  const computeFallbackCrestX = useCallback((width: number) => {
    const slotCount = hasOverflowItems ? 5 : Math.max(1, barPrimaryItems.length);
    const orderedKeys = hasOverflowItems
      ? [barPrimaryItems[0]?.id, barPrimaryItems[1]?.id, '__more__', barPrimaryItems[2]?.id, barPrimaryItems[3]?.id]
      : barPrimaryItems.map((item) => item.id);
    const logicalIdx = Math.max(0, orderedKeys.indexOf(activeCrestKey));
    const visualIdx = isFa ? (slotCount - 1 - logicalIdx) : logicalIdx;
    const horizontalPad = 20;
    const innerW = Math.max(120, width - horizontalPad * 2);
    const colW = innerW / slotCount;
    return horizontalPad + colW * (visualIdx + 0.5);
  }, [activeCrestKey, barPrimaryItems, hasOverflowItems, isFa]);

  const measureTargetCrestX = useCallback((width: number) => {
    const bar = waveBarRef.current;
    const activeEl = slotRefs.current[activeCrestKey];
    if (activeEl && activeEl.offsetWidth > 0) {
      const parent = activeEl.offsetParent as HTMLElement | null;
      const parentLeft = parent && bar && parent !== bar ? parent.offsetLeft : 0;
      return parentLeft + activeEl.offsetLeft + activeEl.offsetWidth / 2;
    }
    return computeFallbackCrestX(width);
  }, [activeCrestKey, computeFallbackCrestX]);

  const [targetCrestX, setTargetCrestX] = useState(() => computeFallbackCrestX(380));
  const [animatedCrestX, setAnimatedCrestX] = useState(() => computeFallbackCrestX(380));
  const crestPosRef = useRef(animatedCrestX);
  const crestVelRef = useRef(0);
  const hasMountedCrestRef = useRef(false);

  const clearCollapseTimer = useCallback(() => {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  }, []);

  const clearPendingSectionWait = useCallback(() => {
    pendingSectionObserverRef.current?.disconnect();
    pendingSectionObserverRef.current = null;
    if (pendingSectionTimeoutRef.current !== null) {
      window.clearTimeout(pendingSectionTimeoutRef.current);
      pendingSectionTimeoutRef.current = null;
    }
  }, []);

  const closeAllMobileMenus = useCallback(() => {
    clearCollapseTimer();
    setMoreMenuOpen(false);
    setMobileBarOpen(false);
  }, [clearCollapseTimer]);

  const scheduleAutoCollapse = useCallback(() => {
    clearCollapseTimer();
    const prefersReducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setMobileBarOpen(false);
      return;
    }
    collapseTimerRef.current = window.setTimeout(() => {
      collapseTimerRef.current = null;
      setMobileBarOpen(false);
    }, 360);
  }, [clearCollapseTimer]);

  useEffect(() => () => clearCollapseTimer(), [clearCollapseTimer]);
  useEffect(() => () => clearPendingSectionWait(), [clearPendingSectionWait]);

  const navigateMobile = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    clearPendingSectionWait();
    if (
      !href.startsWith('/#')
      && !href.startsWith('#')
      && (!href.startsWith('/') || href.startsWith('//'))
    ) {
      closeAllMobileMenus();
      return;
    }

    event.preventDefault();
    setMoreMenuOpen(false);
    if (href.startsWith('/#')) {
      window.history.pushState(null, '', href);
      setCurrentPath(window.location.pathname);
      window.dispatchEvent(new PopStateEvent('popstate'));
      const sectionId = href.split('#')[1];
      if (sectionId) {
        setActiveId(sectionId);
        scrollToHomeSection(sectionId);
      }
      scheduleAutoCollapse();
      return;
    }
    if (href.startsWith('#')) {
      const section = document.getElementById(href.slice(1));
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      scheduleAutoCollapse();
      return;
    }
    window.history.pushState(null, '', href);
    setCurrentPath(window.location.pathname);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    scheduleAutoCollapse();
  };

  useEffect(() => {
    const syncPath = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  useEffect(() => {
    const bar = waveBarRef.current;
    if (!bar) return;

    const measure = () => {
      const nextWidth = Math.max(260, bar.clientWidth || 380);
      setBarWidth(nextWidth);
      const measuredTarget = measureTargetCrestX(nextWidth);
      setTargetCrestX(measuredTarget);
    };
    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [measureTargetCrestX, mobileBarOpen, mobileItems.length]);

  useLayoutEffect(() => {
    const bar = waveBarRef.current;
    const nextWidth = Math.max(260, bar?.clientWidth || barWidth);
    if (nextWidth !== barWidth) {
      setBarWidth(nextWidth);
    }
    const nextTarget = measureTargetCrestX(nextWidth);
    setTargetCrestX(nextTarget);
  }, [activeCrestKey, barWidth, isFa, measureTargetCrestX, mobileBarOpen]);

  useEffect(() => {
    if (!hasMountedCrestRef.current) {
      hasMountedCrestRef.current = true;
      crestPosRef.current = targetCrestX;
      crestVelRef.current = 0;
      setAnimatedCrestX(targetCrestX);
      return;
    }

    const prefersReducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      crestPosRef.current = targetCrestX;
      crestVelRef.current = 0;
      setAnimatedCrestX(targetCrestX);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const stiffness = 260;
    const damping = 24;

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const pos = crestPosRef.current;
      const vel = crestVelRef.current;
      const force = (targetCrestX - pos) * stiffness;
      const nextVel = (vel + force * dt) * Math.exp(-damping * dt);
      const nextPos = pos + nextVel * dt;

      crestPosRef.current = nextPos;
      crestVelRef.current = nextVel;
      setAnimatedCrestX(nextPos);

      if (Math.abs(targetCrestX - nextPos) > 0.35 || Math.abs(nextVel) > 0.5) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        crestPosRef.current = targetCrestX;
        crestVelRef.current = 0;
        setAnimatedCrestX(targetCrestX);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetCrestX]);

  useEffect(() => {
    if (!mobileBarOpen && !moreMenuOpen) return;
    const closeOnScroll = () => closeAllMobileMenus();
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !mobileNavRef.current?.contains(event.target)) {
        closeAllMobileMenus();
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (moreMenuOpen) {
        setMoreMenuOpen(false);
        return;
      }
      closeAllMobileMenus();
    };
    window.addEventListener('scroll', closeOnScroll, { passive: true });
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('scroll', closeOnScroll);
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [closeAllMobileMenus, mobileBarOpen, moreMenuOpen]);

  const scrollToSection = (section: HTMLElement) => {
    const headerHeight = document
      .querySelector<HTMLElement>('.public-header-shell')
      ?.getBoundingClientRect().height ?? 0;
    const top = section.getBoundingClientRect().top + window.scrollY - headerHeight;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  };

  const scrollToHomeSection = (sectionId: string) => {
    const section = document.getElementById(sectionId);
    if (section) {
      window.requestAnimationFrame(() => {
        if (section.isConnected) scrollToSection(section);
      });
      return;
    }

    if (typeof MutationObserver === 'undefined' || !document.body) return;
    const observer = new MutationObserver(() => {
      const mountedSection = document.getElementById(sectionId);
      if (!mountedSection) return;
      clearPendingSectionWait();
      window.requestAnimationFrame(() => {
        if (mountedSection.isConnected) scrollToSection(mountedSection);
      });
    });
    pendingSectionObserverRef.current = observer;
    observer.observe(document.body, { childList: true, subtree: true });
    pendingSectionTimeoutRef.current = window.setTimeout(clearPendingSectionWait, 5000);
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
    if (currentPath !== '/') {
      event.preventDefault();
      window.history.pushState(null, '', `/#${id}`);
      setCurrentPath('/');
      window.dispatchEvent(new PopStateEvent('popstate'));
      setActiveId(id);
      scrollToHomeSection(id);
      return;
    }

    const section = document.getElementById(id);
    if (!section) return;

    event.preventDefault();
    window.history.pushState(null, '', `#${id}`);
    setActiveId(id);
    scrollToSection(section);
  };

  const safeBarWidth = Math.max(260, barWidth);
  const wavePath = buildNeonWavePath(safeBarWidth, animatedCrestX);
  const crestPercent = Math.min(92, Math.max(8, (animatedCrestX / safeBarWidth) * 100));

  const renderMobileLink = (item: MobileQuickNavItem) => {
    const active = isMobileHrefActive(item.href);
    const isRaised = activeCrestKey === item.id;
    const label = (isFa ? item.label_fa : item.label_en)?.trim() ?? '';
    const iconName = getMobileQuickNavIcon(item);

    return (
      <a
        key={item.id}
        ref={(el) => {
          slotRefs.current[item.id] = el;
        }}
        href={item.href}
        tabIndex={mobileBarOpen ? 0 : -1}
        className="home-mobile-quick-nav-item"
        data-active={active}
        data-crest={isRaised}
        aria-current={active ? 'page' : undefined}
        aria-label={label || item.href}
        onClick={(event) => navigateMobile(event, item.href)}
      >
        <span className="home-mobile-quick-nav-icon" data-icon={iconName}>
          <DynamicLucideIcon name={iconName} fallback="Compass" className="h-4 w-4" />
        </span>
        {label && <span className="home-mobile-quick-nav-title">{label}</span>}
      </a>
    );
  };

  return (
    <nav
      className="home-quick-nav"
      dir={isFa ? 'rtl' : 'ltr'}
      aria-label={isFa ? 'ناوبری بخش‌های صفحه اصلی' : 'Homepage section navigation'}
    >
      {mobileItems.length > 0 && (
        <div
          className="home-mobile-quick-nav-shell"
          data-expanded={mobileBarOpen}
          ref={mobileNavRef}
          dir={isFa ? 'rtl' : 'ltr'}
        >
          <button
            type="button"
            className="home-mobile-quick-nav-launcher rounded-full"
            data-hidden={mobileBarOpen}
            aria-expanded={mobileBarOpen}
            aria-controls="home-mobile-quick-nav-bar"
            aria-label={isFa ? 'باز کردن منوی سریع' : 'Open quick navigation'}
            onClick={() => {
              clearCollapseTimer();
              setMobileBarOpen(true);
            }}
          >
            <span className="home-mobile-quick-nav-launcher-ring" aria-hidden="true" />
            <span className="home-mobile-quick-nav-launcher-core" aria-hidden="true">
              <Menu className="h-4 w-4" strokeWidth={2} />
            </span>
          </button>

          <div
            id="home-mobile-quick-nav-bar"
            className="home-mobile-quick-nav-stage"
            data-open={mobileBarOpen}
            aria-hidden={!mobileBarOpen}
          >
            {hasOverflowItems && (
              <div
                id="home-mobile-quick-nav-more-panel"
                className="home-mobile-quick-nav-more-panel"
                data-open={mobileBarOpen && moreMenuOpen}
                role="region"
                aria-label={isFa ? 'سایر بخش‌های منوی سریع' : 'More quick links'}
                aria-hidden={!(mobileBarOpen && moreMenuOpen)}
              >
                <div className="home-mobile-quick-nav-more-grid">
                  {overflowItems.map((item, index) => {
                    const active = isMobileHrefActive(item.href);
                    const label = (isFa ? item.label_fa : item.label_en)?.trim() ?? '';
                    const iconName = getMobileQuickNavIcon(item);
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        tabIndex={mobileBarOpen && moreMenuOpen ? 0 : -1}
                        className="home-mobile-quick-nav-more-item"
                        data-active={active}
                        aria-current={active ? 'page' : undefined}
                        aria-label={label || item.href}
                        style={{ animationDelay: `${index * 28}ms` }}
                        onClick={(event) => navigateMobile(event, item.href)}
                      >
                        <span className="home-mobile-quick-nav-icon" data-icon={iconName}>
                          <DynamicLucideIcon name={iconName} fallback="Compass" className="h-4 w-4" />
                        </span>
                        {label && <span className="home-mobile-quick-nav-more-title">{label}</span>}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div
              ref={waveBarRef}
              className="home-mobile-quick-nav-bar"
              role="navigation"
              aria-label={isFa ? 'منوی سریع موبایل' : 'Mobile quick navigation'}
            >
              <svg
                className="home-mobile-quick-nav-svg"
                viewBox={`0 0 ${safeBarWidth} ${WAVE_VIEW_HEIGHT}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                    <path d={wavePath} />
                  </clipPath>
                  <linearGradient
                    id={strokeGradId}
                    gradientUnits="userSpaceOnUse"
                    x1={animatedCrestX - 96}
                    y1="0"
                    x2={animatedCrestX + 96}
                    y2="0"
                  >
                    <stop offset="0%" stopColor="var(--quick-nav-wave-edge)" />
                    <stop offset="28%" stopColor="var(--quick-nav-wave-mid)" />
                    <stop offset="50%" stopColor="var(--quick-nav-wave-peak)" />
                    <stop offset="72%" stopColor="var(--quick-nav-wave-mid)" />
                    <stop offset="100%" stopColor="var(--quick-nav-wave-edge)" />
                  </linearGradient>
                  <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="rgb(255 255 255 / 66%)" />
                    <stop offset="55%" stopColor="rgb(255 255 255 / 14%)" />
                    <stop offset="100%" stopColor="rgb(255 255 255 / 0%)" />
                  </linearGradient>
                </defs>
                <path d={wavePath} className="home-mobile-quick-nav-glow" />
                <path
                  d={wavePath}
                  className="home-mobile-quick-nav-stroke"
                  stroke={`url(#${strokeGradId})`}
                />
                <path
                  d={wavePath}
                  className="home-mobile-quick-nav-sheen"
                  stroke={`url(#${sheenGradId})`}
                />
              </svg>

              <div
                className="home-mobile-quick-nav-glass"
                style={{
                  clipPath: `url(#${clipId})`,
                  WebkitClipPath: `url(#${clipId})`,
                  ['--wave-crest-x' as string]: `${crestPercent}%`,
                }}
                aria-hidden="true"
              />

              <div
                className="home-mobile-quick-nav-items"
                style={{
                  gridTemplateColumns: `repeat(${hasOverflowItems ? 5 : barPrimaryItems.length}, minmax(0, 1fr))`,
                }}
              >
                {hasOverflowItems ? (
                  <>
                    {renderMobileLink(barPrimaryItems[0])}
                    {renderMobileLink(barPrimaryItems[1])}
                    <button
                      ref={(el) => {
                        slotRefs.current.__more__ = el;
                      }}
                      type="button"
                      tabIndex={mobileBarOpen ? 0 : -1}
                      className="home-mobile-quick-nav-item home-mobile-quick-nav-crest-btn rounded-full"
                      data-crest={activeCrestKey === '__more__'}
                      data-active={hasActiveOverflow || moreMenuOpen}
                      aria-expanded={moreMenuOpen}
                      aria-controls="home-mobile-quick-nav-more-panel"
                      aria-label={moreMenuOpen
                        ? (isFa ? 'بستن سایر بخش‌ها' : 'Close more links')
                        : (isFa ? 'سایر بخش‌ها' : 'More links')}
                      onClick={() => {
                        clearCollapseTimer();
                        setMoreMenuOpen((open) => !open);
                      }}
                    >
                      <span className="home-mobile-quick-nav-icon home-mobile-quick-nav-crest-icon" aria-hidden="true">
                        <Plus className="h-4 w-4" strokeWidth={2.2} />
                      </span>
                      <span className="home-mobile-quick-nav-title">
                        {isFa ? 'بیشتر' : 'More'}
                      </span>
                    </button>
                    {renderMobileLink(barPrimaryItems[2])}
                    {renderMobileLink(barPrimaryItems[3])}
                  </>
                ) : (
                  barPrimaryItems.map((item) => renderMobileLink(item))
                )}
              </div>
            </div>

            <button
              type="button"
              tabIndex={mobileBarOpen ? 0 : -1}
              className="home-mobile-quick-nav-collapse rounded-full"
              aria-label={isFa ? 'جمع کردن منوی سریع' : 'Collapse quick navigation'}
              onClick={closeAllMobileMenus}
            >
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </button>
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
              href={currentPath === '/' ? `#${item.id}` : `/#${item.id}`}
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
