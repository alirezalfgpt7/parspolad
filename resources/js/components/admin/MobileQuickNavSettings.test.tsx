import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileQuickNavSettings } from './MobileQuickNavSettings.tsx';
import type { Menu, MobileQuickNavItem } from '../../types/index.ts';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  fetchBootstrap: vi.fn(),
  apiRequest: vi.fn(),
  language: 'fa' as 'fa' | 'en',
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => mocks,
}));

const menu: Menu[] = [{
  id: 1,
  key: 'header',
  title_fa: 'منوی هدر',
  items: [{
    id: 1,
    menu_id: 1,
    parent_id: null,
    title_fa: 'صفحه اصلی',
    title_en: 'Home',
    url: '/',
    sort_order: 0,
    is_active: true,
    children: [{
      id: 2,
      menu_id: 1,
      parent_id: 1,
      title_fa: 'تماس با ما',
      title_en: 'Contact',
      url: '/contact',
      sort_order: 0,
      is_active: true,
    }],
  }],
}];

const sixQuickLinks: MobileQuickNavItem[] = [
  { id: 'home', label_fa: 'خانه', label_en: 'Home', icon: 'Home', href: '/', is_active: true, sort_order: 0 },
  { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'FolderKanban', href: '/projects', is_active: true, sort_order: 1 },
  { id: 'products', label_fa: 'تجهیزات', label_en: 'Equipment', icon: 'Boxes', href: '/products', is_active: true, sort_order: 2 },
  { id: 'contact', label_fa: 'تماس', label_en: 'Contact', icon: 'Phone', href: '/contact', is_active: true, sort_order: 3 },
  { id: 'about', label_fa: 'درباره', label_en: 'About', icon: 'Eye', href: '/about', is_active: true, sort_order: 4 },
  { id: 'services', label_fa: 'خدمات', label_en: 'Services', icon: 'Wrench', href: '/services', is_active: true, sort_order: 5 },
];

describe('MobileQuickNavSettings', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    mocks.language = 'fa';
    mocks.apiRequest.mockReset();
    mocks.fetchBootstrap.mockReset().mockResolvedValue(undefined);
    mocks.addToast.mockReset();
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => {
      if (options?.method === 'PUT') {
        return Promise.resolve({ data: JSON.parse(String(options.body)).items });
      }
      return Promise.resolve({ data: sixQuickLinks });
    });
  });

  it('uses selectable links from the site menus and saves blank names with overflow items', async () => {
    render(<MobileQuickNavSettings menus={menu} />);

    const expandHome = await screen.findByRole('button', { name: 'بازکردن خانه' });
    expect(expandHome.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(expandHome);
    await screen.findByRole('combobox', { name: 'لینک خانه' });
    expect(screen.getAllByText('داخل «بیشتر»')).toHaveLength(2);

    fireEvent.click(screen.getByRole('combobox', { name: 'لینک خانه' }));
    fireEvent.click(screen.getByRole('option', { name: /تماس با ما/ }));
    expect(screen.getByRole('combobox', { name: 'لینک خانه' }).closest('article')?.textContent).toContain('/contact');

    fireEvent.change(screen.getAllByPlaceholderText('برای نمایش آیکن تنها، خالی بگذارید')[0], {
      target: { value: '' },
    });
    fireEvent.change(screen.getAllByPlaceholderText('Leave empty to show only the icon')[0], {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره منوی فوری' }));

    await waitFor(() => {
      const saveCall = mocks.apiRequest.mock.calls.find(([, options]) => options?.method === 'PUT');
      expect(saveCall).toBeDefined();
      const body = JSON.parse(String(saveCall?.[1]?.body)) as { items: MobileQuickNavItem[] };
      expect(body.items[0]).toMatchObject({
        label_fa: '',
        label_en: '',
        href: '/contact',
        sort_order: 0,
      });
      expect(body.items[5].sort_order).toBe(5);
    });
    expect(mocks.fetchBootstrap).toHaveBeenCalledOnce();
  });

  it('offers homepage sections as quick-nav destinations and saves their home hash links', async () => {
    render(<MobileQuickNavSettings menus={menu} />);

    fireEvent.click(await screen.findByRole('button', { name: 'بازکردن خانه' }));
    fireEvent.click(screen.getByRole('combobox', { name: 'لینک خانه' }));
    fireEvent.click(screen.getByRole('option', { name: /اخبار/ }));
    expect(screen.getByRole('combobox', { name: 'لینک خانه' }).closest('article')?.textContent)
      .toContain('/#home-news');

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره منوی فوری' }));
    await waitFor(() => {
      const saveCall = mocks.apiRequest.mock.calls.find(([, options]) => options?.method === 'PUT');
      expect(saveCall).toBeDefined();
      const body = JSON.parse(String(saveCall?.[1]?.body)) as { items: MobileQuickNavItem[] };
      expect(body.items[0].href).toBe('/#home-news');
    });
  });

  it('reorders collapsed menu cards by dragging and saves the ordered positions', async () => {
    render(<MobileQuickNavSettings menus={menu} />);

    const source = await screen.findByRole('button', { name: 'جابجایی خانه' });
    const target = screen.getByRole('button', { name: 'جابجایی پروژه‌ها' });
    const dataTransfer = { effectAllowed: '', setData: vi.fn() };
    fireEvent.dragStart(source, { dataTransfer });
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره منوی فوری' }));

    await waitFor(() => {
      const saveCall = mocks.apiRequest.mock.calls.find(([, options]) => options?.method === 'PUT');
      expect(saveCall).toBeDefined();
      const body = JSON.parse(String(saveCall?.[1]?.body)) as { items: MobileQuickNavItem[] };
      expect(body.items.slice(0, 2).map((item) => [item.id, item.sort_order]))
        .toEqual([['projects', 0], ['home', 1]]);
    });
  });

  it('localizes quick navigation labels, controls, and save feedback in English', async () => {
    mocks.language = 'en';
    render(<MobileQuickNavSettings menus={menu} />);

    expect(await screen.findByRole('heading', { name: 'Mobile quick navigation' })).toBeTruthy();
    expect(screen.getByText('Active items')).toBeTruthy();
    expect(screen.getAllByText('Main bar').length).toBeGreaterThan(0);
    expect(await screen.findByRole('button', { name: 'Expand Home' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Expand Home' }));
    expect(await screen.findByRole('combobox', { name: 'Link Home' })).toBeTruthy();
    expect(screen.getAllByText('English name').length).toBeGreaterThan(0);
    expect(screen.getByRole('combobox', { name: 'Icon Home' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save quick navigation' }));
    await waitFor(() => {
      expect(mocks.addToast).toHaveBeenCalledWith('success', 'Mobile quick navigation settings saved.');
    });
  });
});
