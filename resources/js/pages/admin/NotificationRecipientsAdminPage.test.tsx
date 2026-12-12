import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
    fireEvent.click(await screen.findByRole('button', { name: /افزودن مخاطب/ }));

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

  it('renders the email and phone directory as mobile record cards', async () => {
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/notification-recipients?')) {
        return Promise.resolve({
          data: [{
            id: 11,
            name: 'واحد فروش',
            email: 'sales@example.test',
            phone: '02112345678',
            group_id: 2,
            group: { id: 2, name_fa: 'فروش', name_en: 'Sales' },
            is_active: true,
          }],
          meta: { last_page: 1 },
          groups: [{ id: 2, name_fa: 'فروش', name_en: 'Sales' }],
        });
      }
      return Promise.resolve({});
    });

    render(<NotificationRecipientsAdminPage />);

    const card = await screen.findByRole('article');
    expect(card.textContent).toContain('واحد فروش');
    expect(card.textContent).toContain('sales@example.test');
    expect(card.textContent).toContain('02112345678');
    expect(card.textContent).toContain('فروش');
    expect(within(card).getByRole('button', { name: 'ویرایش واحد فروش' })).toBeTruthy();
  });
});
