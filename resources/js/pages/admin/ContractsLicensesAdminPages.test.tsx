import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { apiRequest } from '../../services/api.ts';
import type { Contract, License } from '../../types/index.ts';
import { ContractsAdminPage } from './ContractsAdminPage.tsx';
import { LicensesAdminPage } from './LicensesAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  apiRequest: vi.fn(),
  language: 'fa' as 'fa' | 'en',
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
  mediaUrl: (path: string) => path,
}));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ addToast: mocks.addToast, language: mocks.language }),
}));

const contract: Contract = {
  id: 1,
  contract_number: 'PPA-1404-01',
  title_fa: 'پیمان نمونه',
  title_en: 'Sample contract',
  client_fa: 'کارفرمای نمونه',
  client_en: 'Sample client',
  amount_billion_irr: 120,
  start_year: 1404,
  end_year: 1405,
  status: 'active',
  scope_fa: 'شرح قرارداد',
  scope_en: 'Contract scope',
  document_url: undefined,
  requires_auth: false,
};

const license: License = {
  id: 2,
  code: 'ISO-9001',
  title_fa: 'گواهینامه نمونه',
  title_en: 'Sample certificate',
  issuer_fa: 'مرجع نمونه',
  issuer_en: 'Sample issuer',
  issue_date: '1404/01/01',
  expiry_date: '1407/01/01',
  category: 'iso',
  image_url: '/storage/certificates/sample.jpg',
  document_url: undefined,
  requires_auth: false,
};

