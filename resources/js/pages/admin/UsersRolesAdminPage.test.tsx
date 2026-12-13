import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { UsersRolesAdminPage } from './UsersRolesAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn((path: string) => {
    if (path.startsWith('/admin/users?')) {
      return Promise.resolve({
        users: [{
          id: 2,
          name: 'کاربر آزمایشی',
          email: 'user@example.test',
          phone: '09120000000',
          avatar: '',
          role: 'operator',
          permissions: [],
          two_factor_enabled: false,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        }],
        users_meta: { last_page: 1, total: 1 },
        roles: [{
          id: 1,
          name: 'operator',
          label_fa: 'اپراتور',
          label_en: 'Operator',
          permissions: [],
          users_count: 0,
        }],
        permissions: ['analytics.view', 'projects.view'],
      });
    }

    return Promise.resolve({});
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({
    addToast: mocks.addToast,
    language: 'fa',
    user: { role: 'super-admin' },
  }),
}));

describe('UsersRolesAdminPage', () => {
  afterEach(cleanup);

  it('searches individual permissions by their Persian label or identifier', async () => {
    render(<UsersRolesAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'نقش‌ها و دسترسی‌ها' }));
    await screen.findByText('مشاهدهٔ آمار و تحلیل‌ها');
    expect(screen.getByText('مشاهدهٔ پروژه‌ها')).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'جست‌وجوی دسترسی‌ها' }), {
      target: { value: 'پروژه‌ها' },
    });

    expect(screen.getByText('مشاهدهٔ پروژه‌ها')).toBeTruthy();
    expect(screen.queryByText('مشاهدهٔ آمار و تحلیل‌ها')).toBeNull();
  });

  it('shows users and role permissions in two tabs with mobile user cards', async () => {
    render(<UsersRolesAdminPage />);

    const tabs = await screen.findAllByRole('tab');
    expect(tabs).toHaveLength(2);
    const userCard = await screen.findByRole('article');
    expect(within(userCard).getByText('کاربر آزمایشی')).toBeTruthy();
    expect(within(userCard).getByText('اپراتور')).toBeTruthy();
    expect(within(userCard).getByText('user@example.test')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'نقش‌ها و دسترسی‌ها' }));
    expect(await screen.findByText(/ماتریس نقش‌ها و دسترسی‌ها/)).toBeTruthy();
  });

  it('confirms user deletion in the in-app dialog before submitting', async () => {
    render(<UsersRolesAdminPage />);
    const deleteButtons = await screen.findAllByRole('button', { name: 'حذف کاربر کاربر آزمایشی' });
    vi.mocked(apiRequest).mockClear();

    fireEvent.click(deleteButtons[0]);
    const dialog = await screen.findByRole('dialog', { name: 'تایید عملیات' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'انصراف' }));
    expect(apiRequest).not.toHaveBeenCalledWith('/admin/users/2', { method: 'DELETE' });

    fireEvent.click(deleteButtons[0]);
    const reopenedDialog = await screen.findByRole('dialog', { name: 'تایید عملیات' });
    fireEvent.click(within(reopenedDialog).getByRole('button', { name: 'حذف کاربر' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/users/2', { method: 'DELETE' });
    });
  });
});
