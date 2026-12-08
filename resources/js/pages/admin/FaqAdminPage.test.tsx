import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { FaqAdminPage } from './FaqAdminPage.tsx';

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn(),
}));

describe('FaqAdminPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    useAppStore.setState({ language: 'fa' });
    vi.mocked(apiRequest).mockResolvedValue({
      data: [],
      meta: { last_page: 1, total: 0 },
    });
  });

  it('renders the FAQ list as a table and opens add form in the shared modal', async () => {
    render(<FaqAdminPage />);

    expect(await screen.findByRole('table', { name: 'سوالات متداول ثبت‌شده' })).toBeTruthy();
    expect(screen.queryByText('سوال‌های ثبت‌شده')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'افزودن سوال' }));

    expect(await screen.findByRole('dialog', { name: 'افزودن سوال متداول' })).toBeTruthy();
    expect(screen.getByPlaceholderText('پرسش')).toBeTruthy();
    expect(screen.getByPlaceholderText('Question')).toBeTruthy();
  });

  it('keeps a failed save error visible inside the open modal', async () => {
    render(<FaqAdminPage />);
    await screen.findByRole('table', { name: 'سوالات متداول ثبت‌شده' });
    fireEvent.click(screen.getByRole('button', { name: 'افزودن سوال' }));
    fireEvent.change(screen.getByPlaceholderText('پرسش'), { target: { value: 'پرسش نمونه' } });
    fireEvent.change(screen.getByPlaceholderText('پاسخ'), { target: { value: 'پاسخ نمونه' } });
    vi.mocked(apiRequest).mockRejectedValueOnce(new Error('خطای ذخیرهٔ آزمایشی'));

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));

    expect(await screen.findByText('خطای ذخیرهٔ آزمایشی')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'افزودن سوال متداول' })).toBeTruthy();
  });

  it('uses the shared table toolbar for server search, page size, columns, and pagination', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      data: [],
      meta: { last_page: 3, total: 25 },
    });
    render(<FaqAdminPage />);

    const search = await screen.findByRole('searchbox', { name: 'جست‌وجو در سوالات متداول' });
    expect(screen.getByText('ستون‌ها')).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'تعداد ردیف در هر صفحه' })).toBeTruthy();
    fireEvent.change(search, { target: { value: 'نمونه' } });

    await waitFor(() => {
      const requestPath = String(vi.mocked(apiRequest).mock.calls.at(-1)?.[0]);
      expect(new URLSearchParams(requestPath.split('?')[1]).get('search')).toBe('نمونه');
    });
    fireEvent.click(await screen.findByRole('button', { name: 'صفحه بعد' }));
    await waitFor(() => {
      const requestPath = String(vi.mocked(apiRequest).mock.calls.at(-1)?.[0]);
      expect(new URLSearchParams(requestPath.split('?')[1]).get('page')).toBe('2');
    });
  });
});
