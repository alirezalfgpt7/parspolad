import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { MachineryPage } from './MachineryPage.tsx';

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path.startsWith('/storage/') ? path : `/api/v1${path}`,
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
          image_url: '/storage/machinery/milling-machine.jpg',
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
        meta: { current_page: 1, last_page: 2, per_page: 9, total: 13 },
      })),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: {
    language: string;
    previewTheme: null;
    bootstrap: {
      theme: { public_page_title_settings: { title_color: string } };
      pages: Array<Record<string, unknown>>;
    };
  }) => unknown) => selector({
    language: 'fa',
    previewTheme: null,
    bootstrap: {
      theme: { public_page_title_settings: { title_color: '#123456' } },
      pages: [{
        id: 18,
        slug: 'machinery',
        title_fa: 'ماشین‌آلات و تجهیزات تولیدی',
        title_en: 'Manufacturing Machinery & Equipment',
        subtitle_fa: 'فهرست تجهیزات کارخانه',
        subtitle_en: 'Factory equipment register',
        content_fa: '',
        content_en: '',
        meta_title: 'ماشین‌آلات و تجهیزات تولیدی',
        meta_description: 'فهرست تجهیزات تولیدی کارخانه.',
        metadata: { path: '/machinery' },
        updated_at: '2026-12-10T00:00:00Z',
      }],
    },
  }),
}));

vi.mock('../../components/common/SeoHead.tsx', () => ({
  SeoHead: () => null,
}));

describe('MachineryPage', () => {
  it('renders searchable, paginated flip cards for public machinery', async () => {
    render(
      <MemoryRouter>
        <MachineryPage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText('PPA-R-1')).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'ماشین‌آلات و تجهیزات تولیدی' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'ماشین‌آلات و تجهیزات تولیدی' }).getAttribute('style')).toContain('rgb(18, 52, 86)');
    expect(screen.getByRole('img', { name: 'دستگاه فرز' }).getAttribute('src')).toBe('/storage/machinery/milling-machine.jpg');
    expect(screen.queryByText(/طبق فهرست ماشین‌آلات منبع/)).toBeNull();
    expect(screen.queryByRole('link', { name: 'بازگشت به درباره شرکت' })).toBeNull();
    expect(await screen.findByRole('link', { name: 'فهرست ماشین‌آلات کارخانه' })).toBeTruthy();
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/machinery?page=1&per_page=9');
    });

    fireEvent.click(screen.getByRole('button', { name: 'مشخصات دستگاه' }));
    expect(screen.getByRole('button', { name: 'بازگشت به تصویر' })).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'جستجو در نام، کد، مدل یا شماره سریال' }), {
      target: { value: 'CNC' },
    });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/machinery?page=1&per_page=9&search=CNC');
    }, { timeout: 2000 });

    fireEvent.click(screen.getByRole('button', { name: 'صفحه بعد' }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/machinery?page=2&per_page=9&search=CNC'));
  });
});
