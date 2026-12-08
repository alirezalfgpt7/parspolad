import { fireEvent, render, screen } from '@testing-library/react';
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

      if (path.startsWith('/notifications/')) return Promise.resolve({});
      return Promise.resolve({ data: mocks.notifications, meta: { last_page: 1 } });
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
    mocks.notifications = [{
      id: 8,
      user_id: 1,
      title_fa: 'اعلان فارسی',
      title_en: 'English notification',
      body_fa: 'متن فارسی',
      body_en: 'English notification body',
      channel: 'in_app',
      is_read: false,
      created_at: '2026-01-01T00:00:00Z',
    }];

    render(<NotificationsPage />);

    expect(await screen.findByRole('heading', { name: 'Notification center' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Panel notifications' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Send custom message' })).toBeTruthy();
    expect(await screen.findByText('English notification')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mark as read' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    await screen.findByText('English notification body');
    expect(mocks.apiRequest).toHaveBeenCalledWith('/notifications/8/read', { method: 'POST' });
  });
});
