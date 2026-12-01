import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import type { License } from '../../types/index.ts';
import { ContractsPage } from './ContractsPage.tsx';
import { LicensesPage } from './LicensesPage.tsx';

const addToast = vi.hoisted(() => vi.fn());
const publicLicenses = vi.hoisted(() => ({ data: [] as License[] }));

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path.startsWith('/storage/') ? path : `/api/v1${path}`,
  apiRequest: vi.fn((path: string) => Promise.resolve(
    path.startsWith('/contracts')
      ? { data: [], meta: { last_page: 1, total: 0 } }
      : { data: publicLicenses.data, meta: { last_page: 1 } },
  )),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: { language: string; user: null; addToast: typeof addToast; bootstrap: null }) => unknown) => {
    const state = { language: 'fa', user: null, addToast, bootstrap: null };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../components/common/CmsPageIntro.tsx', () => ({
  CmsPageIntro: ({ slug }: { slug: string }) => <div data-testid="cms-page">{slug}</div>,
}));

describe('public contracts and licenses pages', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    publicLicenses.data = [];
  });

  it('loads contract records on the contracts page only', async () => {
    render(
      <MemoryRouter>
        <ContractsPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('cms-page').textContent).toBe('contracts');
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        '/contracts?page=1&per_page=10&sort_by=start_year&sort_dir=desc',
      );
    });
    expect(apiRequest).not.toHaveBeenCalledWith('/licenses?page=1&per_page=8');
  });

  it('loads license records on the licenses page only', async () => {
    render(
      <MemoryRouter>
        <LicensesPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('cms-page').textContent).toBe('licenses');
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/licenses?page=1&per_page=8');
    });
    expect(apiRequest).not.toHaveBeenCalledWith(
      '/contracts?page=1&per_page=10&sort_by=start_year&sort_dir=desc',
    );
  });

  it('uses the sliding profile card effect and downloads the PDF or image', async () => {
    publicLicenses.data = [
      {
        id: 1,
        code: 'API-6FA',
        title_fa: 'گواهینامه آزمون آتش',
        title_en: 'Fire test certificate',
        issuer_fa: 'مرجع صادرکننده',
        issuer_en: 'Issuing body',
        issue_date: null,
        category: 'api',
        image_url: '/storage/certificates/api-6fa.jpg',
        document_url: '/storage/documents/api-6fa.pdf',
        requires_auth: false,
      },
      {
        id: 2,
        code: 'ISO-9001',
        title_fa: 'گواهینامه کیفیت',
        title_en: 'Quality certificate',
        issuer_fa: 'مرجع صادرکننده',
        issuer_en: 'Issuing body',
        issue_date: '1403/01/01',
        category: 'iso',
        image_url: '/storage/certificates/iso-9001.jpg',
        requires_auth: false,
      },
    ];

    render(
      <MemoryRouter>
        <LicensesPage />
      </MemoryRouter>,
    );

    const pdfDownload = await screen.findByRole('link', { name: 'دانلود گواهینامه PDF' });
    const imageDownload = await screen.findByRole('link', { name: 'دانلود تصویر گواهینامه' });

    expect(pdfDownload.getAttribute('href')).toBe('/storage/documents/api-6fa.pdf');
    expect(imageDownload.getAttribute('href')).toBe('/storage/certificates/iso-9001.jpg');
    expect(screen.getAllByText(/تاریخ در دسترس نیست/).length).toBeGreaterThan(0);
    expect(pdfDownload.closest('article')?.classList.contains('effect-sliding-profile-card')).toBe(true);
    expect(screen.getByRole('button', { name: 'بزرگنمایی گواهینامه آزمون آتش' })).toBeTruthy();
  });
});
