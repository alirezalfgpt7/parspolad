import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { PublicNavbar } from './PublicNavbar.tsx';

const mocks = vi.hoisted(() => ({
  bootstrap: null as unknown,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: Record<string, unknown>) => unknown) => {
    const state = {
      bootstrap: mocks.bootstrap,
      language: 'fa',
      user: null,
      colorMode: 'light',
      previewMode: null,
      toggleColorMode: vi.fn(),
      setLanguage: vi.fn(),
      setSearchOpen: vi.fn(),
      logout: vi.fn(),
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../utils/bodyScrollLock.ts', () => ({
  acquireBodyScrollLock: () => vi.fn(),
}));

describe('PublicNavbar', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('expands matching parent menus while searching mobile navigation', () => {
    mocks.bootstrap = {
      menus: [{
        key: 'header',
        items: [{
          id: 1,
          menu_id: 1,
          parent_id: null,
          title_fa: 'محصولات',
          title_en: 'Products',
          url: '/products',
          sort_order: 1,
          is_active: true,
          children: [{
            id: 2,
            menu_id: 1,
            parent_id: 1,
            title_fa: 'مشخصات فنی',
            title_en: 'Specifications',
            url: '/products/specifications',
            description_fa: 'راهنمای نصب تجهیزات',
            sort_order: 1,
            is_active: true,
          }],
        }],
      }],
    };

    render(
      <MemoryRouter>
        <PublicNavbar />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'منو' }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'جستجو در منو' }), {
      target: { value: 'راهنمای نصب' },
    });

    expect(screen.getByRole('button', { name: /محصولات/ }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'مشخصات فنی' }).getAttribute('href')).toBe('/products/specifications');
  });
});
