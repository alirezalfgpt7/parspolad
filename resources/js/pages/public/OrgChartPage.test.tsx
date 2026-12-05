import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrgChartPage } from './OrgChartPage.tsx';

const { apiRequestMock } = vi.hoisted(() => ({ apiRequestMock: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: apiRequestMock }));
vi.mock('../../store/useAppStore.ts', () => ({ useAppStore: () => 'fa' }));
vi.mock('../../components/common/CmsPageIntro.tsx', () => ({ CmsPageIntro: () => null }));

const organization = {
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
      source_key: 'source-chart-engineering',
      parent_id: 2,
      name_fa: 'مهندسی',
      name_en: 'Engineering',
      head_name_fa: 'مدیر مهندسی',
      head_name_en: 'Engineering Manager',
      head_title_fa: 'مدیر واحد',
      head_title_en: 'Manager',
      color: '#2563eb',
      member_count: 2,
      sort_order: 20,
    },
    {
      id: 5,
      parent_id: 2,
      chart_position: 'ceo_assistant',
      name_fa: 'دستیار مدیرعامل - پشتیبانی',
      name_en: 'CEO Support Assistant',
      head_name_fa: 'تخصیص‌نیافته',
      head_name_en: 'Unassigned',
      head_title_fa: 'دستیار مدیرعامل',
      head_title_en: 'CEO Assistant',
      color: '#2563eb',
      member_count: 0,
      sort_order: 15,
    },
    {
      id: 4,
      parent_id: 3,
      name_fa: 'تضمین کیفیت',
      name_en: 'Quality Assurance',
      head_name_fa: 'سرپرست تضمین کیفیت',
      head_name_en: 'Quality Assurance Lead',
      head_title_fa: 'سرپرست',
      head_title_en: 'Supervisor',
      color: '#f97316',
      member_count: 2,
      sort_order: 5,
    },
  ],
  team: [
    {
      id: 19,
      department_id: 2,
      source_key: 'source-chart-ceo-office',
      name_fa: 'مسئول دفتر مدیرعامل',
      name_en: 'CEO Office Manager',
      role_fa: 'مسئول دفتر مدیرعامل',
      role_en: 'CEO Office Manager',
      avatar_url: '/office-manager.jpg',
      sort_order: 10,
    },
    {
      id: 20,
      department_id: 2,
      source_key: 'source-chart-management-representative',
      name_fa: 'نماینده مدیریت',
      name_en: 'Management Representative',
      role_fa: 'نماینده مدیریت',
      role_en: 'Management Representative',
      sort_order: 20,
    },
    {
      id: 21,
      department_id: 4,
      name_fa: 'سارا محمدی',
      name_en: 'Sara Mohammadi',
      role_fa: 'کارشناس ارشد کنترل کیفیت',
      role_en: 'Senior QA Engineer',
      experience_years: 8,
      email: 'qa@example.test',
      phone: '+98-21-5555',
      sort_order: 10,
    },
  ],
};

