import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeQuickNav } from './HomeQuickNav.tsx';

describe('HomeQuickNav', () => {
  afterEach(() => {
    cleanup();
    document.getElementById('home-slider')?.remove();
    document.getElementById('home-performance')?.remove();
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
  });

  it('links directly to the home equipment chain section', () => {
    render(<HomeQuickNav />);

    expect(screen.getAllByRole('link')).toHaveLength(8);
    expect(screen.getByRole('link', { name: 'تجهیزات — Products' }).getAttribute('href'))
      .toBe('#home-products');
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
