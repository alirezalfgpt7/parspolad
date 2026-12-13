import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { ProductsAdminPage } from './ProductsAdminPage.tsx';

const mockApiRequest = vi.hoisted(() => vi.fn());
const mockAddToast = vi.hoisted(() => vi.fn());
const mockLanguage = vi.hoisted(() => ({ value: 'fa' }));

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, apiRequest: mockApiRequest };
});

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ addToast: mockAddToast, language: mockLanguage.value }),
}));

vi.mock('../../components/ui/MediaUrlField.tsx', () => ({
  MediaUrlField: ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
    <label>
      {label}
      <input aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  ),
}));

const product = {
  id: 2,
  slug: 'test-product',
  name_fa: 'محصول آزمایشی',
  name_en: 'Test product',
  category_id: 4,
  category_fa: 'تجهیزات سرچاهی',
  category_en: 'Wellhead equipment',
  model_code: 'PPA-TEST',
  pressure_rating: '',
  standard: 'API 6A',
  summary_fa: 'شرح محصول',
  summary_en: '',
  specs: {},
  specs_en: {},
  image_url: '/storage/products/main.jpg',
  catalog_url: null,
  images: ['/storage/products/gallery.jpg'],
  videos: ['/storage/videos/product.mp4'],
  documents: [],
};

describe('ProductsAdminPage', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    mockLanguage.value = 'fa';
    mockApiRequest.mockReset();
    mockApiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/products?')) {
        return Promise.resolve({
          data: [{
            id: product.id,
            slug: product.slug,
            name_fa: product.name_fa,
            name_en: product.name_en,
            category_fa: product.category_fa,
            category_en: product.category_en,
            model_code: product.model_code,
            image_url: product.image_url,
          }],
          meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
        });
      }
      if (path === `/admin/products/${product.id}`) return Promise.resolve({ data: product });
      if (path.startsWith('/admin/product-categories')) {
        return Promise.resolve({
          data: [{
            id: product.category_id,
            slug: 'wellhead-equipment',
            name_fa: product.category_fa,
            name_en: product.category_en,
          }],
        });
      }
      return Promise.resolve({ data: product });
    });

  });

  it('loads media relations and exposes add controls for product galleries, videos, and documents', async () => {
    render(
      <MemoryRouter>
        <ProductsAdminPage />
      </MemoryRouter>,
    );

    const productCard = await screen.findByRole('article');
    fireEvent.click(within(productCard).getByRole('button', { name: `ویرایش ${product.name_fa}` }));
    expect(await screen.findByText('گالری تصاویر محصول')).toBeTruthy();
    expect((screen.getByLabelText('تصویر گالری 1') as HTMLInputElement).value).toBe(product.images[0]);
    expect((screen.getByLabelText('ویدئوی محصول 1') as HTMLInputElement).value).toBe(product.videos[0]);

    fireEvent.click(screen.getByRole('button', { name: 'افزودن تصویر' }));
    fireEvent.click(screen.getByRole('button', { name: 'افزودن ویدئو' }));
    fireEvent.click(screen.getByRole('button', { name: 'افزودن مدرک' }));

    expect(screen.getByLabelText('تصویر گالری 2')).toBeTruthy();
    expect(screen.getByLabelText('ویدئوی محصول 2')).toBeTruthy();
    expect(screen.getByLabelText('عنوان مدرک (فارسی)')).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith(`/admin/products/${product.id}`);
  });

  it('allows adding product images while creating a new product', () => {
    render(
      <MemoryRouter>
        <ProductsAdminPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'محصول جدید' }));
    expect(screen.getByLabelText('تصویر اصلی محصول')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'افزودن تصویر' }));
    expect(screen.getByLabelText('تصویر گالری 1')).toBeTruthy();
  });

  it('keeps the product image and title in separate table columns', async () => {
    render(
      <MemoryRouter>
        <ProductsAdminPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('columnheader', { name: 'تصویر محصول' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'عنوان محصول' })).toBeTruthy();
    const productCard = await screen.findByRole('article');
    expect(within(productCard).getByRole('img', { name: product.name_fa })).toBeTruthy();
    expect(within(productCard).getByText(product.category_fa)).toBeTruthy();
    expect(within(productCard).getByText(product.model_code)).toBeTruthy();
  });

  it('shows English product data and English list controls when English is selected', async () => {
    mockLanguage.value = 'en';
    render(
      <MemoryRouter>
        <ProductsAdminPage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText('Test product')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Wellhead equipment').length).toBeGreaterThan(0);
    expect(screen.getByRole('searchbox', { name: 'Search products' }).getAttribute('placeholder'))
      .toBe('Search product name, category, or model...');
    expect(screen.getByRole('button', { name: 'New product' })).toBeTruthy();
  });

  it('confirms and submits bulk product deletion', async () => {
    render(
      <MemoryRouter>
        <ProductsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('article');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب محصولات این صفحه' }));
    fireEvent.click(await screen.findByRole('button', { name: 'حذف انتخاب‌شده‌ها' }));
    fireEvent.click(screen.getByRole('button', { name: 'بله، انجام شود' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/products/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: [product.id] }),
      });
    });
  });

  it('offers product viewing and duplicates into a new form with a fresh slug', async () => {
    render(
      <MemoryRouter>
        <ProductsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('article');
    expect(screen.getAllByRole('link', { name: `مشاهده محصول ${product.name_fa}` })[0].getAttribute('href'))
      .toBe(`/products/${product.slug}`);
    fireEvent.click(screen.getAllByRole('button', { name: `ساخت نسخهٔ جدید از ${product.name_fa}` })[0]);

    await screen.findByText('افزودن محصول جدید');
    expect((screen.getByLabelText('شناسه لینک (slug)') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('نام محصول (فارسی)') as HTMLInputElement).value).toBe(product.name_fa);
    expect(apiRequest).toHaveBeenCalledWith(`/admin/products/${product.id}`);
  });
});
