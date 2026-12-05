import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { DashboardPage } from './DashboardPage.tsx';

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn(),
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.removeItem('ppa:admin-dashboard-widgets');
    vi.mocked(apiRequest).mockImplementation((path) => {
      if (path === '/admin/dashboard') {
        return Promise.resolve({
          stats: {
            projects_count: 7,
            contracts_count: 5,
            licenses_count: 3,
            products_count: 8,
            machinery_count: 6,
            articles_count: 9,
            faqs_count: 4,
            albums_count: 2,
            services_count: 3,
            pages_count: 12,
            departments_count: 5,
            team_members_count: 10,
            partners_count: 7,
            new_messages_count: 2,
            users_count: 4,
          },
          charts: { byCategory: [], byStatus: [] },
          recent_messages: [],
          recent_logs: [],
          notifications: [],
        });
      }

      return Promise.resolve({
        daily: [],
        monthly: [],
        range: { from: '2026-12-01', to: '2026-12-04', total: 0, daily: [] },
      });
    });
  });

  it('lets admins choose and persist visible dashboard widgets', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await screen.findByText('داشبورد مدیریت');
    fireEvent.click(screen.getByRole('button', { name: 'تنظیم ویجت‌ها' }));
    const logsOption = screen.getByRole<HTMLInputElement>('checkbox', { name: 'لاگ‌های اخیر سیستم' });
    expect(logsOption.checked).toBe(true);

    fireEvent.click(logsOption);

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('ppa:admin-dashboard-widgets') || '{}').recent_logs).toBe(false);
    });
    fireEvent.click(screen.getByRole('button', { name: 'انجام شد' }));

    expect(screen.queryByText('لاگ‌های اخیر سیستم')).toBeNull();
  });
});
