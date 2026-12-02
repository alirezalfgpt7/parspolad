import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrgChartPage } from './OrgChartPage.tsx';

const { apiRequestMock } = vi.hoisted(() => ({ apiRequestMock: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: apiRequestMock }));
vi.mock('../../store/useAppStore.ts', () => ({ useAppStore: () => 'fa' }));
vi.mock('../../components/common/CmsPageIntro.tsx', () => ({ CmsPageIntro: () => null }));
vi.mock('../../components/effects/index.ts', () => ({
  ProfileCardEffect: ({ name }: { name: string }) => name,
  SlidingProfileCardEffect: ({ name }: { name: string }) => name,
}));

describe('OrgChartPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders source-chart units by level and lets visitors focus a unit', async () => {
    apiRequestMock.mockResolvedValue({
      data: {
        departments: [
          {
            id: 1,
            source_key: 'source-chart-board',
            parent_id: null,
            name_fa: 'هیئت مدیره',
            name_en: 'Board',
            head_name_fa: 'هیئت مدیره',
            head_name_en: 'Board',
            head_title_fa: 'مرجع جمعی',
            head_title_en: 'Governing body',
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
            head_title_fa: 'جایگاه مدیریتی',
            head_title_en: 'Management role',
            color: '#b91c1c',
            member_count: 2,
            sort_order: 10,
          },
          {
            id: 3,
            source_key: 'source-chart-production',
            parent_id: 2,
            name_fa: 'تولید',
            name_en: 'Production',
            head_name_fa: 'مهندس حمید موسوی',
            head_name_en: 'Production manager',
            head_title_fa: 'عنوان سمت',
            head_title_en: 'Role title',
            color: '#b91c1c',
            member_count: 1,
            sort_order: 20,
          },
          {
            id: 4,
            source_key: 'source-chart-finance',
            parent_id: 2,
            name_fa: 'امور مالی',
            name_en: 'Finance',
            head_name_fa: 'رئیس امور مالی',
            head_name_en: 'Head of finance',
            head_title_fa: 'عنوان سمت',
            head_title_en: 'Role title',
            color: '#b91c1c',
            member_count: 1,
            sort_order: 30,
          },
        ],
        team: [
          {
            id: 11,
            department_id: 3,
            name_fa: 'کارشناس تولید',
            name_en: 'Production specialist',
            role_fa: 'تولید',
            role_en: 'Production',
            sort_order: 1,
          },
          {
            id: 12,
            department_id: 4,
            name_fa: 'کارشناس مالی',
            name_en: 'Finance specialist',
            role_fa: 'امور مالی',
            role_en: 'Finance',
            sort_order: 1,
          },
          {
            id: 13,
            source_key: 'prior-key-person-ceo',
            department_id: 2,
            name_fa: 'پرویز آقایی',
            name_en: 'Parviz Aghaee',
            role_fa: 'مدیرعامل',
            role_en: 'Chief Executive Officer',
            sort_order: 10,
          },
        ],
      },
    });

    render(<OrgChartPage />);
    expect(await screen.findByText('کارشناس تولید')).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'هیئت مدیره' })).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'مدیریت عامل' })).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'مسئولان واحدهای سازمانی' })).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'مدیران و کارشناسان کلیدی شرکت' })).not.toBeNull();
    expect(screen.getByText('پرویز آقایی')).not.toBeNull();
    expect(screen.queryByText(/نام اشخاص برای برخی جایگاه‌ها/)).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: /امور مالی/ })[0]);
    expect(screen.getByText('کارشناس مالی')).not.toBeNull();
    expect(screen.queryByRole('heading', { name: 'تولید' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'نمایش همهٔ واحدها' }));
    expect(screen.getByRole('heading', { name: 'تولید' })).not.toBeNull();
  });

  it('renders nested sub-departments and admin-added team members with contact details', async () => {
    apiRequestMock.mockResolvedValue({
      data: {
        departments: [
          {
            id: 1,
            source_key: 'source-chart-board',
            parent_id: null,
            name_fa: 'هیئت مدیره',
            name_en: 'Board',
            head_name_fa: 'هیئت مدیره',
            head_name_en: 'Board',
            head_title_fa: 'مرجع جمعی',
            head_title_en: 'Governing body',
            color: '#b91c1c',
            member_count: 1,
            sort_order: 0,
          },
          {
            id: 2,
            source_key: 'source-chart-ceo',
            parent_id: 1,
            name_fa: 'مدیریت عامل',
            name_en: 'CEO',
            head_name_fa: 'مدیرعامل',
            head_name_en: 'CEO',
            head_title_fa: 'مدیریت',
            head_title_en: 'Executive',
            color: '#b91c1c',
            member_count: 1,
            sort_order: 10,
          },
          {
            id: 3,
            source_key: 'source-chart-engineering',
            parent_id: 2,
            name_fa: 'مهندسی',
            name_en: 'Engineering',
            head_name_fa: 'مدیر مهندسی',
            head_name_en: 'Engineering Manager',
            head_title_fa: 'مدیر واحد',
            head_title_en: 'Manager',
            color: '#b91c1c',
            member_count: 2,
            sort_order: 20,
          },
          {
            id: 4,
            source_key: null,
            parent_id: 3,
            name_fa: 'تضمین کیفیت',
            name_en: 'QA Subunit',
            head_name_fa: 'سرپرست QA',
            head_name_en: 'QA Lead',
            head_title_fa: 'سرپرست',
            head_title_en: 'Supervisor',
            color: '#2563eb',
            member_count: 3,
            sort_order: 5,
          },
        ],
        team: [
          {
            id: 21,
            source_key: null,
            department_id: 4,
            name_fa: 'سارا محمدی',
            name_en: 'Sara Mohammadi',
            role_fa: 'کارشناس ارشد کنترل کیفیت',
            role_en: 'Senior QA Engineer',
            experience_years: 8,
            email: 'qa@parspooladaghaei.ir',
            sort_order: 10,
          },
        ],
      },
    });

    render(<OrgChartPage />);
    expect(await screen.findByRole('heading', { name: 'تضمین کیفیت' })).not.toBeNull();
    expect(screen.getAllByText('سارا محمدی').length).toBeGreaterThanOrEqual(1);
  });
});
