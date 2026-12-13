import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { DEFAULT_SITE_IMAGE_URL } from '../../utils/brandingDefaults.ts';
import { ContentRecordsAdminPage } from './ContentRecordsAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  fetchBootstrap: vi.fn(),
  language: 'fa',
}));

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path,
  apiRequest: vi.fn((path: string) => {
    if (path.startsWith('/admin/content-resources')) {
      if (path.includes('resource=machinery')) {
        return Promise.resolve({
          data: [{ key: 'machinery', label_fa: 'ماشین‌آلات', label_en: 'Machinery', description_fa: '', description_en: '', usage_fa: '', usage_en: '', public_path: '/machinery', related_admin_path: null, count: 1 }],
        });
      }
      if (path.includes('resource=banners')) {
        return Promise.resolve({
          data: [{ key: 'banners', label_fa: 'بنرها', label_en: 'Banners', description_fa: 'مدیریت بنرهای سایت', description_en: 'Manage website banners', usage_fa: '', usage_en: '', public_path: '/', related_admin_path: null, count: 1 }],
        });
      }
      return Promise.resolve({
        data: [{ key: 'articles', label_fa: 'اخبار و مقالات', label_en: 'Articles', description_fa: '', description_en: '', usage_fa: '', usage_en: '', public_path: '/news', related_admin_path: '/admin/content-records?resource=article-categories', count: 1 }],
      });
    }
    if (path === '/admin/content-schema/banners') {
      return Promise.resolve({
        data: {
          fields: [
            { name: 'title_fa', label_fa: 'عنوان', label_en: 'Title', type: 'string', required: true, unique: false },
            { name: 'image_url', label_fa: 'تصویر', label_en: 'Image', type: 'string', required: false, unique: false },
            {
              name: 'placement',
              label_fa: 'محل نمایش',
              label_en: 'Placement',
              type: 'select',
              required: true,
              unique: false,
              options: [{ value: 'home_after_products', label_fa: 'خانه · پس از محصولات', label_en: 'Home · After products' }],
            },
            {
              name: 'height_preset',
              label_fa: 'ارتفاع بنر',
              label_en: 'Banner height',
              type: 'select',
              required: true,
              unique: false,
              options: [
                { value: 'micro', label_fa: 'بسیار کوتاه', label_en: 'Very short' },
                { value: 'short', label_fa: 'کوتاه', label_en: 'Short' },
                { value: 'compact', label_fa: 'فشرده', label_en: 'Compact' },
              ],
            },
            {
              name: 'margin_top_preset',
              label_fa: 'فاصله از بخش بالایی',
              label_en: 'Space above',
              type: 'select',
              required: true,
              unique: false,
              options: [{ value: 'standard', label_fa: 'استاندارد', label_en: 'Standard' }],
            },
            {
              name: 'margin_bottom_preset',
              label_fa: 'فاصله تا بخش پایینی',
              label_en: 'Space below',
              type: 'select',
              required: true,
              unique: false,
              options: [{ value: 'standard', label_fa: 'استاندارد', label_en: 'Standard' }],
            },
          ],
        },
      });
    }
    if (path === '/admin/content-schema/machinery') {
      return Promise.resolve({
        data: {
          fields: [
            { name: 'title_fa', label_fa: 'عنوان', label_en: 'Title', type: 'string', required: true, unique: false },
            { name: 'image_url', label_fa: 'تصویر', label_en: 'Image', type: 'string', required: false, unique: false },
          ],
        },
      });
    }
    if (path.startsWith('/admin/machinery?')) {
      return Promise.resolve({
        data: [{ id: 21, title_fa: 'ماشین‌آلات بدون تصویر', image_url: null }],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      });
    }
    if (path.startsWith('/admin/banners?')) {
      return Promise.resolve({
        data: [{ id: 31, title_fa: 'بنر آزمایشی', image_url: '/images/banner.jpg', placement: 'home_after_products', height_preset: 'compact' }],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      });
    }
    if (path === '/admin/content-schema/articles') {
      return Promise.resolve({
        data: {
          fields: [
            { name: 'title_fa', label_fa: 'عنوان', label_en: 'Title', type: 'string', required: true, unique: false },
            { name: 'cover_image', label_fa: 'تصویر کاور', label_en: 'Cover image', type: 'string', required: true, unique: false },
            {
              name: 'article_category_id',
              label_fa: 'دسته‌بندی مقاله',
              label_en: 'Article category',
              type: 'select',
              required: true,
              unique: false,
              options: [{ value: '4', label_fa: 'فنی', label_en: 'Technical' }],
            },
          ],
        },
      });
    }
    if (path.startsWith('/admin/articles?')) {
      return Promise.resolve({
        data: [{ id: 12, title_fa: 'مقاله آزمایشی', cover_image: '/storage/news/sample.jpg', article_category_id: 4 }],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      });
    }
    if (path === '/admin/articles/12') {
      return Promise.resolve({
        data: {
          id: 12,
          title_fa: 'مقاله آزمایشی',
          cover_image: '/storage/news/sample.jpg',
          article_category_id: 4,
          content_fa: '<p>متن کامل مقاله</p>',
        },
      });
    }
    return Promise.resolve({ data: [] });
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ addToast: mocks.addToast, fetchBootstrap: mocks.fetchBootstrap, language: mocks.language }),
}));

