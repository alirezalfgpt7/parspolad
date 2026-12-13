import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveChatAdminPage } from './LiveChatAdminPage.tsx';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), addToast: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: { language: string; user: { permissions: string[] } }) => unknown) => {
    const state = { language: 'fa', user: { permissions: ['messages.manage'] }, addToast: mocks.addToast };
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
    expect(screen.getByRole('link', { name: 'customer@example.test' }).getAttribute('href'))
      .toBe('mailto:customer@example.test');
    expect(list?.getAttribute('data-mobile-hidden')).toBe('true');
    expect(detail?.getAttribute('data-mobile-hidden')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به فهرست گفتگوها' }));
    expect(list?.getAttribute('data-mobile-hidden')).toBe('false');
    expect(detail?.getAttribute('data-mobile-hidden')).toBe('true');
  });

  it('loads older messages without discarding the recent page', async () => {
    const conversation = {
      id: 21,
      customer_name: 'Visitor',
      customer_email: null,
      customer_phone: null,
      status: 'open' as const,
      unread_by_admin: 0,
      last_message: 'Recent message',
      last_message_at: '2026-01-01T10:01:00Z',
      created_at: '2026-01-01T10:00:00Z',
      closed_at: null,
    };
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/live-chat/conversations?')) {
        return Promise.resolve({ data: [conversation] });
      }
      if (path.includes('before_id=2')) {
        return Promise.resolve({
          data: {
            conversation,
            messages: [{ id: 1, sender_type: 'customer', sender_name: null, body: 'Earlier message', created_at: '2026-01-01T10:00:00Z' }],
            messages_meta: { has_more: false, before_id: null, before_created_at: null },
          },
        });
      }
      if (path.includes('/messages')) {
        return Promise.resolve({
          data: {
            conversation,
            messages: [{ id: 2, sender_type: 'customer', sender_name: null, body: 'Recent message', created_at: '2026-01-01T10:01:00Z' }],
            messages_meta: { has_more: true, before_id: 2, before_created_at: '2026-01-01T10:01:00.000Z' },
          },
        });
      }
      return Promise.resolve({});
    });

    render(<LiveChatAdminPage />);
    expect(await screen.findByText('Recent message')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'پیام‌های قبلی' }));

    expect(await screen.findByText('Earlier message')).toBeTruthy();
    expect(screen.getAllByText('Recent message')).toHaveLength(2);
    expect(mocks.apiRequest).toHaveBeenCalledWith(
      '/admin/live-chat/conversations/21/messages?before_created_at=2026-01-01T10%3A01%3A00.000Z&before_id=2',
      { cache: 'no-store' },
    );
  });

  it('filters unread conversations and inserts a saved reply into the composer', async () => {
    const conversation = {
      id: 33,
      customer_name: 'مشتری',
      customer_email: null,
      customer_phone: null,
      status: 'open' as const,
      unread_by_admin: 1,
      last_message: 'سوال فنی',
      last_message_at: '2026-01-01T10:01:00Z',
      created_at: '2026-01-01T10:00:00Z',
      closed_at: null,
    };
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/live-chat/conversations?')) {
        return Promise.resolve({
          data: [conversation],
          summary: { open: 1, unread: 1, closed: 0 },
        });
      }
      if (path === '/admin/live-chat/conversations/33/messages') {
        return Promise.resolve({
          data: {
            conversation,
            messages: [],
          },
        });
      }
      return Promise.resolve({});
    });

    render(<LiveChatAdminPage />);
    fireEvent.click(await screen.findByRole('button', { name: /خوانده‌نشده/ }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith(
        '/admin/live-chat/conversations?status=open&unread=1',
        { cache: 'no-store' },
      );
    });

    const quickReply = screen.getByRole('combobox', { name: 'پاسخ آماده' }) as HTMLSelectElement;
    fireEvent.change(quickReply, { target: { value: quickReply.options[1].value } });
    expect((screen.getByRole('textbox', { name: 'متن پاسخ' }) as HTMLTextAreaElement).value)
      .toContain('لطفاً نام محصول یا تجهیز موردنظر');
  });

  it('selects all listed conversations and confirms bulk deletion', async () => {
    const conversations = [41, 42].map((id) => ({
      id,
      customer_name: `Visitor ${id}`,
      customer_email: null,
      customer_phone: null,
      status: 'open' as const,
      unread_by_admin: 0,
      last_message: `Message ${id}`,
      last_message_at: '2026-12-07T10:00:00Z',
      created_at: '2026-12-07T09:00:00Z',
      closed_at: null,
    }));
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/live-chat/conversations?')) {
        return Promise.resolve({ data: conversations });
      }
      if (path === '/admin/live-chat/conversations/bulk') return Promise.resolve({ data: { deleted_count: 2 } });
      return Promise.resolve({});
    });

    render(<LiveChatAdminPage />);

    const selectAll = await screen.findByRole('checkbox', { name: 'انتخاب همهٔ گفتگوهای فهرست‌شده' });
    fireEvent.click(selectAll);
    expect((selectAll as HTMLInputElement).checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'حذف انتخاب‌شده‌ها (2)' }));
    expect(await screen.findByRole('dialog', { name: 'حذف گفتگوهای انتخاب‌شده' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'حذف دائمی گفتگوها' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/live-chat/conversations/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: [41, 42] }),
      });
      expect(mocks.addToast).toHaveBeenCalledWith('success', '2 گفتگو و پیام‌های وابسته حذف شد.');
    });
    expect(screen.queryByRole('checkbox', { name: 'انتخاب گفتگوی Visitor 41' })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'انتخاب گفتگوی Visitor 42' })).toBeNull();
  });
});