describe('OrgChartPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('renders the hierarchy and opens a department detail card with its team profiles', async () => {
    apiRequestMock.mockResolvedValue({ data: organization });

    render(
      <MemoryRouter>
        <OrgChartPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('button', { name: /جزئیات تضمین کیفیت/ })).not.toBeNull();
    const officeManagerCard = screen.getByRole('button', { name: /مسئول دفتر مدیرعامل/ });
    expect(officeManagerCard.querySelector('img')?.getAttribute('src')).toBe('/office-manager.jpg');
    const managementRepresentativeCard = screen.getByRole('button', { name: /نماینده مدیریت/ });
    expect(managementRepresentativeCard.querySelector('img')).toBeNull();
    expect(managementRepresentativeCard.querySelector('.org-chart-person-avatar')?.textContent?.trim()).not.toBe('');
    expect(within(managementRepresentativeCard).getByText('بدون انتصاب')).not.toBeNull();
    const engineeringCard = screen.getByRole('button', { name: /جزئیات مهندسی/ });
    const ceoCard = screen.getByRole('button', { name: /جزئیات مدیریت عامل/ });
    const ceoLayout = ceoCard.closest('.org-chart-ceo-layout');
    expect(ceoLayout).not.toBeNull();
    expect(officeManagerCard.closest('.org-chart-ceo-layout')).toBe(ceoLayout);
    expect(managementRepresentativeCard.closest('.org-chart-ceo-layout')).toBe(ceoLayout);
    expect(officeManagerCard.closest('.org-chart-ceo-assistants'))
      .not.toBe(managementRepresentativeCard.closest('.org-chart-ceo-assistants'));
    const structuralAssistantCard = screen.getByRole('button', { name: /جزئیات دستیار مدیرعامل - پشتیبانی/ });
    expect(structuralAssistantCard.closest('.org-chart-ceo-assistant-row')).not.toBeNull();
    expect(structuralAssistantCard.closest('.org-chart-ceo-layout')).toBe(ceoLayout);
    expect(ceoLayout?.querySelector('.org-chart-ceo-assistant-junction')).not.toBeNull();
    expect(engineeringCard.closest('.org-chart-level')).not.toBe(ceoCard.closest('.org-chart-level'));
    const boardCard = screen.getByRole('button', { name: /جزئیات هیئت مدیره/ });
    expect(boardCard.querySelector('.org-chart-person-name')).toBeNull();
    expect(screen.getByRole('link', { name: /مدیران و اعضای تیم/ }).getAttribute('href')).toBe('/org-team');

    fireEvent.click(screen.getByRole('button', { name: /جزئیات تضمین کیفیت/ }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('complementary', { name: 'تضمین کیفیت' })).not.toBeNull();
    expect(screen.getByRole('button', { name: /جزئیات تضمین کیفیت/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByText('سرپرست تضمین کیفیت').length).toBeGreaterThan(0);
    const details = within(screen.getByRole('complementary', { name: 'تضمین کیفیت' }));
    expect(details.getByText('سارا محمدی')).not.toBeNull();
    expect(details.getByText('qa@example.test')).not.toBeNull();
    expect(details.getByText('+98-21-5555')).not.toBeNull();

    const chartCards = document.querySelectorAll('.org-chart-person-card');
    expect(chartCards.length).toBeGreaterThan(0);
    chartCards.forEach((card) => {
      expect(card.querySelector('.org-chart-person-avatar')).not.toBeNull();
      expect(card.querySelector('.org-chart-person-role')).not.toBeNull();
      if (!card.isSameNode(boardCard)) {
        expect(card.querySelector('.org-chart-person-name')).not.toBeNull();
      }
    });

    fireEvent.click(screen.getByRole('button', { name: 'بستن جزئیات' }));
    await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
  });

  it('uses the assigned member ID to identify a department manager', async () => {
    apiRequestMock.mockResolvedValue({
      data: {
        ...organization,
        departments: organization.departments.map((department) => (
          department.id === 4
            ? {
              ...department,
              head_member_id: 21,
              head_name_fa: 'مدیر واحد',
              head_title_fa: 'سرپرست',
            }
            : department
        )),
        team: organization.team.map((member) => (
          member.id === 21
            ? {
              ...member,
              source_key: 'prior-key-person-quality',
              avatar_url: '/manager.jpg',
            }
            : member
        )),
      },
    });

    render(
      <MemoryRouter>
        <OrgChartPage />
      </MemoryRouter>,
    );

    const qaCard = await screen.findByRole('button', { name: /جزئیات تضمین کیفیت/ });
    expect(qaCard.querySelector('img')?.getAttribute('src')).toBe('/manager.jpg');
    fireEvent.click(qaCard);

    const details = screen.getByRole('complementary', { name: 'تضمین کیفیت' });
    expect(within(details).getByText('برای این واحد عضو دیگری ثبت نشده است.')).not.toBeNull();
  });

  it('moves the detail card from the chart top toward its bottom as the page scrolls', async () => {
    apiRequestMock.mockResolvedValue({ data: organization });

    const { container } = render(
      <MemoryRouter>
        <OrgChartPage />
      </MemoryRouter>,
    );

    await within(container).findByRole('button', { name: /جزئیات تضمین کیفیت/ });
    const chartContent = container.querySelector<HTMLDivElement>('.org-chart-content');
    if (!chartContent) throw new Error('Organization chart container is missing');

    const scrollPosition = { value: 0 };
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollPosition.value);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(768);
    vi.spyOn(chartContent, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 100 - scrollPosition.value, 1000, 1000),
    );
    Object.defineProperty(chartContent, 'offsetHeight', { configurable: true, value: 1000 });

    const qaButtons = within(chartContent).getAllByRole('button', { name: /جزئیات تضمین کیفیت/ });
    fireEvent.click(qaButtons[0]);
    const detailPanel = within(chartContent).getByRole('complementary', { name: 'تضمین کیفیت' });
    Object.defineProperty(detailPanel, 'offsetHeight', { configurable: true, value: 200 });

    fireEvent.scroll(window);
    expect(detailPanel.style.top).toBe('12px');

    scrollPosition.value = 348;
    fireEvent.scroll(window);
    expect(detailPanel.style.top).toBe('788px');
  });

  it('shows API errors instead of hiding them', async () => {
    apiRequestMock.mockRejectedValue(new Error('Organization data is unavailable'));

    render(
      <MemoryRouter>
        <OrgChartPage />
      </MemoryRouter>,
    );

    expect((await screen.findByRole('alert')).textContent).toContain('Organization data is unavailable');
  });
});
