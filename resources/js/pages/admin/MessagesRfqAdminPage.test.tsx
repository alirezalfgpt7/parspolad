import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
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
});
