import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import { normalizePreloaderSettings } from '../../utils/brandingDefaults.ts';
import { PagePreloader } from './PagePreloader.tsx';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';

const HOME_PRELOADER_SESSION_KEY = 'ppa_home_preloader_seen_v3';

const hasSeenHomePreloader = (): boolean => {
  try {
    return window.sessionStorage.getItem(HOME_PRELOADER_SESSION_KEY) === 'true';
  } catch (error) {
    console.warn('Could not read the home preloader session state:', error);
    return false;
  }
};

export const HomeNavigationPreloader: React.FC = () => {
  const { pathname } = useLocation();
  const bootstrapPreloader = useAppStore((state) => state.bootstrap?.preloader);
  const cachedPreloader = useAppStore((state) => state.cachedPreloader);
  const language = useAppStore((state) => state.language);
  const preloaderSettings = normalizePreloaderSettings(
    bootstrapPreloader ?? cachedPreloader,
  );
  const duration = preloaderSettings.initial_display_duration_ms;
  const [seenOnInitialRender] = useState(hasSeenHomePreloader);
  const [visible, setVisible] = useState(
    () => pathname === '/' && preloaderSettings.initial.enabled && !seenOnInitialRender,
  );
  const [startedThisSession, setStartedThisSession] = useState(
    () => pathname === '/' && seenOnInitialRender,
  );
  const shouldReduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (pathname !== '/') {
      setVisible(false);
      return;
    }

    if (startedThisSession || !preloaderSettings.initial.enabled) return;

    try {
      if (window.sessionStorage.getItem(HOME_PRELOADER_SESSION_KEY) === 'true') {
        setStartedThisSession(true);
        return;
      }
      window.sessionStorage.setItem(HOME_PRELOADER_SESSION_KEY, 'true');
    } catch (error) {
      console.warn('Could not persist the home preloader session state:', error);
    }

    setStartedThisSession(true);
    setVisible(true);
  }, [pathname, preloaderSettings.initial.enabled, startedThisSession]);

  useEffect(() => {
    if (!visible) return;
    const timeout = window.setTimeout(() => setVisible(false), duration);
    return () => window.clearTimeout(timeout);
  }, [duration, visible]);

  if (!visible || !preloaderSettings.initial.enabled) return null;

  return (
    <>
      <PagePreloader
        fullScreen
        label={language === 'fa' ? 'در حال آماده‌سازی پرتال...' : 'Preparing the portal...'}
      />
      <button
        type="button"
        aria-label={language === 'fa' ? 'رفتن به صفحهٔ اصلی' : 'Go to home page'}
        title={language === 'fa' ? 'رفتن به صفحهٔ اصلی' : 'Go to home page'}
        onClick={() => {
          setVisible(false);
          window.scrollTo({
            top: 0,
            left: 0,
            behavior: shouldReduceMotion ? 'auto' : 'smooth',
          });
        }}
        className="home-preloader-home-button fixed right-4 top-4 z-[101] grid h-12 w-12 place-items-center rounded-2xl border border-white/30 bg-black/35 text-white shadow-lg backdrop-blur-md transition hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
      >
        <Home className="h-5 w-5" strokeWidth={2.2} />
      </button>
    </>
  );
};
