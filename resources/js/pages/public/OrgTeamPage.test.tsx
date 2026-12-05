import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrgTeamPage } from './OrgTeamPage.tsx';

const { apiRequestMock } = vi.hoisted(() => ({ apiRequestMock: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: apiRequestMock }));
vi.mock('../../store/useAppStore.ts', () => ({ useAppStore: () => 'fa' }));
vi.mock('../../components/common/CmsPageIntro.tsx', () => ({ CmsPageIntro: () => null }));
vi.mock('../../components/effects/index.ts', () => ({
  ProfileCardEffect: ({ name }: { name: string }) => <div data-testid="profile-card">{name}</div>,
  SlidingProfileCardEffect: ({ name }: { name: string }) => <div data-testid="sliding-profile-card">{name}</div>,
}));

describe('OrgTeamPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('displays the relocated management and team profiles and links back to the chart', async () => {
    apiRequestMock.mockResolvedValue({
      data: {
        departments: [
          {
            id: 1,
            parent_id: null,
            name_fa: 'هیئت مدیره',
            name_en: 'Board',
            head_name_fa: 'هیئت مدیره',
            head_name_en: 'Board',
            head_title_fa: 'مرجع جمعی',
            head_title_en: 'Board',
            color: '#b91c1c',
            member_count: 1,
            sort_order: 0,
          },
          {
            id: 2,
            parent_id: 1,
            name_fa: 'مهندسی',
            name_en: 'Engineering',
            head_name_fa: 'علی رضایی',
            head_name_en: 'Ali Rezaei',
            head_title_fa: 'مدیر مهندسی',
            head_title_en: 'Engineering Manager',
            color: '#2563eb',
            member_count: 1,
            sort_order: 1,
          },
        ],
        team: [
          {
            id: 10,
            department_id: 2,
            name_fa: 'سارا محمدی',
            name_en: 'Sara Mohammadi',
            role_fa: 'کارشناس کنترل کیفیت',
            role_en: 'Quality Specialist',
            experience_years: 5,
            sort_order: 1,
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <OrgTeamPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('علی رضایی')).not.toBeNull();
    expect(screen.getByText('سارا محمدی')).not.toBeNull();
    expect(screen.getAllByTestId('sliding-profile-card')).toHaveLength(2);
    expect(screen.queryByTestId('profile-card')).toBeNull();
    expect(screen.getByRole('link', { name: /بازگشت به ساختار سازمانی/ }).getAttribute('href')).toBe('/org-chart');
  });

  it('shows four management and team cards per page', async () => {
    const departments = [
      {
        id: 1,
        parent_id: null,
        name_fa: 'هیئت مدیره',
        name_en: 'Board',
        head_name_fa: 'هیئت مدیره',
        head_name_en: 'Board',
        head_title_fa: 'مرجع جمعی',
        head_title_en: 'Board',
        color: '#b91c1c',
        member_count: 1,
        sort_order: 0,
      },
      {
        id: 2,
        source_key: 'source-chart-ceo',
        parent_id: 1,
        name_fa: 'مدیریت عامل',
        name_en: 'Executive management',
        head_name_fa: 'مدیرعامل',
        head_name_en: 'CEO',
        head_title_fa: 'مدیرعامل',
        head_title_en: 'CEO',
        color: '#b91c1c',
        member_count: 5,
        sort_order: 1,
      },
      ...Array.from({ length: 5 }, (_, index) => ({
        id: index + 3,
        source_key: `source-chart-unit-${index + 1}`,
        parent_id: 2,
        name_fa: `واحد ${index + 1}`,
        name_en: `Unit ${index + 1}`,
        head_name_fa: `مدیر ${index + 1}`,
        head_name_en: `Manager ${index + 1}`,
        head_title_fa: 'مدیر واحد',
        head_title_en: 'Unit Manager',
        color: '#2563eb',
        member_count: 1,
        sort_order: index,
      })),
      {
        id: 8,
        parent_id: 2,
        chart_position: 'ceo_assistant',
        name_fa: 'دستیار مدیرعامل',
        name_en: 'CEO Assistant',
        head_name_fa: 'مدیر دستیار',
        head_name_en: 'Assistant Manager',
        head_title_fa: 'دستیار مدیرعامل',
        head_title_en: 'CEO Assistant',
        color: '#2563eb',
        member_count: 0,
        sort_order: 10,
      },
    ];
    const team = Array.from({ length: 5 }, (_, index) => ({
      id: index + 10,
      department_id: 3,
      name_fa: `کارمند ${index + 1}`,
      name_en: `Employee ${index + 1}`,
      role_fa: 'کارشناس',
      role_en: 'Specialist',
      experience_years: 1,
      sort_order: index,
    }));
    apiRequestMock.mockResolvedValue({ data: { departments, team } });

    render(
      <MemoryRouter>
        <OrgTeamPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('مدیر 1')).not.toBeNull();
    expect(screen.getByText('مدیر 4')).not.toBeNull();
    expect(screen.queryByText('مدیر 5')).toBeNull();
    expect(screen.queryByText('مدیر دستیار')).toBeNull();
    expect(screen.getByText('کارمند 4')).not.toBeNull();
    expect(screen.queryByText('کارمند 5')).toBeNull();

    const pageButtons = screen.getAllByRole('button', { name: 'صفحه بعد' });
    expect(pageButtons).toHaveLength(2);
    fireEvent.click(pageButtons[0]);
    expect(await screen.findByText('مدیر 5')).not.toBeNull();
    expect(screen.queryByText('کارمند 5')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'صفحه بعد' })[1]);
    expect(await screen.findByText('کارمند 5')).not.toBeNull();
  });

  it('keeps team profiles visible after their department assignment is removed', async () => {
    apiRequestMock.mockResolvedValue({
      data: {
        departments: [],
        team: [{
          id: 21,
          department_id: null,
          name_fa: 'کارمند بدون واحد',
          name_en: 'Unassigned Employee',
          role_fa: 'کارشناس',
          role_en: 'Specialist',
          experience_years: 2,
          sort_order: 0,
        }],
      },
    });

    render(
      <MemoryRouter>
        <OrgTeamPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('کارمند بدون واحد')).not.toBeNull();
    expect(screen.getByTestId('sliding-profile-card')).not.toBeNull();
  });
});
