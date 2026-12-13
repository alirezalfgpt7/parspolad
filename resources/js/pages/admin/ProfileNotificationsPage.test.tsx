import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { NotificationsPage } from './ProfileNotificationsPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  user: { permissions: ['notifications.view', 'settings.manage'] },
  language: 'fa' as 'fa' | 'en',
  notifications: [] as Array<{
    id: number;
    user_id: number | null;
    title_fa: string;
    title_en: string;
    body_fa: string;
    body_en: string;
    channel: 'in_app';
    is_read: boolean;
    created_at: string;
  }>,
  apiRequest: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: typeof mocks) => unknown) => selector ? selector(mocks) : mocks,
}));

describe('NotificationsPage', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    mocks.language = 'fa';
    mocks.notifications = [];
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path === '/admin/events') {
        return Promise.resolve({
          events: [],
          recipients: [],
          groups: [],
          channels: { email_ready: true, sms_ready: true },
        });
      }
      if (path.startsWith('/admin/events/history')) {
        return Promise.resolve({ data: [], meta: { last_page: 1, total: 0 } });
      }

      if (path.startsWith('/notifications/')) return Promise.resolve({});
      return Promise.resolve({ data: mocks.notifications, meta: { last_page: 2, total: mocks.notifications.length } });
    });
  });

  it('places custom message sending in its own notification-center tab', async () => {
    render(<NotificationsPage />);

    const customTab = await screen.findByRole('tab', { name: 'ارسال پیام سفارشی' });
    fireEvent.click(customTab);

    expect(await screen.findByRole('heading', { name: 'ارسال پیام سفارشی' })).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith('/admin/events');
  });

  it('localizes notification tabs and the mark-as-read action in English', async () => {
    mocks.language = 'en';
    mocks.notifications = [
      {
        id: 8,
        user_id: 1,
        title_fa: 'اعلان فارسی',
        title_en: 'English notification',
        body_fa: 'متن فارسی',
        body_en: 'English notification body',
        channel: 'in_app',
        is_read: false,
        created_at: '2026-01-01T00:00:00Z',
      },
      {
        id: 9,
        user_id: 1,
        title_fa: 'اعلان خوانده‌شده',
        title_en: 'Read notification',
        body_fa: 'متن اعلان خوانده‌شده',
        body_en: 'Read notification body',
        channel: 'in_app',
        is_read: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    ];

    const { container } = render(<NotificationsPage />);

    expect(await screen.findByRole('heading', { name: 'Notification center' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Panel notifications' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Send custom message' })).toBeTruthy();
    expect((await screen.findAllByText('English notification')).length).toBeGreaterThan(0);
    const markAsReadButton = screen.getAllByRole('button', { name: 'Mark as read' })[0];
    expect(markAsReadButton.textContent).toBe('');
    expect(screen.getAllByRole('img', { name: 'Notification read' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Mark as read')).toBeNull();
    expect(screen.getAllByRole('table', { name: 'Notification list' }).length).toBeGreaterThan(0);
    expect(container.querySelector('article')).toBeTruthy();

    fireEvent.click(markAsReadButton);
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith('/notifications/8/read', { method: 'POST' }));
  });

  it('paginates server results and supports bulk deletion and clearing the inbox', async () => {
    mocks.language = 'en';
    mocks.notifications = [{
      id: 21,
      user_id: 1,
      title_fa: 'اعلان اول',
      title_en: 'First notification',
      body_fa: 'متن اول',
      body_en: 'First body',
      channel: 'in_app',
      is_read: false,
      created_at: '2026-01-01T00:00:00Z',
    }];
    const { container } = render(<NotificationsPage />);

    expect((await screen.findAllByRole('table', { name: 'Notification list' })).length).toBeGreaterThan(0);
    expect(container.querySelector('article')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '2' })[0]);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/admin/notifications?page=2&per_page=10'));
    expect(screen.getAllByRole('button', { name: 'Next page' }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select notifications on this page' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected' }));
    const deleteDialog = await screen.findByRole('dialog', { name: 'Confirm action' });
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'Remove selected' }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/notifications/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids: [21] }),
    }));
    expect(mocks.addToast).toHaveBeenCalledWith('success', 'Selected notifications removed.');

    fireEvent.click(screen.getAllByRole('button', { name: 'Clear inbox' })[0]);
    const clearDialog = await screen.findByRole('dialog', { name: 'Confirm action' });
    fireEvent.click(within(clearDialog).getByRole('button', { name: 'Clear inbox' }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/notifications', { method: 'DELETE' }));
    expect(mocks.addToast).toHaveBeenCalledWith('success', 'Your notification inbox has been cleared.');
  });
});
