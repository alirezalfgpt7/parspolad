import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { ProductDetailPage } from './ProductDetailPage.tsx';

const mockApiRequest = vi.hoisted(() => vi.fn());

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, apiRequest: mockApiRequest };
});

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ bootstrap: null, language: 'fa', user: null }),
}));

vi.mock('../../components/common/SeoHead.tsx', () => ({ SeoHead: () => null }));
vi.mock('../../components/ui/Breadcrumb.tsx', () => ({ Breadcrumb: () => null }));
vi.mock('../../components/ui/ZeroBrokenImage.tsx', () => ({
  ZeroBrokenImage: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));
vi.mock('../../components/common/PagePreloader.tsx', () => ({
  PagePreloader: ({ label }: { label: string }) => <p>{label}</p>,
}));

const product = {
  id: 1,
  slug: 'hydraulic-rotating-liner-hanger',
  name_fa: 'لاینر هنگر هیدرولیک',
  name_en: 'Hydraulic liner hanger',
  category_fa: 'تجهیزات سرچاهی',
  category_en: 'Wellhead equipment',
  model_code: 'PPA-LH001',
  pressure_rating: '5000 PSI',
  standard: 'API 6A',
  summary_fa: 'شرح محصول',
  summary_en: 'Product description',
  specs: {},
  specs_en: {},
  image_url: '/storage/products/main.webp',
  images: ['/storage/products/gallery.webp'],
  videos: ['/storage/videos/product.webm'],
  documents: [{
    id: 3,
    title_fa: 'راهنمای فنی',
    title_en: 'Technical manual',
    file_url: '/storage/products/manual.pdf',
    file_type: 'PDF',
    requires_auth: false,
  }],
};

const renderPage = () => render(
  <MemoryRouter initialEntries={[`/products/${product.slug}`]}>
    <Routes>
      <Route path="/products/:slug" element={<ProductDetailPage />} />
    </Routes>
  </MemoryRouter>,
);

describe('ProductDetailPage', () => {
  beforeEach(() => {
    mockApiRequest.mockReset();
  });

  it('renders product gallery, video, and downloadable documents', async () => {
    mockApiRequest.mockResolvedValue({ data: product });
    const { container } = renderPage();

    expect(await screen.findByRole('heading', { name: product.name_fa })).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith(`/products/${product.slug}`);
    expect(screen.getByAltText(product.name_fa)).toBeTruthy();
    expect(screen.getByRole('button', { name: `${product.name_fa} · تصویر 1` })).toBeTruthy();
    expect(container.querySelector('video')?.getAttribute('src')).toBe(product.videos[0]);
    expect(screen.getByRole('link', { name: /راهنمای فنی/ }).getAttribute('href')).toBe(product.documents[0].file_url);
  });
});
