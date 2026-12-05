import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomePage } from './HomePage.tsx';

const mocks = vi.hoisted(() => ({
  apiRequest: vi.fn().mockResolvedValue({
    data: {
      projects: [],
      articles: [],
      services: [],
      products: [],
      partners: [],
      kpis: [],
      banners: [],
    },
  }),
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: Record<string, unknown>) => unknown) => {
    const state = {
      language: 'fa',
      previewPagesConfig: null,
      bootstrap: {
        pages: [{
          id: 1,
          slug: 'home',
          title_fa: 'خانه',
          title_en: 'Home',
          subtitle_fa: '',
          subtitle_en: '',
          content_fa: '',
          content_en: '',
          meta_title: 'عنوان سئوی خانه',
          meta_description: 'توضیحات سئوی خانه',
          meta_image: '/images/home-share.jpg',
          canonical_url: 'https://example.test/',
          updated_at: '',
        }],
        pages_config: {},
        seo: { site_title: 'عنوان عمومی', meta_description: 'توضیح عمومی' },
        company: { name_fa: 'شرکت' },
      },
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../components/common/SeoHead.tsx', () => ({
  SeoHead: ({
    title,
    description,
    image,
    canonicalUrl,
  }: {
    title: string;
    description?: string;
    image?: string;
    canonicalUrl?: string;
  }) => (
    <div
      data-testid="home-seo"
      data-title={title}
      data-description={description}
      data-image={image}
      data-canonical={canonicalUrl}
    />
  ),
}));

vi.mock('../../components/public/home/sections/performance/HomePerformanceSection.tsx', () => ({
  HomePerformanceSection: () => null,
}));
vi.mock('../../components/public/home/sections/capabilities/HomeCapabilitiesSection.tsx', () => ({
  HomeCapabilitiesSection: () => null,
}));
vi.mock('../../components/public/home/sections/products/HomeProductsSection.tsx', () => ({
  HomeProductsSection: () => null,
}));
vi.mock('../../components/public/home/sections/spotlight/HomeSpotlightSection.tsx', () => ({
  HomeSpotlightSection: () => null,
}));
vi.mock('../../components/public/home/sections/projects/HomeProjectsSection.tsx', () => ({
  HomeProjectsSection: () => null,
}));
vi.mock('../../components/public/home/sections/partners/HomePartnersSection.tsx', () => ({
  HomePartnersSection: () => null,
}));
vi.mock('../../components/public/home/sections/news/HomeNewsSection.tsx', () => ({
  HomeNewsSection: () => null,
}));
vi.mock('../../components/public/home/sections/banners/HomeBannersSection.tsx', () => ({
  HomeBannersSection: () => null,
}));

describe('HomePage SEO', () => {
  it('uses the homepage record for SEO metadata with site settings as fallback', () => {
    render(<HomePage />);

    expect(screen.getByTestId('home-seo').dataset).toMatchObject({
      title: 'عنوان سئوی خانه',
      description: 'توضیحات سئوی خانه',
      image: '/images/home-share.jpg',
      canonical: 'https://example.test/',
    });
  });
});
