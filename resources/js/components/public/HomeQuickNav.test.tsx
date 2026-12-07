import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeQuickNav } from './HomeQuickNav.tsx';
import { useAppStore, type BootstrapPayload } from '../../store/useAppStore.ts';

describe('HomeQuickNav', () => {
  afterEach(() => {
    cleanup();
    document.getElementById('home-slider')?.remove();
    document.getElementById('home-performance')?.remove();
    window.history.replaceState(null, '', '/');
    useAppStore.setState({ bootstrap: null });
    vi.restoreAllMocks();
  });

  it('links directly to the home equipment chain section', () => {
    render(<HomeQuickNav />);

    expect(screen.getAllByRole('link')).toHaveLength(8);
    expect(screen.getByRole('link', { name: 'تجهیزات — Products' }).getAttribute('href'))
      .toBe('#home-products');
  });

  it('opens the configurable mobile menu and closes it on scroll', () => {
    render(<HomeQuickNav />);

    const trigger = screen.getByRole('button', { name: 'باز کردن منوی سریع' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const panel = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    expect(within(panel).getAllByRole('link')).toHaveLength(8);
    expect(within(panel).getByRole('link', { name: 'خانه' }).getAttribute('href')).toBe('/');

    fireEvent.scroll(window);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.home-mobile-quick-nav-panel')?.getAttribute('data-open')).toBe('false');
  });

  it('uses distinct route-appropriate icons for the home and projects entries', () => {
    render(<HomeQuickNav />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));

    const panel = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    expect(within(panel).getByRole('link', { name: 'خانه' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('Home');
    expect(within(panel).getByRole('link', { name: 'پروژه‌ها' })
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
    const panel = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });

    expect(within(panel).getByRole('link', { name: 'خانه' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('Home');
    expect(within(panel).getByRole('link', { name: 'پروژه‌ها' })
      .querySelector('.home-mobile-quick-nav-icon')?.getAttribute('data-icon')).toBe('FolderKanban');
  });

  it('reveals an item label on the first tap and navigates on the second tap', () => {
    render(<HomeQuickNav />);

    fireEvent.click(screen.getByRole('button', { name: 'باز کردن منوی سریع' }));
    const panel = screen.getByRole('navigation', { name: 'منوی سریع موبایل' });
    const projectsLink = within(panel).getByRole('link', { name: 'پروژه‌ها' });

    expect(within(panel).queryByText('پروژه‌ها')).toBeNull();
    fireEvent.click(projectsLink);

    expect(screen.getByRole('tooltip').textContent).toBe('پروژه‌ها');
    expect(projectsLink.getAttribute('data-armed')).toBe('true');
    expect(window.location.pathname).toBe('/');

    fireEvent.click(projectsLink);

    expect(window.location.pathname).toBe('/projects');
    expect(screen.getByRole('button', { name: 'باز کردن منوی سریع' }).getAttribute('aria-expanded')).toBe('false');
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
