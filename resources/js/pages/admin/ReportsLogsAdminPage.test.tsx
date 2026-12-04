import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportsLogsAdminPage } from './ReportsLogsAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiBlob: vi.fn(),
  apiRequest: vi.fn(() => Promise.resolve({ data: [], meta: { last_page: 1, total: 0 } })),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ addToast: mocks.addToast, user: { role: 'super_admin' } }),
}));

describe('ReportsLogsAdminPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps only log export and maintenance actions in the reports section', async () => {
    render(<ReportsLogsAdminPage />);

    expect(await screen.findByRole('heading', { name: 'لاگ فعالیت‌های سیستم' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'خروجی اکسل لاگ‌ها' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'پاک‌سازی لاگ‌های منقضی' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'ریست همه لاگ‌ها' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /پروژه‌ها|قراردادها/ })).toBeNull();
    expect(screen.queryByLabelText('بررسی فایل اکسل پروژه‌ها')).toBeNull();
  });
});
