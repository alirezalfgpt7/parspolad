import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollToTopButton } from './ScrollToTopButton.tsx';

describe('ScrollToTopButton', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('only renders a scroll-to-top button and scrolls smoothly', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });

    render(<ScrollToTopButton />);

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به بالای صفحه' }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });
    expect(screen.queryByRole('button', { name: 'رفتن به صفحهٔ اصلی' })).toBeNull();
  });
});
