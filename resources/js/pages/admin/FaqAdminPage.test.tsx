import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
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
    render(<MemoryRouter><FaqAdminPage /></MemoryRouter>);

    expect(await screen.findByRole('table', { name: 'سوالات متداول ثبت‌شده' })).toBeTruthy();
    expect(screen.queryByText('سوال‌های ثبت‌شده')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'افزودن سوال' }));

    expect(await screen.findByRole('dialog', { name: 'افزودن سوال متداول' })).toBeTruthy();
    expect(screen.getByPlaceholderText('پرسش فارسی')).toBeTruthy();
    expect(screen.getByPlaceholderText('Question')).toBeTruthy();
  });

  it('keeps a failed save error visible inside the open modal', async () => {
    render(<MemoryRouter><FaqAdminPage /></MemoryRouter>);
    await screen.findByRole('table', { name: 'سوالات متداول ثبت‌شده' });
    fireEvent.click(screen.getByRole('button', { name: 'افزودن سوال' }));
    fireEvent.change(screen.getByPlaceholderText('پرسش فارسی'), { target: { value: 'پرسش نمونه' } });
    fireEvent.change(screen.getByPlaceholderText('پاسخ فارسی'), { target: { value: 'پاسخ نمونه' } });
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
    render(<MemoryRouter><FaqAdminPage /></MemoryRouter>);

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

  it('provides aligned icon actions and opens a prefilled form when duplicating an FAQ', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      data: [{
        id: 8,
        question_fa: 'پرسش نمونه',
        question_en: 'Sample question',
        answer_fa: 'پاسخ نمونه',
        answer_en: 'Sample answer',
        color: '#B91C1C',
        sort_order: 2,
        is_active: true,
        show_in_live_chat: false,
      }],
      meta: { last_page: 1, total: 1 },
    });
    render(<MemoryRouter><FaqAdminPage /></MemoryRouter>);

    await screen.findAllByText('پرسش نمونه');
    expect(screen.getAllByRole('link', { name: 'مشاهده سوالات در سایت پرسش نمونه' })[0].getAttribute('href'))
      .toBe('/faq');
    expect(screen.getAllByRole('button', { name: 'ویرایش پرسش نمونه' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'حذف پرسش نمونه' })).toHaveLength(2);

    fireEvent.click(screen.getAllByRole('button', { name: 'ساخت نسخهٔ جدید از پرسش نمونه' })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'افزودن سوال متداول' });
    expect((within(dialog).getByPlaceholderText('پرسش فارسی') as HTMLInputElement).value).toBe('پرسش نمونه');
    expect((within(dialog).getByPlaceholderText('پاسخ فارسی') as HTMLTextAreaElement).value).toBe('پاسخ نمونه');
    expect((within(dialog).getByPlaceholderText('Question') as HTMLInputElement).value).toBe('Sample question');
    expect((within(dialog).getByPlaceholderText('Answer') as HTMLTextAreaElement).value).toBe('Sample answer');
  });

  it('renders the English FAQ question, answer, and form labels in English mode', async () => {
    useAppStore.setState({ language: 'en' });
    vi.mocked(apiRequest).mockResolvedValue({
      data: [{
        id: 8,
        question_fa: 'پرسش فارسی',
        question_en: 'English question',
        answer_fa: 'پاسخ فارسی',
        answer_en: 'English answer',
        color: '#B91C1C',
        sort_order: 1,
        is_active: true,
        show_in_live_chat: false,
      }],
      meta: { last_page: 1, total: 1 },
    });
    render(<MemoryRouter><FaqAdminPage /></MemoryRouter>);

    expect(await screen.findAllByText('English question')).toHaveLength(2);
    expect(await screen.findAllByText('English answer')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Add FAQ' }));
    expect(await screen.findByPlaceholderText('Question (Persian)')).toBeTruthy();
    expect(screen.getByText('Answer (English)')).toBeTruthy();
  });
});
