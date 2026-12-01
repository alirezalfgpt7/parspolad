import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { ProductsAdminPage } from './ProductsAdminPage.tsx';

const mockApiRequest = vi.hoisted(() => vi.fn());
const mockAddToast = vi.hoisted(() => vi.fn());

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, apiRequest: mockApiRequest };
});

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ addToast: mockAddToast }),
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
    mockApiRequest.mockReset();
    mockApiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/products?')) {
        return Promise.resolve({
          data: [{
            id: product.id,
            slug: product.slug,
            name_fa: product.name_fa,
            category_fa: product.category_fa,
            model_code: product.model_code,
            image_url: product.image_url,
          }],
          meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
        });
      }
      if (path === `/admin/products/${product.id}`) return Promise.resolve({ data: product });
      return Promise.resolve({ data: product });
    });
  });

  it('loads media relations and exposes add controls for product galleries, videos, and documents', async () => {
    render(<ProductsAdminPage />);

    fireEvent.click(await screen.findByRole('button', { name: `ویرایش ${product.name_fa}` }));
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
    render(<ProductsAdminPage />);

    fireEvent.click(screen.getByRole('button', { name: 'محصول جدید' }));
    expect(screen.getByLabelText('تصویر اصلی محصول')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'افزودن تصویر' }));
    expect(screen.getByLabelText('تصویر گالری 1')).toBeTruthy();
  });
});
