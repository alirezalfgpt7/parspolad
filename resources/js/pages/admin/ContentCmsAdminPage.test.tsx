import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentCmsAdminPage } from './ContentCmsAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  apiRequest: vi.fn(),
  fetchBootstrap: vi.fn().mockResolvedValue(undefined),
  bootstrap: null as unknown,
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
  mediaUrl: (path: string) => path,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: Record<string, unknown>) => unknown) => {
    const state = {
      addToast: mocks.addToast,
      bootstrap: mocks.bootstrap,
      fetchBootstrap: mocks.fetchBootstrap,
      language: 'fa',
    };
    return selector ? selector(state) : state;
  },
}));

const page = (id: number, slug: string, title_fa: string) => ({
  id,
  slug,
  title_fa,
  title_en: title_fa,
  subtitle_fa: '',
  subtitle_en: '',
  content_fa: '<p>متن فارسی</p>',
  content_en: '',
  meta_title: '',
  meta_description: '',
  updated_at: '',
});

describe('ContentCmsAdminPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.bootstrap = {
      menus: [{
        key: 'header',
        items: [
          { id: 1, menu_id: 1, parent_id: null, title_fa: 'خانه', title_en: 'Home', url: '/', sort_order: 1, is_active: true },
          { id: 2, menu_id: 1, parent_id: null, title_fa: 'خدمات', title_en: 'Services', url: '/services', sort_order: 2, is_active: true },
          { id: 3, menu_id: 1, parent_id: null, title_fa: 'درباره', title_en: 'About', url: '/about', sort_order: 3, is_active: true },
        ],
      }],
      pages_config: {
        home_spotlight: {
          products_title_fa: 'زنجیرهٔ تجهیزات ویژه',
          products_title_en: 'Special equipment chain',
        },
      },
    };
    mocks.apiRequest.mockResolvedValue({
      data: [
        page(3, 'about', 'درباره ما'),
        page(2, 'services', 'خدمات'),
        page(1, 'home', 'صفحه اصلی'),
      ],
    });
  });

  it('starts on Home, follows public navigation order, and renders the content preview RTL', async () => {
    const { container } = render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('button', { name: /صفحه اصلی/ });
    await waitFor(() => {
      const pageButtons = Array.from(container.querySelectorAll('.lg\\:col-span-3 > button'));
      expect(pageButtons.map((button) => button.querySelector('span')?.textContent)).toEqual([
        'صفحه اصلی',
        'خدمات',
        'درباره ما',
      ]);
    });

    const preview = container.querySelector('.cms-rich-content[dir="rtl"]');
    expect(preview).not.toBeNull();
    expect(preview?.getAttribute('style')).toContain('text-align: right');
    expect(screen.getByRole('link', { name: /مشاهدهٔ صفحهٔ عمومی/ }).getAttribute('href')).toBe('/');
  });

  it('moves populated homepage text fields beside dynamic pages and saves them as homepage settings', async () => {
    const { container } = render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('button', { name: /صفحه اصلی/ });
    fireEvent.click(screen.getByRole('tab', { name: 'بخش‌های خانه' }));
    expect(screen.queryByText(/مقادیر فعلی صفحهٔ خانه از تنظیمات ذخیره‌شده بارگذاری شده‌اند/)).toBeNull();
    expect(screen.queryByLabelText('عنوان سکشن محصولات (فارسی)')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'یک سکشن را انتخاب کنید...' }));
    expect(
      Array.from(container.querySelectorAll('.theme-popover ul li button'))
        .map((button) => button.textContent?.trim()),
    ).toEqual([
      'شاخص‌های عملکردابتدای صفحهٔ خانه',
      'زنجیرهٔ محصولات و تجهیزاتپس از خدمات مهندسی',
      'بخش معرفی صفحهٔ خانهپس از محصولات',
      'کارنامهٔ اجراییپس از بخش معرفی',
    ]);
    fireEvent.click(screen.getByRole('button', { name: /زنجیرهٔ محصولات و تجهیزات/ }));

    const title = await screen.findByLabelText('عنوان سکشن محصولات (فارسی)') as HTMLInputElement;
    expect(title.value).toBe('زنجیرهٔ تجهیزات ویژه');
    expect((screen.getByLabelText('Products section title (English)') as HTMLInputElement).value)
      .toBe('Special equipment chain');

    fireEvent.change(title, { target: { value: 'عنوان به‌روزشده' } });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ متن و ظاهر بخش‌های خانه' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/settings', expect.objectContaining({
        method: 'PUT',
        body: expect.stringContaining('"products_title_fa":"عنوان به‌روزشده"'),
      }));
      expect(mocks.fetchBootstrap).toHaveBeenCalled();
    });
  });
});
