import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Department, TeamMember } from '../../types/index.ts';
import { OrganizationAdminPage } from './OrganizationAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  apiRequest: vi.fn(),
  language: 'fa' as 'fa' | 'en',
}));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { addToast: typeof mocks.addToast; language: 'fa' | 'en' }) => unknown) =>
    selector({ addToast: mocks.addToast, language: mocks.language }),
}));
vi.mock('../../components/ui/FileUploader.tsx', () => ({ FileUploader: () => null }));
vi.mock('../../components/ui/SearchableSelect.tsx', () => ({ SearchableSelect: () => null }));

const departments: Department[] = [
  {
    id: 1,
    parent_id: null,
    name_fa: 'مهندسی',
    name_en: 'Engineering',
    head_name_fa: 'مدیر مهندسی',
    head_name_en: 'Engineering Manager',
    head_title_fa: 'مدیر',
    head_title_en: 'Manager',
    color: '#123456',
    member_count: 2,
    sort_order: 10,
  },
  {
    id: 2,
    parent_id: null,
    name_fa: 'مالی',
    name_en: 'Finance',
    head_member_id: 10,
    head_name_fa: 'مدیر مالی',
    head_name_en: 'Finance Manager',
    head_title_fa: 'مدیر',
    head_title_en: 'Manager',
    color: '#654321',
    member_count: 2,
    sort_order: 20,
  },
];

const team: TeamMember[] = [
  {
    id: 10,
    department_id: 2,
    name_fa: 'سارا محمدی',
    name_en: 'Sara Mohammadi',
    role_fa: 'حسابدار',
    role_en: 'Accountant',
    experience_years: 5,
    sort_order: 10,
  },
  {
    id: 11,
    department_id: 2,
    name_fa: 'علی رضایی',
    name_en: 'Ali Rezaei',
    role_fa: 'کارشناس مالی',
    role_en: 'Finance Specialist',
    experience_years: 3,
    sort_order: 20,
  },
  {
    id: 12,
    department_id: 1,
    name_fa: 'مریم احمدی',
    name_en: 'Maryam Ahmadi',
    role_fa: 'مهندس',
    role_en: 'Engineer',
    experience_years: 4,
    sort_order: 30,
  },
];

