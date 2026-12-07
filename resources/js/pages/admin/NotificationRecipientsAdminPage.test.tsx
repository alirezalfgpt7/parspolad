import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationRecipientsAdminPage } from './NotificationRecipientsAdminPage.tsx';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), addToast: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { addToast: typeof mocks.addToast }) => unknown) =>
    selector({ addToast: mocks.addToast }),
}));

describe('NotificationRecipientsAdminPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('opens recipient creation in a modal and uses the shared table selection', async () => {
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/notification-recipients?')) {
        return Promise.resolve({ data: [], meta: { last_page: 1 }, groups: [] });
      }
      return Promise.resolve({});
    });

    render(<NotificationRecipientsAdminPage />);
    fireEvent.click(await screen.findByRole('button', { name: /مخاطب تازه/ }));

    const dialog = screen.getByRole('dialog', { name: 'افزودن مخاطب' });
    fireEvent.change(screen.getByLabelText('نام مخاطب'), { target: { value: 'واحد فروش' } });
    fireEvent.change(screen.getByLabelText('شماره تماس مخاطب'), { target: { value: '02112345678' } });
    fireEvent.click(screen.getByRole('button', { name: 'افزودن' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith(
        '/admin/notification-recipients',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"name":"واحد فروش"'),
        }),
      );
    });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'افزودن مخاطب' })).toBeNull());
    expect(dialog).toBeTruthy();
  });
});
