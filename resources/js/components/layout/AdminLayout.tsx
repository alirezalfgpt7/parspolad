import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore.ts';
import { AdminSidebar, adminNavItems } from './AdminSidebar.tsx';
import { AdminCommandPalette } from './AdminCommandPalette.tsx';
import { AdminTopbar } from './AdminTopbar.tsx';
import { PageTransition } from '../effects/PageTransition.tsx';
import {
  highlightCommandPaletteSection,
  highlightCommandPaletteTarget,
} from '../../utils/commandPaletteHighlight.ts';

export const AdminLayout: React.FC = () => {
  const { user, logout, language, setLanguage, colorMode, toggleColorMode } = useAppStore();
  const [mini, setMini] = useState(() => {
    try {
      return localStorage.getItem('ppa_admin_sidebar_mini') === 'true';
    } catch (error) {
      console.warn('Could not read admin sidebar collapsed state:', error);
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [dockOpposite, setDockOpposite] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ppa_admin_dock') === 'opposite';
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const navigate = useNavigate();
  const adminHistory = useRef<string[]>([]);
  const openCommandPalette = useCallback(() => setCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setCommandPaletteOpen(false), []);

  useEffect(() => {
    const current = location.pathname + location.search;
    if (adminHistory.current.at(-1) !== current) {
      adminHistory.current.push(current);
      if (adminHistory.current.length > 20) adminHistory.current.shift();
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    const navigationState = location.state;
    if (
      typeof navigationState !== 'object'
      || navigationState === null
      || !('adminCommandPaletteHighlight' in navigationState)
      || (
        navigationState.adminCommandPaletteHighlight !== true
        && typeof navigationState.adminCommandPaletteHighlight !== 'string'
      )
    ) return undefined;

    const requestedTarget = navigationState.adminCommandPaletteHighlight;
    const paletteAction = 'adminCommandPaletteTarget' in navigationState
      ? navigationState.adminCommandPaletteTarget
      : null;
    const requestedThemeScope = typeof paletteAction === 'object' && paletteAction !== null
      && paletteAction.kind === 'theme-scope'
      && (
        paletteAction.key === 'site'
        || paletteAction.key === 'landing'
        || paletteAction.key === 'admin'
      )
      ? paletteAction.key
      : null;
    const actionTargetId = typeof paletteAction === 'object' && paletteAction !== null
      && typeof paletteAction.key === 'string'
      ? paletteAction.kind === 'logo-field'
        ? `login-logo-${paletteAction.key}`
        : paletteAction.kind === 'system-page'
          ? `system-page-${paletteAction.key}`
          : paletteAction.kind === 'menu'
            ? `menu-tab-${paletteAction.key}`
          : null
      : null;
    const requestedTargetId = 'adminCommandPaletteTargetId' in navigationState
      && typeof navigationState.adminCommandPaletteTargetId === 'string'
      ? navigationState.adminCommandPaletteTargetId
      : actionTargetId;
    const main = document.querySelector<HTMLElement>('.admin-shell main');
    let observer: MutationObserver | null = null;
    let fallbackTimeout: number | null = null;

    const highlightPageFallback = () => {
      const target = main?.querySelector<HTMLElement>('h1,h2,h3,[data-command-palette-target]')
        ?? document.querySelector<HTMLElement>('#admin-sidebar a[aria-current="page"]')
        ?? main;
      if (target) highlightCommandPaletteTarget(target);
    };

    if (requestedTarget === true) {
      fallbackTimeout = window.setTimeout(highlightPageFallback, 100);
    } else {
      const findAndHighlightRequestedTarget = (): boolean => {
        if (requestedThemeScope) {
          const scopeTab = main?.querySelector<HTMLElement>(
            `[data-command-search-id="theme-scope-tab-${requestedThemeScope}"]`,
          );
          if (scopeTab && scopeTab.getAttribute('aria-selected') !== 'true') {
            scopeTab.click();
            return false;
          }
        }
        if (requestedTargetId) {
          const target = Array.from(main?.querySelectorAll<HTMLElement>('[data-command-search-id]') ?? [])
            .find((element) => element.dataset.commandSearchId === requestedTargetId);
          if (target) {
            if (
              target.matches('[role="tab"],.modern-tab')
              && target.getAttribute('aria-selected') !== 'true'
            ) target.click();
            highlightCommandPaletteTarget(target);
            return true;
          }
        }
        return Boolean(main && highlightCommandPaletteSection(main, requestedTarget));
      };

      observer = new MutationObserver(() => {
        if (findAndHighlightRequestedTarget()) {
          observer?.disconnect();
          if (fallbackTimeout !== null) window.clearTimeout(fallbackTimeout);
        }
      });
      if (main) observer.observe(main, {
        attributes: true,
        attributeFilter: ['aria-selected'],
        childList: true,
        subtree: true,
        characterData: true,
      });

      if (!findAndHighlightRequestedTarget()) {
        fallbackTimeout = window.setTimeout(() => {
          if (!findAndHighlightRequestedTarget()) highlightPageFallback();
          observer?.disconnect();
        }, 5_000);
      }
    }

    return () => {
      if (fallbackTimeout !== null) window.clearTimeout(fallbackTimeout);
      observer?.disconnect();
    };
  }, [location.key, location.state]);

  const handleBack = () => {
    const current = location.pathname + location.search;
    if (adminHistory.current.at(-1) === current) adminHistory.current.pop();

    while (adminHistory.current.length > 0) {
      const previous = adminHistory.current.pop();
      const previousPath = previous?.split('?')[0];
      if (!previous || previousPath === '/login' || previousPath === '/') continue;
      navigate(previous);
      return true;
    }

    return false;
  };

  useEffect(() => {
    try {
      localStorage.setItem('ppa_admin_sidebar_mini', String(mini));
    } catch (error) {
      console.warn('Could not save admin sidebar collapsed state:', error);
    }
  }, [mini]);

  const currentItem = adminNavItems.find((item) => item.to === location.pathname) || adminNavItems[0];

  const handleToggleDock = () => {
    setDockOpposite((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ppa_admin_dock', next ? 'opposite' : 'default');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div
      className="admin-shell flex h-dvh min-h-0 overflow-hidden"
      data-sidebar-dock={dockOpposite ? 'opposite' : 'default'}
      data-sidebar-mini={mini}
      style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-text)' }}
    >
      {mobileOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-label="بستن منوی مدیریت"
        />
      )}
      <AdminSidebar
        user={user}
        language={language}
        mini={mini && !mobileOpen}
        mobileOpen={mobileOpen}
        onToggleMini={() => setMini((current) => !current)}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
        dockOpposite={dockOpposite}
      />

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AdminTopbar
          user={user}
          language={language}
          setLanguage={setLanguage}
          colorMode={colorMode}
          toggleColorMode={toggleColorMode}
          currentItem={currentItem}
          mobileSidebarOpen={mobileOpen}
          onToggleMobileSidebar={() => setMobileOpen((open) => !open)}
          dockOpposite={dockOpposite}
          onToggleDock={handleToggleDock}
          onLogout={handleLogout}
          onBack={handleBack}
          onExit={() => navigate('/')}
          onOpenCommandPalette={openCommandPalette}
        />

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>
      </div>
      <AdminCommandPalette
        open={commandPaletteOpen}
        user={user}
        language={language}
        onOpen={openCommandPalette}
        onClose={closeCommandPalette}
      />
    </div>
  );
};
