import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveChatAdminPage } from './LiveChatAdminPage.tsx';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: { language: string; user: { permissions: string[] } }) => unknown) => {
    const state = { language: 'fa', user: { permissions: ['messages.manage'] } };
    return selector ? selector(state) : state;
  },
}));

describe('LiveChatAdminPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows either the conversation list or its detail on mobile and supports returning', async () => {
    const conversation = {
      id: 41,
      customer_name: 'مشتری آزمایشی',
      customer_email: 'customer@example.test',
      customer_phone: null,
      status: 'open' as const,
      unread_by_admin: 0,
      last_message: 'پیام آخر',
      last_message_at: '2026-12-07T10:00:00Z',
      created_at: '2026-12-07T09:00:00Z',
      closed_at: null,
    };
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/live-chat/conversations?')) {
        return Promise.resolve({ data: [conversation] });
      }
      if (path === '/admin/live-chat/conversations/41/messages') {
        return Promise.resolve({
          data: {
            conversation,
            messages: [{
              id: 1,
              sender_type: 'system',
              sender_name: null,
              body: 'پیام نمونهٔ گفتگو',
              created_at: '2026-12-07T10:00:00Z',
            }],
          },
        });
      }
      return Promise.resolve({});
    });

    const { container } = render(<LiveChatAdminPage />);
    const list = container.querySelector('.admin-live-chat-list');
    const detail = container.querySelector('.admin-live-chat-detail');
    expect(list?.getAttribute('data-mobile-hidden')).toBe('false');
    expect(detail?.getAttribute('data-mobile-hidden')).toBe('true');

    fireEvent.click(await screen.findByRole('button', { name: /مشتری آزمایشی/ }));
    expect(await screen.findByText('پیام نمونهٔ گفتگو')).toBeTruthy();
    expect(list?.getAttribute('data-mobile-hidden')).toBe('true');
    expect(detail?.getAttribute('data-mobile-hidden')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به فهرست گفتگوها' }));
    expect(list?.getAttribute('data-mobile-hidden')).toBe('false');
    expect(detail?.getAttribute('data-mobile-hidden')).toBe('true');
  });
});