describe('separate contract and license admin pages', () => {
  beforeEach(() => {
    mocks.language = 'fa';
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path === '/admin/contracts/1') return Promise.resolve({ data: contract });
      if (path === '/admin/licenses/2') return Promise.resolve({ data: license });
      if (path.startsWith('/admin/contracts?')) {
        return Promise.resolve({ data: [contract], meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 } });
      }
      if (path.startsWith('/admin/licenses?')) {
        return Promise.resolve({ data: [license], meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 } });
      }
      return Promise.resolve({});
    });
  });

  afterEach(cleanup);

  it('searches and changes the server-side page size for contracts', async () => {
    render(<MemoryRouter><ContractsAdminPage /></MemoryRouter>);

    await screen.findByRole('article');
    expect(screen.getAllByText('پیمان نمونه')).toHaveLength(2);
    expect(apiRequest).toHaveBeenCalledWith(
      expect.stringContaining('per_page=10'),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'تعداد ردیف در هر صفحه' }));
    fireEvent.click(screen.getByRole('option', { name: '20' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('per_page=20'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    fireEvent.change(screen.getByRole('searchbox', { name: 'جست‌وجوی قراردادها' }), {
      target: { value: 'PPA-1404' },
    });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('q=PPA-1404'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });
  });

  it('loads contract details only when editing', async () => {
    render(<MemoryRouter><ContractsAdminPage /></MemoryRouter>);

    await screen.findByRole('article');
    expect(screen.getAllByText('پیمان نمونه')).toHaveLength(2);
    expect(screen.getAllByText('کارفرمای نمونه')).toHaveLength(2);
    expect(screen.getByRole('table', { name: 'فهرست قراردادها' }).parentElement?.className).toContain('hidden');

    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش پیمان نمونه' })[0]);
    await screen.findByLabelText('شرح فارسی قرارداد (اختیاری)');
    expect(apiRequest).toHaveBeenCalledWith('/admin/contracts/1');
  });

  it('shows licenses in a searchable paginated table and loads details when editing', async () => {
    render(<MemoryRouter><LicensesAdminPage /></MemoryRouter>);

    await screen.findByRole('columnheader', { name: 'کد استاندارد' });
    await screen.findByRole('article');
    expect(screen.getAllByText('گواهینامه نمونه')).toHaveLength(2);
    expect(screen.getAllByRole('img', { name: 'تصویر گواهینامه نمونه' })).toHaveLength(2);
    expect(screen.getByRole('table', { name: 'فهرست گواهینامه‌ها' }).parentElement?.className).toContain('hidden');
    expect(apiRequest).toHaveBeenCalledWith(
      expect.stringContaining('per_page=10'),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    fireEvent.change(screen.getByRole('searchbox', { name: 'جست‌وجوی گواهینامه‌ها' }), {
      target: { value: 'ISO-9001' },
    });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('q=ISO-9001'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش گواهینامه نمونه' })[0]);
    await screen.findByText('تاریخ انقضا (اختیاری)');
    expect(apiRequest).toHaveBeenCalledWith('/admin/licenses/2');
  });

  it('renders contract and certificate data in English when English is active', async () => {
    mocks.language = 'en';
    render(<MemoryRouter><ContractsAdminPage /></MemoryRouter>);
    expect(await screen.findAllByText('Sample contract')).toHaveLength(2);
    expect(screen.getAllByText('Sample client')).toHaveLength(2);
    expect(screen.getByRole('table', { name: 'Contracts list' })).toBeTruthy();

    cleanup();
    render(<MemoryRouter><LicensesAdminPage /></MemoryRouter>);
    expect(await screen.findAllByText('Sample certificate')).toHaveLength(2);
    expect(screen.getAllByText('Sample issuer')).toHaveLength(2);
    expect(screen.getByRole('table', { name: 'Certificates list' })).toBeTruthy();
  });

  it('bulk-updates the status of selected contracts', async () => {
    render(<MemoryRouter><ContractsAdminPage /></MemoryRouter>);

    await screen.findByRole('article');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب قراردادهای این صفحه' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'وضعیت گروهی قراردادها' }), {
      target: { value: 'archived' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'اعمال وضعیت' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/contracts/bulk/status', {
        method: 'PATCH',
        body: JSON.stringify({ ids: [contract.id], status: 'archived' }),
      });
    });
  });

  it('confirms and submits bulk certificate deletion', async () => {
    render(<MemoryRouter><LicensesAdminPage /></MemoryRouter>);

    await screen.findByRole('article');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب گواهینامه‌های این صفحه' }));
    fireEvent.click(await screen.findByRole('button', { name: 'حذف انتخاب‌شده‌ها' }));
    fireEvent.click(screen.getByRole('button', { name: 'بله، انجام شود' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/licenses/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: [license.id] }),
      });
    });
  });

  it('offers contract viewing and duplicates into a new form with a blank contract number', async () => {
    render(<MemoryRouter><ContractsAdminPage /></MemoryRouter>);

    await screen.findByRole('article');
    expect(screen.getAllByRole('link', { name: `مشاهده قراردادها در سایت پیمان نمونه` })[0].getAttribute('href'))
      .toBe('/contracts');
    fireEvent.click(screen.getAllByRole('button', { name: 'ساخت نسخهٔ جدید از پیمان نمونه' })[0]);

    await screen.findByText('ثبت قرارداد جدید');
    const contractNumberInput = screen.getByText('شماره قرارداد *').closest('label')?.querySelector('input');
    expect((contractNumberInput as HTMLInputElement).value).toBe('');
    expect(apiRequest).toHaveBeenCalledWith('/admin/contracts/1');
  });

  it('offers certificate viewing and duplicates into a new form with a blank code', async () => {
    render(<MemoryRouter><LicensesAdminPage /></MemoryRouter>);

    await screen.findByRole('article');
    expect(screen.getAllByRole('link', { name: 'مشاهده گواهینامه‌ها در سایت گواهینامه نمونه' })[0].getAttribute('href'))
      .toBe('/licenses');
    fireEvent.click(screen.getAllByRole('button', { name: 'ساخت نسخهٔ جدید از گواهینامه نمونه' })[0]);

    await screen.findByText('افزودن گواهینامه');
    const licenseCodeInput = screen.getByText('کد استاندارد *').closest('label')?.querySelector('input');
    expect((licenseCodeInput as HTMLInputElement).value).toBe('');
    expect(apiRequest).toHaveBeenCalledWith('/admin/licenses/2');
  });
});
