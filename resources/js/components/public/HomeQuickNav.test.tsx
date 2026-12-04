import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeQuickNav } from './HomeQuickNav.tsx';

describe('HomeQuickNav', () => {
  afterEach(() => {
    cleanup();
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
});
