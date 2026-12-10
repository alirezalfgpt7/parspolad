import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { ProductsPage } from './ProductsPage.tsx';

const addToast = vi.hoisted(() => vi.fn());
const listingSettings = vi.hoisted(() => ({ siteLimit: undefined as number | undefined }));

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn((path: string) => Promise.resolve(
    path === '/products/filters'
      ? { data: [] }
      : { data: [], meta: { last_page: 1 } },
  )),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: {
    language: string;
    addToast: typeof addToast;
    bootstrap: {
      site?: { public_listing_limits: { products: number } };
      pages: Array<{
        slug: string;
        metadata: { public_listing_limits: { products: number } };
      }>;
    };
  }) => unknown) => {
    const state = {
      language: 'fa',
      addToast,
      bootstrap: {
        site: listingSettings.siteLimit === undefined
          ? undefined
          : { public_listing_limits: { products: listingSettings.siteLimit } },
        pages: [{
          slug: 'home-spotlight',
          metadata: { public_listing_limits: { products: 7 } },
        }],
      },
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../components/common/CmsPageIntro.tsx', () => ({
  CmsPageIntro: () => null,
}));

describe('ProductsPage', () => {
  afterEach(() => {
    listingSettings.siteLimit = undefined;
  });

  it('keeps the category dropdown on mobile and hides the duplicate quick category tabs', async () => {
    const { container } = render(
      <MemoryRouter>
        <ProductsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('combobox', { name: 'فیلتر سریع' })).toBeTruthy();
    const categoryTabs = container.querySelector('.hidden.md\\:block');
    expect(categoryTabs).not.toBeNull();
    expect(categoryTabs?.querySelector('[role="tablist"]')).not.toBeNull();
  });

  it('uses the configured public listing size', async () => {
    render(
      <MemoryRouter>
        <ProductsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/products?page=1&per_page=7');
    });
  });

  it('prefers the dynamic-page setting while preserving the previous homepage setting as fallback', async () => {
    listingSettings.siteLimit = 5;
    render(
      <MemoryRouter>
        <ProductsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/products?page=1&per_page=5');
    });
  });
});
