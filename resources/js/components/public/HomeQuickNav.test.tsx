import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeQuickNav } from './HomeQuickNav.tsx';
import { useAppStore, type BootstrapPayload } from '../../store/useAppStore.ts';

describe('HomeQuickNav', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.getElementById('home-slider')?.remove();
    document.getElementById('home-performance')?.remove();
    document.getElementById('home-projects')?.remove();
    document.getElementById('home-news')?.remove();
    window.history.replaceState(null, '', '/');
    useAppStore.setState({ bootstrap: null });
    vi.restoreAllMocks();
  });

  it('links directly to the home equipment chain section', () => {
    render(<HomeQuickNav />);
    const desktopList = document.querySelector('.home-quick-nav-list') as HTMLElement;
    expect(within(desktopList).getAllByRole('link')).toHaveLength(8);
    expect(within(desktopList).getByRole('link', { name: 'تجهیزات — Products' }).getAttribute('href'))
      .toBe('#home-products');
  });

  it('navigates from an internal page to a homepage section after it mounts', async () => {
    window.history.replaceState(null, '', '/about');
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(<HomeQuickNav />);

    const desktopList = document.querySelector('.home-quick-nav-list') as HTMLElement;
    const projectsLink = within(desktopList).getByRole('link', { name: 'پروژه‌ها — Projects' });
    expect(projectsLink.getAttribute('href')).toBe('/#home-projects');

    fireEvent.click(projectsLink);
    expect(window.location.pathname).toBe('/');
    expect(window.location.hash).toBe('#home-projects');

    const projectsSection = document.createElement('section');
    projectsSection.id = 'home-projects';
    vi.spyOn(projectsSection, 'getBoundingClientRect').mockReturnValue({
      top: 500,
      bottom: 900,
      left: 0,
      right: 100,
      width: 100,
      height: 400,
      x: 0,
      y: 500,
      toJSON: () => ({}),
    } as DOMRect);
    document.body.append(projectsSection);

    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'smooth' });
    });
  });

  it('starts collapsed as an animated launcher, expands the Neon Wave bar on tap, and closes on scroll or collapse tap', () => {
    render(<HomeQuickNav />);
    const launcher = screen.getByRole('button', { name: 'باز کردن منوی سریع' });
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(launcher.querySelector('svg.lucide-menu')).toBeTruthy();
    expect(document.getElementById('home-mobile-quick-nav-bar')?.getAttribute('data-open')).toBe('false');

    fireEvent.click(launcher);
    expect(launcher.getAttribute('aria-expanded')).toBe('true');

    const bar = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    expect(within(bar).getAllByRole('link')).toHaveLength(4);
    expect(within(bar).getByRole('link', { name: 'خانه' }).getAttribute('href')).toBe('/');
    expect(within(bar).getByRole('link', { name: 'خانه' }).getAttribute('data-crest')).toBe('true');

    const moreTrigger = within(bar).getByRole('button', { name: 'سایر بخش‌ها' });
    expect(moreTrigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(moreTrigger);
    expect(moreTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(moreTrigger.getAttribute('data-crest')).toBe('true');

    const morePanel = screen.getByRole('region', { name: 'سایر بخش‌های منوی سریع' });
    expect(morePanel.getAttribute('data-open')).toBe('true');
    expect(within(morePanel).getAllByRole('link')).toHaveLength(4);

    fireEvent.scroll(window);
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('home-mobile-quick-nav-bar')?.getAttribute('data-open')).toBe('false');
    expect(document.querySelector('.home-mobile-quick-nav-more-panel')?.getAttribute('data-open')).toBe('false');

    fireEvent.click(launcher);
    expect(launcher.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'جمع کردن منوی سریع' }));
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
  });

  it('renders up to five mobile items directly inside the Neon Wave bar and moves the raised crest to the active item', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    useAppStore.setState({
      bootstrap: {
        site: {
          mobile_quick_nav: [
            { id: 'home', label_fa: 'خانه', label_en: 'Home', icon: 'Home', href: '/', is_active: true, sort_order: 0 },
            { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'FolderKanban', href: '/projects', is_active: true, sort_order: 1 },
            { id: 'products', label_fa: 'تجهیزات', label_en: 'Equipment', icon: 'Boxes', href: '/machinery', is_active: true, sort_order: 2 },
            { id: 'services', label_fa: 'خدمات', label_en: 'Services', icon: 'Wrench', href: '/services', is_active: true, sort_order: 3 },
            { id: 'contact', label_fa: 'تماس', label_en: 'Contact', icon: 'Phone', href: '/contact', is_active: true, sort_order: 4 },
          ],
        },
      } as BootstrapPayload,
    });
    render(<HomeQuickNav />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));

    const bar = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    expect(within(bar).getAllByRole('link')).toHaveLength(5);
    expect(within(bar).getByRole('link', { name: 'خانه' }).getAttribute('data-crest')).toBe('true');

    const machineryLink = within(bar).getByRole('link', { name: 'تجهیزات' });
    fireEvent.click(machineryLink);
    expect(window.location.pathname).toBe('/machinery');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(machineryLink.getAttribute('data-crest')).toBe('true');
    expect(within(bar).getByRole('link', { name: 'خانه' }).getAttribute('data-crest')).toBe('false');
    expect(screen.queryByRole('button', { name: 'سایر بخش‌ها' })).toBeNull();
  });

  it('uses distinct route-appropriate icons for the home and projects entries', () => {
    render(<HomeQuickNav />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));
    const bar = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    expect(within(bar).getByRole('link', { name: 'خانه' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('Home');
    expect(within(bar).getByRole('link', { name: 'پروژه‌ها' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('FolderKanban');
  });

  it('repairs invalid legacy icons from saved quick-nav settings', () => {
    useAppStore.setState({
      bootstrap: {
        site: {
          mobile_quick_nav: [
            { id: 'home', label_fa: 'خانه', label_en: 'Home', icon: 'Shield', href: '/', is_active: true, sort_order: 0 },
            { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'ShieldCheck', href: '/projects', is_active: true, sort_order: 1 },
          ],
        },
      } as BootstrapPayload,
    });

    render(<HomeQuickNav />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));
    const bar = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    expect(within(bar).getByRole('link', { name: 'خانه' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('Home');
    expect(within(bar).getByRole('link', { name: 'پروژه‌ها' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('FolderKanban');
  });

  it('renders icon-only links when their localized menu name is empty, including overflow items', () => {
    useAppStore.setState({
      bootstrap: {
        site: {
          mobile_quick_nav: [
            { id: 'home', label_fa: '', label_en: null, icon: 'Home', href: '/', is_active: true, sort_order: 0 },
            { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'FolderKanban', href: '/projects', is_active: true, sort_order: 1 },
            { id: 'products', label_fa: 'تجهیزات', label_en: 'Equipment', icon: 'Boxes', href: '/machinery', is_active: true, sort_order: 2 },
            { id: 'contact', label_fa: 'تماس', label_en: 'Contact', icon: 'Phone', href: '/contact', is_active: true, sort_order: 3 },
            { id: 'about', label_fa: '', label_en: null, icon: 'Eye', href: '/about', is_active: true, sort_order: 4 },
            { id: 'services', label_fa: 'خدمات', label_en: 'Services', icon: 'Wrench', href: '/services', is_active: true, sort_order: 5 },
          ],
        },
      } as BootstrapPayload,
    });

    render(<HomeQuickNav />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));
    const bar = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    const homeLink = within(bar).getByRole('link', { name: '/' });
    expect(homeLink.querySelector('.home-mobile-quick-nav-title')).toBeNull();

    fireEvent.click(within(bar).getByRole('button', { name: 'سایر بخش‌ها' }));
    const morePanel = screen.getByRole('region', { name: 'سایر بخش‌های منوی سریع' });
    const aboutLink = within(morePanel).getByRole('link', { name: '/about' });
    expect(aboutLink.querySelector('.home-mobile-quick-nav-more-title')).toBeNull();
  });

  it('navigates from an internal page to a configured homepage section after it mounts', async () => {
    window.history.replaceState(null, '', '/about');
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    useAppStore.setState({
      bootstrap: {
        site: {
          mobile_quick_nav: [{
            id: 'news-section',
            label_fa: 'اخبار',
            label_en: 'News',
            icon: 'FolderKanban',
            href: '/#home-news',
            is_active: true,
            sort_order: 0,
          }],
        },
      } as BootstrapPayload,
    });

    render(<HomeQuickNav />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));
    const newsLink = screen.getByRole('link', { name: 'اخبار' });
    expect(newsLink.querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('FolderKanban');
    fireEvent.click(newsLink);
    expect(window.location.pathname).toBe('/');
    expect(window.location.hash).toBe('#home-news');
    expect(newsLink.getAttribute('data-crest')).toBe('true');

    const newsSection = document.createElement('section');
    newsSection.id = 'home-news';
    vi.spyOn(newsSection, 'getBoundingClientRect').mockReturnValue({
      top: 500,
      bottom: 900,
      left: 0,
      right: 100,
      width: 100,
      height: 400,
      x: 0,
      y: 500,
      toJSON: () => ({}),
    } as DOMRect);
    document.body.append(newsSection);

    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledWith({
        top: 500,
        behavior: 'smooth',
      });
    });
  });

  it('navigates directly on tap, shifts the active crest, and auto-collapses smoothly after navigating', () => {
    vi.useFakeTimers();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(<HomeQuickNav />);
    const launcher = screen.getByRole('button', { name: 'باز کردن منوی سریع' });
    fireEvent.click(launcher);

    const bar = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    const projectsLink = within(bar).getByRole('link', { name: 'پروژه‌ها' });
    expect(within(bar).getByText('پروژه‌ها')).toBeTruthy();

    fireEvent.click(projectsLink);
    expect(window.location.pathname).toBe('/projects');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(projectsLink.getAttribute('data-crest')).toBe('true');

    const moreTrigger = within(bar).getByRole('button', { name: 'سایر بخش‌ها' });
    fireEvent.click(moreTrigger);
    const morePanel = screen.getByRole('region', { name: 'سایر بخش‌های منوی سریع' });
    fireEvent.click(within(morePanel).getByRole('link', { name: 'خدمات' }));
    expect(window.location.pathname).toBe('/services');
    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(moreTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(moreTrigger.getAttribute('data-crest')).toBe('true');

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
  });

  it('starts at the hero slider when reloading from a section hash', () => {
    window.history.pushState(null, '', '/#home-projects');
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      {
        entryType: 'navigation',
        name: '',
        startTime: 0,
        duration: 0,
        toJSON: () => ({}),
        type: 'reload',
      } as PerformanceEntry,
    ]);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

    render(<HomeQuickNav />);

    expect(window.location.hash).toBe('');
    expect(window.history.scrollRestoration).toBe('manual');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
  });

  it('updates the active section from scrolling after homepage sections load asynchronously', () => {
    render(<HomeQuickNav />);

    const slider = document.createElement('div');
    slider.id = 'home-slider';
    const performanceSection = document.createElement('div');
    performanceSection.id = 'home-performance';

    let sliderTop = 0;
    let performanceTop = 500;
    const rect = (top: number) => ({
      top,
      bottom: top + 400,
      left: 0,
      right: 100,
      width: 100,
      height: 400,
      x: 0,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;

    vi.spyOn(slider, 'getBoundingClientRect').mockImplementation(() => rect(sliderTop));
    vi.spyOn(performanceSection, 'getBoundingClientRect').mockImplementation(() => rect(performanceTop));
    document.body.append(slider, performanceSection);

    fireEvent.scroll(window);
    expect(screen.getByRole('link', { name: 'خانه — Home' }).getAttribute('aria-current')).toBe('location');

    sliderTop = -500;
    performanceTop = 100;
    fireEvent.scroll(window);
    expect(screen.getByRole('link', { name: 'شاخص‌ها — Performance' }).getAttribute('aria-current')).toBe('location');
  });
});
