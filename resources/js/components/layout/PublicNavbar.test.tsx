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
    vi.useRealTimers();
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

  it('keeps the full company name available in the mobile navbar', () => {
    const companyName = 'شرکت پارس پولاد آقایی';
    mocks.bootstrap = { company: { name_fa: companyName } };

    const { container } = render(
      <MemoryRouter>
        <PublicNavbar />
      </MemoryRouter>,
    );

    const brandLink = container.querySelector('.public-navbar a[href="/"]');
    const name = brandLink?.querySelector('span:last-child');
    expect(name?.textContent).toBe(companyName);
    expect(name?.className).toContain('whitespace-normal');
    expect(name?.classList.contains('truncate')).toBe(false);
    expect(brandLink?.className).toContain('flex-1');
  });

  it('reserves mobile search, theme, and language controls for the shared info bar', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/about']}>
        <PublicNavbar />
      </MemoryRouter>,
    );

    const desktopTools = container.querySelector('.public-navbar-desktop-tools');
    expect(desktopTools?.classList.contains('hidden')).toBe(true);
    expect(desktopTools?.classList.contains('lg:flex')).toBe(true);
    expect(screen.queryByRole('button', { name: 'جستجو' })).toBeNull();
  });

  it('keeps submenu items compact and lets the pointer move from the navbar into the menu', () => {
    vi.useFakeTimers();
    mocks.bootstrap = {
      menus: [{
        key: 'header',
        items: [{
          id: 11,
          menu_id: 1,
          parent_id: null,
          title_fa: 'پروژه‌ها',
          title_en: 'Projects',
          url: '/projects',
          sort_order: 1,
          is_active: true,
          children: [{
            id: 12,
            menu_id: 1,
            parent_id: 11,
            title_fa: 'پروژه‌های سرچاهی',
            title_en: 'Wellhead projects',
            url: '/projects/wellhead',
            sort_order: 1,
            is_active: true,
          }],
        }],
      }],
    };

    const { container } = render(
      <MemoryRouter>
        <PublicNavbar />
      </MemoryRouter>,
    );
    const parentLink = screen.getByRole('link', { name: /پروژه‌ها/ });
    fireEvent.mouseEnter(parentLink.parentElement!);

    const submenu = screen.getByRole('navigation', { name: 'زیرمنوهای پروژه‌ها' });
    const submenuLink = screen.getByRole('link', { name: /پروژه‌های سرچاهی/ });
    const header = container.querySelector('.public-navbar');
    const panel = submenu.parentElement?.parentElement;
    if (!header || !panel) throw new Error('Mega menu did not render inside the public navbar.');
    expect(panel?.className).toContain('max-w-3xl');
    expect(submenuLink.className).toContain('w-fit');
    expect(submenuLink.querySelector('.min-w-0')?.className).not.toContain('flex-1');

    fireEvent.mouseLeave(header);
    fireEvent.mouseEnter(panel);
    vi.advanceTimersByTime(200);

    expect(screen.getByRole('link', { name: /پروژه‌های سرچاهی/ })).toBeTruthy();
  });
});
