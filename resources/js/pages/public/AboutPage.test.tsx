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
        },
      },
    });

    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('نشان سفارشی')).toBeTruthy());
    expect(screen.getByAltText('درباره شرکت').getAttribute('src')).toBe('/images/about-logo.svg');
    expect(screen.queryByText('درباره ما')).toBeNull();
  });
});
