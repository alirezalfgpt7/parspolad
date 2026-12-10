import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { ServicesPage } from './ServicesPage.tsx';

const addToast = vi.hoisted(() => vi.fn());

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path.startsWith('/storage/') ? path : `/api/v1${path}`,
  apiRequest: vi.fn(() => Promise.resolve({
    data: [
      {
        id: 1,
        title_fa: 'طراحی مهندسی',
        title_en: 'Engineering Design',
        summary_fa: 'توضیح خدمت',
        summary_en: 'Service summary',
        description_fa: 'شرح کامل خدمت',
        description_en: 'Service description',
        image_url: '/storage/services/design.jpg',
      },
    ],
    meta: { last_page: 2 },
  })),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: { language: string; addToast: typeof addToast; bootstrap: null }) => unknown) => {
    const state = { language: 'fa', addToast, bootstrap: null };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../components/common/CmsPageIntro.tsx', () => ({
  CmsPageIntro: () => null,
}));

describe('ServicesPage', () => {
  it('shows compact service cards and loads the requested page', async () => {
    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'طراحی مهندسی' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'فرآیند ارائه خدمات' })).toBeNull();
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/services?page=1&per_page=9');
    });

    fireEvent.click(screen.getByRole('button', { name: 'صفحه بعد' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/services?page=2&per_page=9');
    });
  });
});