describe('OrganizationAdminPage', () => {
  beforeEach(() => {
    mocks.language = 'fa';
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/departments')) return Promise.resolve({ data: departments });
      if (path.startsWith('/admin/team?')) return Promise.resolve({ data: team });
      return Promise.resolve({ data: {} });
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('creates a CEO assistant position as a direct child of executive management', async () => {
    const orgDepartments: Department[] = [
      ...departments,
      {
        id: 3,
        source_key: 'source-chart-ceo',
        parent_id: null,
        name_fa: 'مدیریت عامل',
        name_en: 'Executive management',
        head_name_fa: 'مدیرعامل',
        head_name_en: 'CEO',
        head_title_fa: 'مدیرعامل',
        head_title_en: 'CEO',
        color: '#b91c1c',
        member_count: 0,
        sort_order: 30,
      },
    ];
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/departments')) return Promise.resolve({ data: orgDepartments });
      if (path.startsWith('/admin/team?')) return Promise.resolve({ data: team });
      return Promise.resolve({ data: {} });
    });

    render(<OrganizationAdminPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'افزودن واحد سازمانی' }));
    const dialog = await screen.findByRole('dialog', { name: 'افزودن واحد سازمانی' });
    fireEvent.change(within(dialog).getByLabelText('نام واحد (فارسی)'), {
      target: { value: 'دستیار مدیرعامل - پشتیبانی' },
    });
    fireEvent.change(within(dialog).getByLabelText('نام واحد (انگلیسی)'), {
      target: { value: 'CEO Support Assistant' },
    });
    fireEvent.click(within(dialog).getByRole('tab', { name: 'ساختار و نمایش' }));
    fireEvent.change(within(dialog).getByLabelText('نوع جایگاه در نمودار'), {
      target: { value: 'ceo_assistant' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'ذخیره واحد سازمانی' }));

    await waitFor(() => {
      const createCall = mocks.apiRequest.mock.calls.find(
        ([path, options]) => path === '/admin/departments' && options?.method === 'POST',
      );
      expect(createCall).toBeDefined();
      expect(JSON.parse(createCall?.[1]?.body as string)).toMatchObject({
        chart_position: 'ceo_assistant',
        parent_id: 3,
        head_title_fa: 'دستیار مدیرعامل',
        head_title_en: 'CEO Assistant',
      });
    });
  });

  it('assigns selected existing people to a department without creating new team records', async () => {
    render(<OrganizationAdminPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'انتصاب افراد به مهندسی' }));
    const dialog = await screen.findByRole('dialog', { name: 'انتصاب افراد به مهندسی' });
    const saraCheckbox = within(dialog).getByRole('checkbox', { name: /سارا محمدی/ });
    const aliCheckbox = within(dialog).getByRole('checkbox', { name: /علی رضایی/ });
    const maryamCheckbox = within(dialog).getByRole('checkbox', { name: /مریم احمدی/ });

    expect((maryamCheckbox as HTMLInputElement).checked).toBe(true);
    expect(maryamCheckbox.hasAttribute('disabled')).toBe(false);
    fireEvent.click(saraCheckbox);
    fireEvent.click(aliCheckbox);
    expect(within(dialog).getByText(/تغییر انتساب مدیر/)).not.toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'ذخیره انتساب‌ها' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/team/10', {
        method: 'PUT',
        body: JSON.stringify({ department_id: 1 }),
      });
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/team/11', {
        method: 'PUT',
        body: JSON.stringify({ department_id: 1 }),
      });
    });
    expect(mocks.apiRequest).not.toHaveBeenCalledWith('/admin/team', expect.anything());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(mocks.addToast).toHaveBeenCalledWith('success', '2 نفر به واحد منتسب شدند');
  });

  it('shows managers and staff in a separate tab and keeps mobile cards within the tab panel', async () => {
    const { container } = render(<OrganizationAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: /مدیران و کارکنان/ }));
    expect(screen.getByText('سارا محمدی')).toBeTruthy();

    const teamSection = screen.getByText(/مدیران و کارکنان \(/).closest('section');
    expect(teamSection?.className).toContain('min-w-0');
    expect(teamSection?.className).toContain('overflow-hidden');
    const memberCard = screen.getByText('سارا محمدی').closest('article');
    expect(memberCard?.className).toContain('w-full');
    expect(container.querySelector('.modern-tab[aria-selected="true"]')?.textContent).toContain('مدیران و کارکنان');
  });

  it('shows English department and member data when English is active', async () => {
    mocks.language = 'en';
    render(<OrganizationAdminPage />);
    expect(await screen.findByText('Engineering')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Managers & employees/ }));
    expect(screen.getByText('Sara Mohammadi')).toBeTruthy();
    expect(screen.getByText('Accountant')).toBeTruthy();
  });

  it('lets admins edit the manager title shown on a department card', async () => {
    const boardDepartment: Department = {
      id: 7,
      source_key: 'source-chart-board',
      parent_id: null,
      name_fa: 'هیئت مدیره',
      name_en: 'Board of Directors',
      head_name_fa: 'هیئت مدیره',
      head_name_en: 'Board of Directors',
      head_title_fa: 'مرجع جمعی سازمان',
      head_title_en: 'Governing body',
      color: '#B91C1C',
      member_count: 1,
      sort_order: 0,
    };
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path.startsWith('/admin/departments')) return Promise.resolve({ data: [boardDepartment] });
      if (path.startsWith('/admin/team?')) return Promise.resolve({ data: [] });
      return Promise.resolve({ data: {} });
    });

    render(<OrganizationAdminPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'ویرایش هیئت مدیره' }));
    const dialog = await screen.findByRole('dialog', { name: 'ویرایش واحد سازمانی' });
    fireEvent.click(within(dialog).getByRole('tab', { name: 'مدیر واحد' }));

    const titleInput = within(dialog).getByLabelText('عنوان مسئول (فارسی)') as HTMLInputElement;
    expect(titleInput.value).toBe('مرجع جمعی سازمان');
    fireEvent.change(titleInput, { target: { value: 'هیئت مدیره' } });
    fireEvent.change(within(dialog).getByLabelText('عنوان مسئول (انگلیسی)'), {
      target: { value: 'Board of Directors' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'ذخیره واحد سازمانی' }));

    await waitFor(() => {
      const updateCall = mocks.apiRequest.mock.calls.find(
        ([path, options]) => path === '/admin/departments/7' && options?.method === 'PUT',
      );
      expect(updateCall).toBeDefined();
      expect(JSON.parse(updateCall?.[1]?.body as string)).toMatchObject({
        head_title_fa: 'هیئت مدیره',
        head_title_en: 'Board of Directors',
      });
    });
  });

  it('removes a person from a department while preserving the employee record', async () => {
    render(<OrganizationAdminPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'انتصاب افراد به مهندسی' }));
    const dialog = await screen.findByRole('dialog', { name: 'انتصاب افراد به مهندسی' });
    const maryamCheckbox = within(dialog).getByRole('checkbox', { name: /مریم احمدی/ });

    expect((maryamCheckbox as HTMLInputElement).checked).toBe(true);
    fireEvent.click(maryamCheckbox);
    expect(within(dialog).getByText(/0 نفر در این ساختار خواهند بود · 1 تغییر برای ذخیره/)).not.toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'ذخیره انتساب‌ها' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/team/12', {
        method: 'PUT',
        body: JSON.stringify({ department_id: null }),
      });
    });
    expect(mocks.apiRequest).not.toHaveBeenCalledWith('/admin/team/12', { method: 'DELETE' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(mocks.addToast).toHaveBeenCalledWith(
      'success',
      '1 نفر از انتساب خارج شدند و در فهرست کارکنان باقی ماندند',
    );
  });
});
