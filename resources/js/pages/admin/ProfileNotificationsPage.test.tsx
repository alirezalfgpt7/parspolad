import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { NotificationsPage } from './ProfileNotificationsPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  user: { permissions: ['notifications.view', 'settings.manage'] },
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn((path: string) => {
    if (path === '/admin/events') {
      return Promise.resolve({
        events: [],
        recipients: [],
        groups: [],
        channels: { email_ready: true, sms_ready: true },
      });
    }

    return Promise.resolve({ data: [], meta: { last_page: 1 } });
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: typeof mocks) => unknown) => selector(mocks),
}));

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('places custom message sending in its own notification-center tab', async () => {
    render(<NotificationsPage />);

    const customTab = await screen.findByRole('tab', { name: 'ارسال پیام سفارشی' });
    fireEvent.click(customTab);

    expect(await screen.findByRole('heading', { name: 'ارسال پیام سفارشی' })).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith('/admin/events');
  });
});
