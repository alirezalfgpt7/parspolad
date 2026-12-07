import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { useAppStore, type BootstrapPayload } from '../../store/useAppStore.ts';
import { DEFAULT_PRELOADER_SETTINGS } from '../../utils/brandingDefaults.ts';
import { HomeNavigationPreloader } from './HomeNavigationPreloader.tsx';

const NavigationHarness = () => {
  const navigate = useNavigate();

  return (
    <>
      <button type="button" onClick={() => navigate('/')}>Home</button>
      <HomeNavigationPreloader />
    </>
  );
};

describe('HomeNavigationPreloader', () => {
  let originalViewportWidth = 0;
  let originalViewportHeight = 0;

  beforeEach(() => {
    vi.useFakeTimers();
    window.sessionStorage.clear();
    originalViewportWidth = window.innerWidth;
    originalViewportHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    useAppStore.setState({
      cachedPreloader: {
        ...DEFAULT_PRELOADER_SETTINGS,
        initial: { ...DEFAULT_PRELOADER_SETTINGS.initial, logo_size_desktop: 256 },
        initial_display_duration_ms: 1200,
      },
      bootstrap: {
        preloader: {
          ...DEFAULT_PRELOADER_SETTINGS,
          initial: { ...DEFAULT_PRELOADER_SETTINGS.initial, logo_size_desktop: 128 },
          initial_display_duration_ms: 800,
        },
      } as BootstrapPayload,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalViewportWidth });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalViewportHeight });
    useAppStore.setState({ cachedPreloader: null, bootstrap: null });
  });

  it('shows the initial preloader on the home route only', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'رفتن به صفحهٔ اصلی' })).toBeTruthy();
    unmount();

    render(
      <MemoryRouter initialEntries={['/login']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('button', { name: 'رفتن به صفحهٔ اصلی' })).toBeNull();
  });

  it('does not show the preloader again after a reload in the same session', () => {
    const first = render(
      <MemoryRouter initialEntries={['/']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toBeTruthy();
    first.unmount();

    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows once when only the previous session marker exists', () => {
    window.sessionStorage.setItem('ppa_home_preloader_seen_v2', 'true');

    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('lets the home preloader button reveal the home page and scroll to its start', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'رفتن به صفحهٔ اصلی' }));

    expect(screen.queryByRole('status')).toBeNull();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });
  });

  it('does not show the home button when the initial preloader is disabled in settings', () => {
    useAppStore.setState({
      bootstrap: {
        preloader: {
          ...DEFAULT_PRELOADER_SETTINGS,
          initial: { ...DEFAULT_PRELOADER_SETTINGS.initial, enabled: false },
        },
      } as BootstrapPayload,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeNavigationPreloader />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('button', { name: 'رفتن به صفحهٔ اصلی' })).toBeNull();
  });

  it('uses fresh bootstrap size and duration instead of stale cached settings', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <NavigationHarness />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));

    expect(screen.getByRole('status')).toBeTruthy();
    expect(document.querySelector('.effect-preloader-logo-frame')?.getAttribute('style'))
      .toContain('width: 288px');

    act(() => vi.advanceTimersByTime(799));
    expect(screen.getByRole('status')).toBeTruthy();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
