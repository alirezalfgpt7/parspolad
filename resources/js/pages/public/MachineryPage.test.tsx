import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { MachineryPage } from './MachineryPage.tsx';

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn((path: string) => path === '/pages/about'
    ? Promise.resolve({
        data: {
          metadata: {
            download_1_url: '/storage/documents/machinery-list.pdf',
            download_1_label_fa: 'فهرست ماشین‌آلات کارخانه',
          },
        },
      })
    : Promise.resolve({
        data: [{
          id: 1,
          name_fa: 'دستگاه فرز',
          name_en: 'Milling machine',
          asset_code: 'PPA-R-1',
          model: 'CNC',
          year: '2010',
          location_fa: 'کارخانه',
          location_en: 'Factory',
          manufacturer_fa: 'ایران',
          manufacturer_en: 'Iran',
          serial_number: '9945',
          notes_fa: null,
          notes_en: null,
        }],
        meta: { current_page: 1, last_page: 2, per_page: 12, total: 13 },
      })),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { language: string }) => unknown) => selector({ language: 'fa' }),
}));

vi.mock('../../components/common/SeoHead.tsx', () => ({
  SeoHead: () => null,
}));

describe('MachineryPage', () => {
  it('renders the paginated public machinery register', async () => {
    render(
      <MemoryRouter>
        <MachineryPage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText('PPA-R-1')).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'ماشین‌آلات و تجهیزات تولیدی' })).toBeTruthy();
    expect(screen.getByText('طبق فهرست ماشین‌آلات منبع، تجهیزات این فهرست متعلق به شرکت هستند و استیجاری نیستند.')).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'فهرست ماشین‌آلات کارخانه' })).toBeTruthy();
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/machinery?page=1&per_page=12');
    });

    fireEvent.click(screen.getByRole('button', { name: 'صفحه بعد' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/machinery?page=2&per_page=12');
    });
  });
});
