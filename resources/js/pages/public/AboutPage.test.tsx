import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AboutPage } from './AboutPage.tsx';

const mocks = vi.hoisted(() => ({
  apiRequest: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
  mediaUrl: (path: string) => path,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: Record<string, unknown>) => unknown) => {
    const state = {
      language: 'fa',
      previewTheme: null,
      previewLogos: null,
      bootstrap: {
        theme: { public_page_title_settings: { show_brand_logo: true } },
        logos: {},
        company: {},
        media: {},
      },
    };
    return selector ? selector(state) : state;
  },
}));

describe('AboutPage CMS fields', () => {
  it('uses the configured badge and logo from the page metadata', async () => {
    mocks.apiRequest.mockResolvedValue({
      data: {
        id: 1,
        slug: 'about',
        title_fa: 'درباره شرکت',
        title_en: 'About the company',
        subtitle_fa: '',
        subtitle_en: '',
        content_fa: '<p>محتوای معرفی</p>',
        content_en: '',
        meta_title: '',
        meta_description: '',
        metadata: {
          badge_fa: 'نشان سفارشی',
          logo_url: '/images/about-logo.svg',
          image_url: '/images/about-factory.gif',
        },
        updated_at: '2026-12-10T00:00:00Z',
      },
    });

    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('نشان سفارشی')).toBeTruthy());
    expect(screen.getByAltText('درباره شرکت').getAttribute('src')).toBe('/images/about-logo.svg');
    expect(screen.getByAltText('محیط کارخانه پارس پولاد آقایی').getAttribute('src'))
      .toContain('/images/about-factory.gif?v=');
    expect(screen.queryByText(/توانمندی.?های تولیدی/)).toBeNull();
    expect(screen.queryByText('درباره ما')).toBeNull();
    expect(mocks.apiRequest).toHaveBeenCalledWith('/pages/about', { cache: 'no-store' });
  });

  it('renders animated video media inline and loops it', async () => {
    mocks.apiRequest.mockResolvedValue({
      data: {
        id: 2,
        slug: 'about',
        title_fa: 'درباره شرکت',
        title_en: 'About the company',
        subtitle_fa: '',
        subtitle_en: '',
        content_fa: '<p>محتوای معرفی</p>',
        content_en: '',
        meta_title: '',
        meta_description: '',
        metadata: { image_url: '/storage/pages/about.mp4#video' },
        updated_at: '2026-12-10T00:00:00Z',
      },
    });

    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    const video = await screen.findByLabelText('محیط کارخانه پارس پولاد آقایی');
    expect(video.tagName).toBe('VIDEO');
    expect(video.getAttribute('src')).toContain('/storage/pages/about.mp4?v=');
    expect(video.hasAttribute('autoplay')).toBe(true);
    expect((video as HTMLVideoElement).muted).toBe(true);
    expect(video.hasAttribute('loop')).toBe(true);
    expect(video.hasAttribute('playsinline')).toBe(true);
  });
});