describe('ContentRecordsAdminPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mocks.language = 'fa';
  });

  it('uses a compact resource title bar in embedded mode and localizes it', async () => {
    mocks.language = 'en';
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="banners" lockedResource embedded />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Banners' })).toBeTruthy();
    expect(screen.getByText('Manage website banners')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Banners' })).toBeTruthy();
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByText('مدیریت داده‌های محتوا')).toBeNull();
  });

  it('saves an unchanged numeric article category from the edit form', async () => {
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="articles" lockedResource />
      </MemoryRouter>,
    );

    const categoryLink = await screen.findByRole('link', { name: 'دسته‌بندی' });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('fields%5B%5D=cover_image'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });
    const header = screen.getByRole('banner');
    expect(header.className).toContain('lg:flex-row');
    expect(header.className).not.toContain('lg:grid');
    expect(categoryLink.closest('[class*="lg:flex-none"]')).toBeTruthy();

    fireEvent.click((await screen.findAllByRole('button', { name: 'ویرایش رکورد' }))[0]);
    expect(screen.getByRole('link', { name: 'دسته‌بندی' }).getAttribute('href'))
      .toBe('/admin/content-records?resource=article-categories');
    const categorySelect = await screen.findByRole('combobox', { name: /دسته‌بندی مقاله/ });
    expect(categorySelect.textContent).toContain('فنی');
    expect(categorySelect.textContent).not.toContain('Technical');
    expect((await screen.findAllByRole('img', { name: 'مقاله آزمایشی' }))[0].getAttribute('src'))
      .toBe('/storage/news/sample.jpg');
    const headers = screen.getAllByRole('columnheader');
    expect(headers.findIndex((header) => header.textContent?.includes('تصویر')))
      .toBe(headers.findIndex((header) => header.textContent?.includes('شناسه')) + 1);
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ تغییرات' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/articles/12', {
        method: 'PUT',
        body: JSON.stringify({
          title_fa: 'مقاله آزمایشی',
          cover_image: '/storage/news/sample.jpg',
          article_category_id: 4,
        }),
      });
    });
  });

  it('shows the configured site image when a machinery record has no image', async () => {
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="machinery" lockedResource />
      </MemoryRouter>,
    );

    const images = await screen.findAllByRole('img', { name: 'ماشین‌آلات بدون تصویر' });
    expect(images[0].getAttribute('src')).toBe(DEFAULT_SITE_IMAGE_URL);
  });

  it('publishes selected articles and refreshes public content', async () => {
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="articles" lockedResource />
      </MemoryRouter>,
    );

    await screen.findByRole('article');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب رکوردهای این صفحه' }));
    fireEvent.click(await screen.findByRole('button', { name: 'انتشار' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/articles/bulk', {
        method: 'PATCH',
        body: JSON.stringify({ ids: [12], published: true }),
      });
    });
    await waitFor(() => expect(mocks.fetchBootstrap).toHaveBeenCalled());
  });

  it('confirms bulk deletion of selected machinery records', async () => {
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="machinery" lockedResource />
      </MemoryRouter>,
    );

    await screen.findByRole('article');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب رکوردهای این صفحه' }));
    fireEvent.click(await screen.findByRole('button', { name: 'حذف انتخاب‌شده‌ها' }));
    const confirmButtons = screen.getAllByRole('button', { name: 'حذف انتخاب‌شده‌ها' });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/machinery/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: [21] }),
      });
    });
  });

  it('places banner placement, height, and spacing controls in the settings tab', async () => {
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="banners" lockedResource />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'افزودن رکورد' }));

    const placementSelect = screen.getByRole('combobox', { name: 'محل نمایش' });
    const heightSelect = screen.getByRole('combobox', { name: 'ارتفاع بنر' });
    expect(placementSelect.closest('fieldset')?.hasAttribute('disabled')).toBe(true);
    expect(heightSelect.closest('fieldset')?.hasAttribute('disabled')).toBe(true);

    fireEvent.click(screen.getByRole('tab', { name: 'تنظیمات' }));

    expect(placementSelect.closest('fieldset')?.hasAttribute('disabled')).toBe(false);
    expect(heightSelect.textContent).toContain('فشرده');
    expect(heightSelect.textContent).not.toContain('Compact');
    expect(screen.getByRole('combobox', { name: 'فاصله از بخش بالایی' }).closest('fieldset')?.hasAttribute('disabled')).toBe(false);
    expect(screen.getByRole('combobox', { name: 'فاصله تا بخش پایینی' }).closest('fieldset')?.hasAttribute('disabled')).toBe(false);
  });

  it('remembers content table column visibility after remounting', async () => {
    const firstRender = render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="articles" lockedResource />
      </MemoryRouter>,
    );

    await screen.findByRole('columnheader', { name: /دسته‌بندی مقاله/ });
    fireEvent.click(screen.getByText('ستون‌ها'));
    fireEvent.click(screen.getByRole('checkbox', { name: /دسته‌بندی مقاله/ }));

    expect(screen.queryByRole('columnheader', { name: /دسته‌بندی مقاله/ })).toBeNull();
    expect(JSON.parse(window.localStorage.getItem('ppa:content-record-columns:articles') ?? '[]'))
      .not.toContain('article_category_id');

    firstRender.unmount();
    render(
      <MemoryRouter>
        <ContentRecordsAdminPage initialResource="articles" lockedResource />
      </MemoryRouter>,
    );

    await screen.findByRole('columnheader', { name: /تصویر/ });
    fireEvent.click(screen.getByText('ستون‌ها'));
    expect(screen.getByRole('checkbox', { name: /دسته‌بندی مقاله/ })).toHaveProperty('checked', false);
    expect(screen.queryByRole('columnheader', { name: /دسته‌بندی مقاله/ })).toBeNull();
  });
});
