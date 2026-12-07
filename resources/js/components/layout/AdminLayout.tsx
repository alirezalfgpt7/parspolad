import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore.ts';
import { AdminSidebar, adminNavItems } from './AdminSidebar.tsx';
import { AdminTopbar } from './AdminTopbar.tsx';
import { PageTransition } from '../effects/PageTransition.tsx';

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

  useEffect(() => {
    const current = location.pathname + location.search;
    if (adminHistory.current.at(-1) !== current) {
      adminHistory.current.push(current);
      if (adminHistory.current.length > 20) adminHistory.current.shift();
    }
  }, [location.pathname, location.search]);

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
        />

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
};
