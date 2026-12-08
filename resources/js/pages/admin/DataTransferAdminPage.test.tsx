import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';
import { apiRequest } from '../../services/api.ts';
import { DataTransferAdminPage } from './DataTransferAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  bootstrap: {
    categories: [{ id: 3, slug: 'test-category', name_fa: 'دسته آزمایشی', name_en: 'Test category' }],
  },
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn((path: string) => {
    if (path === '/admin/content-resources') return Promise.resolve({ data: [] });
    return Promise.resolve({ data: [], meta: { last_page: 1 } });
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => mocks,
}));

describe('DataTransferAdminPage', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses a compact searchable dataset selector with a viewport-limited list', async () => {
    render(<MemoryRouter><DataTransferAdminPage /></MemoryRouter>);
    const selector = await screen.findByRole('combobox', { name: 'بخش موردنظر' });

    expect(selector.className).toContain('min-h-9');
    fireEvent.click(selector);
    expect(screen.getByPlaceholderText(/جستجو \.\.\.|Search\.\.\./)).toBeTruthy();
    expect(screen.getByRole('listbox').className).toContain('max-h-[min(12rem,35dvh)]');
    expect(screen.getByRole('listbox').parentElement?.className).toContain('min-w-28');
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'مدیریت پروژه‌ها' }));
  });

  it('offers the notification contact directory as an Excel dataset', async () => {
    render(<MemoryRouter><DataTransferAdminPage /></MemoryRouter>);
    const selector = await screen.findByRole('combobox', { name: 'بخش موردنظر' });
    fireEvent.click(selector);
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'دفترچهٔ ایمیل و شماره‌ها' }));

    expect(await screen.findByText('group_id')).toBeTruthy();
    expect(screen.getByText('email')).toBeTruthy();
    expect(screen.getByText('phone')).toBeTruthy();
  });

  it('previews and imports a new project from an Excel sheet', async () => {
    render(<MemoryRouter><DataTransferAdminPage /></MemoryRouter>);
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([
      ['id', 'title_fa', 'title_en', 'category_id', 'client_name_fa', 'client_name_en', 'contract_number', 'year', 'status', 'summary_fa', 'cover_image', 'documents'],
      ['', 'پروژه آزمایشی', 'Sample Project', 3, 'کارفرما', 'Client', 'CN-123', 1404, 'completed', 'خلاصه پروژه', '/cover.jpg', JSON.stringify([{
        title_fa: 'مدرک',
        title_en: 'Document',
        file_url: 'https://example.test/api/v1/media/44/download?expires=123&signature=abc',
      }])],
    ]);
    XLSX.utils.book_append_sheet(workbook, sheet, 'Projects');
    const contents = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const file = new File([contents], 'projects.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    fireEvent.change(await screen.findByLabelText('انتخاب فایل اکسل'), { target: { files: [file] } });

    expect(await screen.findByText('پروژه آزمایشی')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'ثبت 1 ردیف معتبر' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/projects', expect.objectContaining({ method: 'POST' }));
    });
    const request = vi.mocked(apiRequest).mock.calls.find(([path]) => path === '/admin/projects');
    expect(JSON.parse(request?.[1]?.body as string)).toMatchObject({
      title_fa: 'پروژه آزمایشی',
      category_id: 3,
      year: 1404,
    });
    expect(JSON.parse(request?.[1]?.body as string).documents[0].file_url)
      .toBe('/api/v1/media/44/download');
  });
});
