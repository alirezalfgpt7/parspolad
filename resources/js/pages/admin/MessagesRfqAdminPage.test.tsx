import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MessagesRfqAdminPage } from './MessagesRfqAdminPage.tsx';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), addToast: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({
    addToast: mocks.addToast,
    user: { permissions: ['messages.manage'] },
  }),
}));

describe('MessagesRfqAdminPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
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
});
