import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronLeft, Globe, LayoutDashboard, LogOut, Search, Undo2, UserRound, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import { acquireBodyScrollLock } from '../../utils/bodyScrollLock.ts';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { DynamicLucideIcon } from '../ui/LucideIconMap.tsx';
import {
  AnimatedHamburger,
  EffectAction,
  EffectNavLink,
  ExpandingSearchEffect,
  ThemeModeToggle,
} from '../effects/index.ts';
import type { MenuItem } from '../../types/index.ts';
import { ConfirmDialog } from '../ui/ConfirmDialog.tsx';
import { localizedText } from '../../utils/i18n.ts';

export const PublicNavbar: React.FC = () => {
  const { bootstrap, language, user, colorMode, previewMode, toggleColorMode, setLanguage, setSearchOpen, logout } = useAppStore();
  const effectiveColorMode = previewMode || colorMode;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [activeMegaId, setActiveMegaId] = useState<number | null>(null);
  const [activeMegaChildId, setActiveMegaChildId] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobileMenuId, setExpandedMobileMenuId] = useState<number | null>(null);
  const [mobileSearch, setMobileSearch] = useState('');
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const megaMenuCloseTimer = useRef<number | null>(null);
  const publicHistory = useRef<string[]>([]);

  useEffect(() => {
    if (publicHistory.current.at(-1) !== pathname) {
      publicHistory.current.push(pathname);
      if (publicHistory.current.length > 20) publicHistory.current.shift();
    }
  }, [pathname]);

  const goBack = () => {
    if (publicHistory.current.at(-1) === pathname) publicHistory.current.pop();
    navigate(publicHistory.current.pop() || '/');
  };

  const cancelMegaMenuClose = () => {
    if (megaMenuCloseTimer.current !== null) {
      window.clearTimeout(megaMenuCloseTimer.current);
      megaMenuCloseTimer.current = null;
    }
  };

  const scheduleMegaMenuClose = () => {
    cancelMegaMenuClose();
    megaMenuCloseTimer.current = window.setTimeout(() => {
      setActiveMegaId(null);
      setActiveMegaChildId(null);
      megaMenuCloseTimer.current = null;
    }, 160);
  };

  useEffect(() => () => cancelMegaMenuClose(), []);

  useEffect(() => {
    const updateScrolledState = () => {
      const next = window.scrollY > 8;
      setScrolled((current) => current === next ? current : next);
    };

    updateScrolledState();
    window.addEventListener('scroll', updateScrolledState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrolledState);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const releaseScrollLock = acquireBodyScrollLock();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileOpen]);

  const headerMenu = bootstrap?.menus?.find((m) => m.key === 'header');
  const navItems: MenuItem[] = (headerMenu?.items || []).filter((i) => i.is_active);
  const filteredMobileItems = useMemo(() => {
    const query = mobileSearch.trim().toLocaleLowerCase();
    if (!query) return navItems;

    return navItems.flatMap((item) => {
      const itemMatches = [item.title_fa, item.title_en, item.url]
        .some((value) => value.toLocaleLowerCase().includes(query));
      if (itemMatches) return [item];

      const matchingChildren = item.children?.filter((child) =>
        [child.title_fa, child.title_en, child.url, child.description_fa ?? '', child.description_en ?? '']
          .some((value) => value.toLocaleLowerCase().includes(query)),
      );
      return matchingChildren?.length ? [{ ...item, children: matchingChildren }] : [];
    });
  }, [navItems, mobileSearch]);
  const companyName = localizedText(language, bootstrap?.company?.name_fa, bootstrap?.company?.name_en);
  const menuBrandName = companyName || (language === 'fa' ? 'شرکت پارس پولاد آقایی' : 'PARS POOLAD AGHAEE');
  const configuredCtaUrl = bootstrap?.site?.header_cta_url || '/rfq';
  const ctaUrl = configuredCtaUrl.startsWith('/') && !configuredCtaUrl.startsWith('//')
    ? configuredCtaUrl
    : /^https?:\/\//i.test(configuredCtaUrl) ? configuredCtaUrl : '/rfq';
  const ctaLabel = user
    ? language === 'fa' ? 'پنل مدیریت' : 'Dashboard'
    : language === 'fa'
      ? bootstrap?.site?.header_cta_text_fa || 'درخواست همکاری'
      : bootstrap?.site?.header_cta_text_en || 'Request Quote';
  const ctaClassName = 'rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-opacity hover:opacity-90 whitespace-nowrap';
  const ctaStyle = { backgroundColor: 'var(--theme-btn-bg)', color: 'var(--theme-btn-text)' };
  const renderCta = () => {
    if (user && pathname === '/') {
      return (
        <>
          <Link
            to="/admin"
            style={ctaStyle}
            className="grid h-9 w-9 place-items-center rounded-lg shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-header-ink)"
            aria-label={language === 'fa' ? 'پنل مدیریت' : 'Admin dashboard'}
            title={language === 'fa' ? 'پنل مدیریت' : 'Admin dashboard'}
          >
            <LayoutDashboard className="h-4.5 w-4.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            style={ctaStyle}
            className="grid h-9 w-9 place-items-center rounded-lg shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-header-ink)"
            aria-label={language === 'fa' ? 'خروج از حساب' : 'Log out'}
            title={language === 'fa' ? 'خروج از حساب' : 'Log out'}
          >
            <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </>
      );
    }

    if (user) {
      return (
        <EffectAction
          as={Link}
          to="/admin"
          style={ctaStyle}
          className={`${ctaClassName} inline-flex h-9 items-center gap-2 lg:w-9 lg:justify-center lg:px-0 lg:py-0`}
          aria-label={language === 'fa' ? 'پنل مدیریت' : 'Admin dashboard'}
          title={language === 'fa' ? 'پنل مدیریت' : 'Admin dashboard'}
        >
          <LayoutDashboard className="hidden h-4.5 w-4.5 lg:block" aria-hidden="true" />
          <span className="lg:hidden">{ctaLabel}</span>
        </EffectAction>
      );
    }

    return ctaUrl.startsWith('/')
      ? <EffectAction as={Link} to={user ? '/admin' : ctaUrl} style={ctaStyle} className={ctaClassName}>{ctaLabel}</EffectAction>
      : <EffectAction as="a" href={user ? '/admin' : ctaUrl} rel="noreferrer" style={ctaStyle} className={ctaClassName}>{ctaLabel}</EffectAction>;
  };
  const closeMobileMenu = () => {
    setMobileOpen(false);
    setExpandedMobileMenuId(null);
    setMobileSearch('');
  };

  const activeMegaItem = navItems.find((i) => i.id === activeMegaId && i.children?.length);
  const activeMegaChild = activeMegaItem?.children?.find((child) => child.id === activeMegaChildId);
  const activeMegaImage = activeMegaChild?.image?.trim();
  const defaultMegaMenuImage = bootstrap?.logos?.mega_menu?.trim() || '/storage/logos/preloader.gif';

  return (
    <>
    <ConfirmDialog
      open={confirmLogout}
      onClose={() => setConfirmLogout(false)}
      onConfirm={() => {
        setConfirmLogout(false);
        void logout();
      }}
      title={language === 'fa' ? 'خروج از حساب' : 'Log out'}
      message={language === 'fa' ? 'آیا مطمئن هستید که می‌خواهید از حساب خود خارج شوید؟' : 'Are you sure you want to log out?'}
      confirmLabel={language === 'fa' ? 'خروج' : 'Log out'}
      cancelLabel={language === 'fa' ? 'انصراف' : 'Cancel'}
    />
    <header
      onMouseLeave={scheduleMegaMenuClose}
      style={{ color: 'var(--theme-header-text)' }}
      data-scrolled={scrolled}
      className={`public-navbar ${pathname === '/' ? 'public-navbar--landing' : ''} transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled ? 'is-scrolled shadow-lg shadow-slate-950/10' : 'shadow-none'
      }`}
    >
      <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 xl:gap-8 lg:px-8">
        {/* Zone 1: Menu control and brand */}
        <div
          className={`flex min-w-0 flex-1 items-center gap-2.5 lg:flex-none ${pathname !== '/' && language === 'fa' ? 'pl-12 lg:pl-0' : ''}`}
          dir={language === 'fa' ? 'rtl' : 'ltr'}
        >
          <button
            type="button"
            onClick={() => {
              setMobileOpen((open) => !open);
              setExpandedMobileMenuId(null);
              setMobileSearch('');
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-header-ink)"
            style={{ color: 'var(--theme-header-ink)' }}
            aria-label={language === 'fa' ? 'منو' : 'Menu'}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-menu"
          >
            <AnimatedHamburger open={mobileOpen} />
          </button>
          <Link
            to="/"
            dir={language === 'fa' ? 'rtl' : 'ltr'}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-lg font-extrabold tracking-tight"
          >
            <BrandLogo
              placement="about"
              alt={companyName ?? ''}
              className="h-9 w-9 shrink-0 rounded-lg"
            />
            <span className="min-w-0 flex-1 break-words whitespace-normal text-xs leading-tight sm:flex-none sm:max-w-[42vw] sm:truncate sm:text-sm lg:max-w-none lg:text-lg">
              {companyName}
            </span>
          </Link>
        </div>

        {/* Zone 2: 4–5 Clean Single-Line Nav Links with Dynamic Mega Menu */}
        <nav className="hidden items-center gap-4 lg:flex">
          {navItems.map((item) => {
            const hasChildren = Boolean(item.children && item.children.length > 0);
            const label = localizedText(language, item.title_fa, item.title_en);
            return (
              <div
                key={item.id}
                onMouseEnter={() => {
                  cancelMegaMenuClose();
                  setActiveMegaId(hasChildren ? item.id : null);
                  setActiveMegaChildId(null);
                }}
                className="relative py-4"
              >
                <EffectNavLink
                  to={item.url}
                  onFocus={() => {
                    cancelMegaMenuClose();
                    setActiveMegaId(hasChildren ? item.id : null);
                    setActiveMegaChildId(null);
                  }}
                  aria-current={pathname === item.url ? 'page' : undefined}
                  className="gap-1.5! py-1! text-[13px]!"
                >
                  {item.icon && <DynamicLucideIcon name={item.icon} className="h-4 w-4 opacity-75" />}
                  <span>{label}</span>
                  {hasChildren && <ChevronDown className="relative z-[1] h-3.5 w-3.5 opacity-60" />}
                </EffectNavLink>
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Search, Theme Toggle, Login & Primary CTA */}
        <div className={`flex shrink-0 items-center gap-2.5 ${pathname !== '/' && language === 'en' ? 'pr-12 lg:pr-0' : ''}`}>
          {pathname !== '/' && (
            <>
              <div className="hidden lg:block">
                <ExpandingSearchEffect
                  placeholder={language === 'fa' ? 'جستجو در سایت...' : 'Search site...'}
                  onTriggerSearch={(initialQuery) => setSearchOpen(true, initialQuery)}
                />
              </div>
              <div className="public-navbar-desktop-tools hidden items-center gap-2 lg:flex">
                <ThemeModeToggle
                  dark={effectiveColorMode === 'dark'}
                  onToggle={toggleColorMode}
                  compact
                  label={language === 'fa' ? 'تغییر حالت روشن/تاریک' : 'Toggle light/dark mode'}
                />
                <button
                  type="button"
                  onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')}
                  className="effect-navbar-control inline-flex h-8 w-8 items-center justify-center"
                  aria-label={language === 'fa' ? 'Switch to English' : 'Change language to Persian'}
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
          {!user && (
            <Link
              to="/login"
              className="hidden h-9 w-9 items-center justify-center rounded-full opacity-85 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-header-ink) sm:inline-flex"
              aria-label={language === 'fa' ? 'ورود' : 'Login'}
              title={language === 'fa' ? 'ورود' : 'Login'}
            >
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
          <div className="hidden items-center gap-2 sm:flex">{renderCta()}</div>
          {pathname !== '/' && (
            <button
              type="button"
              onClick={goBack}
              className={`effect-navbar-control absolute top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg lg:static lg:translate-y-0 ${
                language === 'fa' ? 'left-4' : 'right-4'
              }`}
              aria-label={language === 'fa' ? 'بازگشت به صفحهٔ قبل' : 'Go back to previous page'}
              title={language === 'fa' ? 'بازگشت' : 'Back'}
            >
              <Undo2
                className="h-4 w-4"
                style={{ transform: language === 'en' ? 'scaleX(-1)' : undefined }}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Mega Menu with Images */}
      {activeMegaItem && activeMegaItem.children && (
        <div
          key={activeMegaItem.id}
          style={{
            backgroundColor: 'color-mix(in srgb, color-mix(in srgb, var(--theme-surface) 78%, white 22%) 94%, transparent)',
            backdropFilter: 'saturate(170%) blur(16px)',
            WebkitBackdropFilter: 'saturate(170%) blur(16px)',
          }}
          onMouseEnter={cancelMegaMenuClose}
          className="theme-popover effect-dropdown-enter absolute left-1/2 top-full z-50 hidden w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 overflow-hidden rounded-b-2xl border-x border-y border-(--theme-header-border) text-(--theme-text) shadow-xl lg:block"
        >
          <div className="mx-auto grid max-w-3xl gap-3 px-3 py-3 sm:px-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-4">
            <nav
              aria-label={language === 'fa' ? `زیرمنوهای ${activeMegaItem.title_fa}` : `${activeMegaItem.title_en} submenu`}
              className="grid max-h-60 content-center justify-items-start gap-0.5 overflow-y-auto overscroll-contain pe-1"
            >
              {activeMegaItem.children.map((child, index) => {
                  const isPreviewed = activeMegaChild?.id === child.id;
                  return (
                  <Link
                    key={child.id}
                    to={child.url}
                    onClick={() => {
                      cancelMegaMenuClose();
                      setActiveMegaId(null);
                    }}
                    onMouseEnter={() => setActiveMegaChildId(child.id)}
                    onFocus={() => setActiveMegaChildId(child.id)}
                    aria-current={pathname === child.url ? 'page' : undefined}
                    className={`effect-dropdown-item group flex min-h-9 w-fit max-w-full items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors ${
                      isPreviewed
                        ? 'bg-(--theme-surface-muted) text-(--theme-primary-ink)'
                        : 'text-(--theme-text) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)'
                    }`}
                    style={{ animationDelay: `${index * 35}ms` }}
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[10px] font-bold ${
                      isPreviewed ? 'bg-(--theme-primary) text-(--theme-primary-foreground)' : 'bg-(--theme-surface)/60 text-(--theme-text-muted)'
                    }`}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 truncate text-xs font-semibold">
                      {language === 'fa' ? child.title_fa : child.title_en}
                    </span>
                    <ChevronLeft className={`relative z-10 h-3.5 w-3.5 shrink-0 transition-opacity ${isPreviewed ? 'opacity-100' : 'opacity-45'}`} aria-hidden="true" />
                  </Link>
                  );
              })}
            </nav>
            <div className="flex min-w-0 items-center justify-center gap-3 py-1">
              <ZeroBrokenImage
                key={activeMegaImage || defaultMegaMenuImage}
                src={activeMegaImage || defaultMegaMenuImage}
                alt={activeMegaChild ? (language === 'fa' ? activeMegaChild.title_fa : activeMegaChild.title_en) : menuBrandName}
                loading="lazy"
                className={`h-20 w-28 shrink-0 rounded-lg ${activeMegaImage ? 'object-cover' : 'object-contain'}`}
              />
              <div className="min-w-0">
                {activeMegaChild ? (
                  <>
                    <h2 className="mega-menu-preview-title truncate text-xs font-bold text-(--theme-text)">
                      {language === 'fa' ? activeMegaChild.title_fa : activeMegaChild.title_en}
                    </h2>
                    {(activeMegaChild.description_fa || activeMegaChild.description_en) && (
                      <p className="mt-1 line-clamp-3 text-[11px] leading-4 text-(--theme-text-muted)">
                        {language === 'fa' ? activeMegaChild.description_fa : activeMegaChild.description_en}
                      </p>
                    )}
                  </>
                ) : (
                  <span className="text-xs font-semibold text-(--theme-text-muted)">{menuBrandName}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </header>
    {typeof document !== 'undefined' && createPortal(
      <>
        <button
          type="button"
          className="effect-mobile-menu-backdrop"
          data-open={mobileOpen}
          aria-label={language === 'fa' ? 'بستن منو' : 'Close menu'}
          aria-hidden={!mobileOpen}
          disabled={!mobileOpen}
          onClick={closeMobileMenu}
        />
        <aside
          id="public-mobile-menu"
          className="effect-mobile-menu"
          style={{ color: 'var(--theme-header-text)' }}
          data-open={mobileOpen}
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
        >
          <div className="effect-mobile-menu-header">
            <div className="effect-mobile-menu-brand">
              <BrandLogo
                placement="about"
                alt={menuBrandName}
                className="h-9 w-9 shrink-0 rounded-lg"
              />
              <span>{menuBrandName}</span>
            </div>
            <button
              type="button"
              onClick={closeMobileMenu}
              className="effect-mobile-menu-close"
              aria-label={language === 'fa' ? 'بستن منو' : 'Close menu'}
            >
              <X aria-hidden="true" />
            </button>
          </div>
          <label className="effect-mobile-menu-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={mobileSearch}
              onChange={(event) => setMobileSearch(event.target.value)}
              placeholder={language === 'fa' ? 'جستجوی صفحه‌ها...' : 'Search pages...'}
              aria-label={language === 'fa' ? 'جستجو در منو' : 'Search menu'}
            />
            {mobileSearch && (
              <button
                type="button"
                onClick={() => setMobileSearch('')}
                aria-label={language === 'fa' ? 'پاک کردن جستجو' : 'Clear menu search'}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </label>
          <nav className="effect-mobile-menu-nav" aria-label={language === 'fa' ? 'فهرست اصلی' : 'Main menu'}>
            {filteredMobileItems.length === 0 ? (
              <p className="effect-mobile-menu-empty">
                {language === 'fa' ? 'صفحه‌ای پیدا نشد.' : 'No pages found.'}
              </p>
            ) : filteredMobileItems.map((item) => {
              const label = localizedText(language, item.title_fa, item.title_en);
              const hasChildren = Boolean(item.children?.length);
              const expanded = mobileSearch.trim()
                ? hasChildren
                : expandedMobileMenuId === item.id;

              return (
                <div key={item.id} className="effect-mobile-menu-item">
                  {hasChildren ? (
                    <>
                      <button
                        type="button"
                        className="effect-mobile-menu-link effect-mobile-menu-group"
                        onClick={() => setExpandedMobileMenuId(expanded ? null : item.id)}
                        aria-expanded={expanded}
                        aria-controls={`public-mobile-group-${item.id}`}
                      >
                        <span className="flex items-center gap-2">
                          {item.icon && <DynamicLucideIcon name={item.icon} className="h-4 w-4" />}
                          <span>{label}</span>
                        </span>
                        <ChevronDown className="effect-mobile-menu-chevron" aria-hidden="true" />
                      </button>
                      <div
                        id={`public-mobile-group-${item.id}`}
                        className="effect-mobile-submenu"
                        data-open={expanded}
                        aria-hidden={!expanded}
                        inert={!expanded}
                      >
                        <div className="effect-mobile-submenu-inner">
                          {item.children?.map((child) => (
                            <Link
                              key={child.id}
                              to={child.url}
                              onClick={closeMobileMenu}
                              aria-current={pathname === child.url ? 'page' : undefined}
                              className="effect-mobile-menu-link effect-mobile-menu-child"
                            >
                              <span className="flex items-center gap-2">
                                {child.icon && <DynamicLucideIcon name={child.icon} className="h-4 w-4" />}
                                <span>{localizedText(language, child.title_fa, child.title_en)}</span>
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <Link
                      to={item.url}
                      onClick={closeMobileMenu}
                      aria-current={pathname === item.url ? 'page' : undefined}
                      className="effect-mobile-menu-link"
                    >
                      <span className="flex items-center gap-2">
                        {item.icon && <DynamicLucideIcon name={item.icon} className="h-4 w-4" />}
                        <span>{label}</span>
                      </span>
                    </Link>
                  )}
                </div>
              );
            })}
          </nav>
          <div className="effect-mobile-menu-utilities">
            <span>{language === 'fa' ? 'حالت شب' : 'Night mode'}</span>
            <ThemeModeToggle
              dark={effectiveColorMode === 'dark'}
              onToggle={toggleColorMode}
              compact
              label={language === 'fa' ? 'تغییر حالت روشن/تاریک' : 'Toggle light/dark mode'}
            />
            <button
              type="button"
              onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')}
              aria-label={language === 'fa' ? 'Switch to English' : 'Change language to Persian'}
              className="effect-mobile-menu-language"
            >
              <Globe aria-hidden="true" />
              <span>{language === 'fa' ? 'English' : 'فارسی'}</span>
            </button>
          </div>
          <div className="effect-mobile-menu-footer">
            {user && pathname === '/' ? (
              <div className="flex items-center justify-center gap-2">
                <Link
                  to="/admin"
                  onClick={closeMobileMenu}
                  className="effect-mobile-menu-action effect-mobile-menu-action-primary grid h-11 w-11 place-items-center p-0"
                  aria-label={language === 'fa' ? 'پنل مدیریت' : 'Admin dashboard'}
                  title={language === 'fa' ? 'پنل مدیریت' : 'Admin dashboard'}
                >
                  <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => { closeMobileMenu(); setConfirmLogout(true); }}
                  className="effect-mobile-menu-action effect-mobile-menu-action-primary grid h-11 w-11 place-items-center p-0"
                  aria-label={language === 'fa' ? 'خروج از حساب' : 'Log out'}
                  title={language === 'fa' ? 'خروج از حساب' : 'Log out'}
                >
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <Link
                to={user ? '/admin' : '/login'}
                onClick={closeMobileMenu}
                className="effect-mobile-menu-action effect-mobile-menu-action-primary"
              >
                {user ? (language === 'fa' ? 'پنل مدیریت' : 'Admin') : (language === 'fa' ? 'ورود' : 'Login')}
              </Link>
            )}
            {!user && renderCta()}
          </div>
        </aside>
      </>,
      document.body,
    )}
    </>
  );
};
