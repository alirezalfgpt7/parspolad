import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { CustomNotificationPanel } from './CustomNotificationPanel.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  language: 'en',
  apiRequest: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: typeof mocks) => unknown) => selector ? selector(mocks) : mocks,
}));

describe('CustomNotificationPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path === '/admin/events') {
        return Promise.resolve({
          recipients: [
            {
              id: 1,
              name: 'Alice Example',
              email: 'alice@example.invalid',
              phone: '+12025550100',
              group: { id: 1, name_fa: 'پشتیبانی', name_en: 'Support' },
              is_active: true,
            },
            {
              id: 2,
              name: 'Bob Example',
              email: 'bob@example.invalid',
              phone: '+12025550101',
              group: { id: 2, name_fa: 'مدیریت', name_en: 'Management' },
              is_active: true,
            },
            {
              id: 3,
              name: 'Inactive Example',
              email: 'inactive@example.invalid',
              phone: '+12025550102',
              group: null,
              is_active: false,
            },
          ],
          channels: { email_ready: true, sms_ready: true },
        });
      }
      if (path.startsWith('/admin/events/history')) {
        if (path.endsWith('/requeue') || path.endsWith('/bulk-requeue')) {
          return Promise.resolve({ queued: 1 });
        }
        return Promise.resolve({
          data: [{
            id: 1,
            channel: 'email',
            subject: 'Previous notice',
            body: 'A previously queued notification',
            recipient_names: ['Alice Example'],
            recipient_ids: [1],
            recipient_count: 1,
            status: 'queued',
            is_sample: false,
            created_at: '2026-01-01T00:00:00Z',
          }],
          meta: { last_page: 1, total: 1 },
        });
      }

      return Promise.resolve({ queued: 1 });
    });
  });

  it('opens the compose modal, searches and selects recipients, then queues the message', async () => {
    render(<CustomNotificationPanel />);

    expect((await screen.findAllByText('Previous notice')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('table', { name: 'Custom message history' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Sample')).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Compose message' }));
    expect(screen.getByRole('dialog', { name: 'Send a custom message' })).toBeTruthy();

    const search = screen.getByRole('searchbox', { name: 'Search recipients' });
    fireEvent.change(search, { target: { value: 'bob' } });
    const bobCheckbox = screen.getByRole('checkbox', { name: 'Select recipient: Bob Example' });
    fireEvent.click(bobCheckbox);

    fireEvent.change(screen.getByLabelText('Email subject'), { target: { value: 'A subject' } });
    fireEvent.change(screen.getByLabelText('Message body'), { target: { value: 'A custom message' } });
    fireEvent.click(screen.getByRole('button', { name: 'Queue message' }));

    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/admin/events/send', {
      method: 'POST',
      body: JSON.stringify({
        recipient_ids: [2],
        channel: 'email',
        subject: 'A subject',
        body: 'A custom message',
      }),
    }));
    expect(mocks.addToast).toHaveBeenCalledWith('success', '1 messages queued for delivery.');
    expect(apiRequest).toHaveBeenCalledWith('/admin/events/history?page=1&per_page=10');
    expect(screen.queryByRole('dialog', { name: 'Send a custom message' })).toBeNull();

    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select records on this page' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Queue selected again' }));
    const requeueDialog = await screen.findByRole('dialog', { name: 'Confirm action' });
    fireEvent.click(within(requeueDialog).getByRole('button', { name: 'Queue again' }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/admin/events/history/bulk-requeue', {
      method: 'POST',
      body: JSON.stringify({ ids: [1] }),
    }));
    expect(mocks.addToast).toHaveBeenCalledWith('success', '1 messages queued again.');

    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select records on this page' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected' }));
    const deleteDialog = await screen.findByRole('dialog', { name: 'Confirm action' });
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'Delete selected' }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/admin/events/history/bulk-delete', {
      method: 'DELETE',
      body: JSON.stringify({ ids: [1] }),
    }));
  });
});
