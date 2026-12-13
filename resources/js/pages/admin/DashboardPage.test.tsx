import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { DashboardPage } from './DashboardPage.tsx';

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn(),
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    cleanup();
    useAppStore.setState({ language: 'fa' });
    localStorage.removeItem('ppa:admin-dashboard-widgets');
    localStorage.removeItem('ppa:admin-dashboard-widgets-v2');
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
          charts: {
            byCategory: [{
              name: 'دسته نفتی',
              name_fa: 'دسته نفتی',
              name_en: 'Oilfield',
              color: '#123456',
              count: 2,
            }],
            byStatus: [{
              name: 'تکمیل‌شده',
              name_fa: 'تکمیل‌شده',
              name_en: 'Completed',
              color: '#123456',
              count: 1,
            }],
          },
          recent_messages: [],
          recent_logs: [{
            id: 1,
            user_name: 'مدیر',
            user_name_en: 'Admin',
            user_email: 'admin@example.test',
            action: 'created Project: کار',
            action_key: 'created',
            subject_type: 'App\\Models\\Project',
            subject_label: 'کار',
            subject_label_en: 'Job',
            ip_address: '',
            created_at: '2026-12-01T10:00:00Z',
          }],
          notifications: [{
            id: 1,
            user_id: null,
            title_fa: 'اعلان تازه',
            title_en: 'New notification',
            body_fa: 'متن اعلان',
            body_en: 'Notification details',
            channel: 'in_app',
            is_read: false,
            created_at: '2026-12-01T10:00:00Z',
          }],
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
    expect(document.querySelector('[data-command-search-id="dashboard-card-analytics"]')?.textContent)
      .toBe('تعداد نمایش صفحه‌های عمومی');
    fireEvent.click(screen.getByRole('button', { name: 'تنظیم ویجت‌ها' }));
    const logsOption = screen.getByRole<HTMLInputElement>('checkbox', { name: 'لاگ‌های اخیر سیستم' });
    expect(logsOption.checked).toBe(true);

    fireEvent.click(logsOption);

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('ppa:admin-dashboard-widgets-v2') || '{}').recent_logs).toBe(false);
    });
    fireEvent.click(screen.getByRole('button', { name: 'انجام شد' }));

    expect(screen.queryByText('لاگ‌های اخیر سیستم')).toBeNull();
    expect(screen.getByRole('button', { name: 'جمع کردن تعداد نمایش صفحه‌های عمومی' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'جمع کردن تعداد پروژه‌ها به تفکیک دسته فنی' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'جمع کردن وضعیت فعلی پروژه‌ها' })).toBeTruthy();

  });

  it('shows content and organization cards when migrating old dashboard widget preferences', async () => {
    localStorage.setItem('ppa:admin-dashboard-widgets', JSON.stringify({
      summary: true,
      stat_projects: true,
      stat_articles: false,
      stat_pages: false,
      stat_departments: false,
      stat_partners: false,
    }));
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await screen.findByText('داشبورد مدیریت');

    expect(document.querySelector('[data-command-search-id="dashboard-card-stat_articles"]')?.textContent)
      .toBe('اخبار و مقالات');
    expect(document.querySelector('[data-command-search-id="dashboard-card-stat_pages"]')?.textContent)
      .toBe('صفحات سایت');
    expect(document.querySelector('[data-command-search-id="dashboard-card-stat_departments"]')?.textContent)
      .toBe('واحدهای سازمانی');
    expect(document.querySelector('[data-command-search-id="dashboard-card-stat_partners"]')?.textContent)
      .toBe('شرکای سازمان');
  });

  it('localizes dashboard widgets, charts, activity, and analytics controls in English', async () => {
    useAppStore.setState({ language: 'en' });
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await screen.findByText('Administration dashboard');
    expect(screen.getByText('Projects')).toBeTruthy();
    expect(screen.getByText('Oilfield')).toBeTruthy();
    expect(screen.getByText('2 projects')).toBeTruthy();
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('Recent system activity')).toBeTruthy();
    expect(screen.getByText('Created Project: Job')).toBeTruthy();
    expect(screen.getByText('New notification')).toBeTruthy();
    expect(screen.getByText('Notification details')).toBeTruthy();
    expect(screen.getByLabelText('From date').getAttribute('type')).toBe('date');

    fireEvent.click(screen.getByRole('button', { name: 'Dashboard widgets' }));
    expect(screen.getByRole('dialog', { name: 'Customize dashboard widgets' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    expect(screen.getByText('Page view analytics')).toBeTruthy();
  });
});
