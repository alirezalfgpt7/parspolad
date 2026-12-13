import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MessagesRfqAdminPage } from './MessagesRfqAdminPage.tsx';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), addToast: vi.fn(), language: 'fa' as 'fa' | 'en' }));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: {
    addToast: typeof mocks.addToast;
    user: { permissions: string[] };
    language: 'fa' | 'en';
    bootstrap: null;
  }) => unknown) => {
    const state = {
      addToast: mocks.addToast,
      user: { permissions: ['messages.manage'] },
      language: mocks.language,
      bootstrap: null,
    };
    return selector ? selector(state) : state;
  },
}));

describe('MessagesRfqAdminPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    mocks.language = 'fa';
  });

  it('renders contact and RFQ records as mobile cards with their follow-up details', async () => {
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/messages?')) {
        return Promise.resolve({
          data: [{
            id: 21,
            name: 'مشتری آزمایشی',
            email: 'buyer@example.test',
            phone: '02112345678',
            company: 'شرکت نمونه',
            subject: 'استعلام محصول',
            message: 'لطفاً قیمت و زمان تحویل را اعلام کنید.',
            type: 'rfq',
            status: 'new',
            tracking_number: 'RFQ-21',
            ticket_status: 'open',
            priority: 'normal',
            assignee_id: null,
            created_at: '2026-12-07T10:00:00Z',
          }],
          meta: { last_page: 1, total: 1 },
        });
      }
      return Promise.resolve({});
    });

    const { container } = render(<MessagesRfqAdminPage />);
    const card = await screen.findByRole('article');

    expect(within(card).getByText('مشتری آزمایشی')).toBeTruthy();
    expect(card.textContent).toContain('buyer@example.test');
    expect(card.textContent).toContain('استعلام محصول');
    expect(card.textContent).toContain('RFQ-21');
    expect(container.querySelector('.md\\:hidden')).toBeTruthy();
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith(
      expect.stringContaining('/admin/messages?'),
    ));
  });

  it('shows message and ticket controls in English when English is active', async () => {
    mocks.language = 'en';
    mocks.apiRequest.mockResolvedValue({
      data: [],
      meta: { last_page: 1, total: 0 },
    });

    render(<MessagesRfqAdminPage />);

    expect(await screen.findByText('Contact messages, RFQs, and tickets')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Messages and tickets' })).toBeTruthy();
    expect(screen.getAllByText('Sender and company').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Follow-up status').length).toBeGreaterThan(0);
  });

  it('bulk-updates selected contact messages and confirms soft deletion', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: { method?: string }) => {
      if (path.startsWith('/admin/messages?')) {
        return Promise.resolve({
          data: [{
            id: 22,
            name: 'مخاطب گروهی',
            email: 'contact@example.invalid',
            phone: '+12025550100',
            company: 'شرکت فرضی',
            subject: 'درخواست همکاری',
            message: 'متن پیام آزمایشی',
            type: 'contact',
            status: 'new',
            tracking_number: null,
            created_at: '2026-12-07T10:00:00Z',
          }],
          meta: { last_page: 1, total: 1 },
        });
      }
      if (path === '/admin/messages/bulk') {
        return Promise.resolve(options?.method === 'DELETE' ? { deleted: 1 } : { updated: 1 });
      }
      return Promise.resolve({});
    });

    render(<MessagesRfqAdminPage />);
    await screen.findAllByText('مخاطب گروهی');
    const selectAll = () => fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب پیام‌های این صفحه' }));

    selectAll();
    fireEvent.click(screen.getByRole('button', { name: 'ثبت وضعیت' }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/messages/bulk', {
      method: 'PATCH',
      body: JSON.stringify({ ids: [22], status: 'reviewed' }),
    }));

    selectAll();
    fireEvent.click(screen.getByRole('button', { name: 'حذف انتخاب‌شده‌ها' }));
    fireEvent.click(await screen.findByRole('button', { name: 'بله، انجام شود' }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/messages/bulk', {
      method: 'DELETE',
      body: JSON.stringify({ ids: [22] }),
    }));
  });

  it('offers bulk ticket-status and priority actions for filtered RFQs', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: { method?: string }) => {
      if (path.startsWith('/admin/messages?')) {
        return Promise.resolve({
          data: [{
            id: 23,
            name: 'متقاضی استعلام',
            email: 'rfq@example.invalid',
            phone: '+12025550101',
            company: 'شرکت فرضی',
            subject: 'استعلام فنی',
            message: 'شرح فنی درخواست',
            type: 'rfq',
            status: 'new',
            tracking_number: 'PPA-RFQ00001',
            ticket_status: 'open',
            priority: 'normal',
            assignee_id: null,
            created_at: '2026-12-07T10:00:00Z',
          }],
          meta: { last_page: 1, total: 1 },
        });
      }
      if (path === '/admin/messages/bulk') return Promise.resolve({ updated: 1 });
      return Promise.resolve({});
    });

    render(<MessagesRfqAdminPage />);
    await screen.findAllByText('متقاضی استعلام');
    fireEvent.click(screen.getByRole('combobox', { name: 'فیلتر نوع پیام' }));
    fireEvent.click(screen.getByRole('option', { name: 'RFQ' }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith(expect.stringContaining('type=rfq')));
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب پیام‌های این صفحه' }));
    fireEvent.click(screen.getByRole('button', { name: 'ثبت وضعیت تیکت' }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/messages/bulk', {
      method: 'PATCH',
      body: JSON.stringify({ ids: [23], ticket_status: 'in_progress' }),
    }));
  });
});
