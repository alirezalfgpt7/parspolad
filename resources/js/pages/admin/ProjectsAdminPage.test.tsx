import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { ProjectsAdminPage } from './ProjectsAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  fetchBootstrap: vi.fn(),
  language: 'fa',
}));

const category = {
  id: 42,
  slug: 'cat-test',
  name_fa: 'دسته آزمایشی',
  name_en: 'Test category',
  icon: 'Layers',
  color: '#123456',
  description_fa: null,
};

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path,
  apiRequest: vi.fn((path: string) => {
    if (path.startsWith('/admin/projects?')) {
      return Promise.resolve({
        data: [{
          id: 7,
          slug: 'wellhead-project',
          title_fa: 'پروژه سرچاهی',
          title_en: 'Wellhead project',
          category_id: category.id,
          category,
          client_name_fa: 'کارفرما',
          client_name_en: 'Sample client',
          contract_number: 'PPA-1404-01',
          year: 1404,
          status: 'in_progress',
          cover_image: '/cover.jpg',
        }],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      });
    }

    if (path.startsWith('/admin/categories?')) {
      return Promise.resolve({
        data: [category],
        meta: { current_page: 1, last_page: 1, per_page: 8, total: 1 },
      });
    }

    if (path === '/admin/projects/7') {
      return Promise.resolve({
        data: {
          id: 7,
          slug: 'wellhead-project',
          title_fa: 'پروژه سرچاهی',
          title_en: 'Wellhead project',
          category_id: category.id,
          category,
          client_name_fa: 'کارفرما',
          client_name_en: 'Sample client',
          contract_number: 'PPA-1404-01',
          contract_type_fa: 'ساخت',
          contract_type_en: 'Manufacturing',
          location_fa: 'اهواز',
          location_en: 'Ahvaz',
          year: 1404,
          status: 'in_progress',
          summary_fa: 'خلاصه پروژه',
          summary_en: 'Project summary',
          description_fa: 'شرح پروژه',
          description_en: 'Project description',
          cover_image: '/cover.jpg',
          images: [],
          videos: [],
          documents: [],
          is_featured: false,
        },
      });
    }

    return Promise.resolve({});
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => mocks,
}));

describe('ProjectsAdminPage', () => {
  afterEach(() => {
    cleanup();
    mocks.language = 'fa';
  });

  it('shows project categories and searches with a selectable server page size', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    expect(screen.getByRole('heading', { name: 'مدیریت پروژه‌ها' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'دسته فنی' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'تصویر پروژه' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'عنوان پروژه' })).toBeTruthy();
    const projectCells = within(screen.getAllByRole('row')[1]).getAllByRole('cell');
    expect(within(projectCells[1]).getByRole('img')).toBeTruthy();
    expect(within(projectCells[2]).queryByRole('img')).toBeNull();
    const projectCard = screen.getByRole('article');
    expect(within(projectCard).getByText('پروژه سرچاهی')).toBeTruthy();
    expect(within(projectCard).getByText('کارفرما', { selector: 'dd' })).toBeTruthy();
    expect(within(projectCard).getByText('PPA-1404-01')).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith(
      expect.stringContaining('per_page=10'),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'تعداد ردیف در هر صفحه' }));
    fireEvent.click(screen.getByRole('option', { name: '20' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('per_page=20'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'عنوان پروژه' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('sort_by=title_fa&sort_order=asc'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    fireEvent.change(screen.getByRole('searchbox', { name: 'جست‌وجوی پروژه‌ها' }), {
      target: { value: 'wellhead' },
    });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('q=wellhead'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    }, { timeout: 1500 });
  });

  it('searches categories remotely in the project editor', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    fireEvent.click(screen.getByRole('button', { name: 'پروژه جدید' }));
    fireEvent.click(screen.getByRole('combobox', { name: 'دسته فنی' }));
    fireEvent.change(screen.getByPlaceholderText(/جستجو \.\.\.|Search\.\.\./), {
      target: { value: 'specialty' },
    });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(expect.stringContaining('search=specialty'));
    }, { timeout: 1500 });
  });

  it('shows English project and category data and searches with English labels', async () => {
    mocks.language = 'en';
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    expect((await screen.findAllByText('Wellhead project')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sample client').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Test category').length).toBeGreaterThan(0);
    expect(screen.getByRole('searchbox', { name: 'Search projects' }).getAttribute('placeholder'))
      .toBe('Search title, category, client, or contract...');

    fireEvent.click(screen.getByRole('button', { name: 'Project title' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining('sort_by=title_en'),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

  });

  it('shows the project deletion confirmation in English', async () => {
    mocks.language = 'en';
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('Wellhead project');
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete Wellhead project' })[0]);

    expect(await screen.findByText('Are you sure you want to delete this project?')).toBeTruthy();
  });

  it('offers fields for project videos, gallery images, and downloadable documents', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    fireEvent.click(screen.getByRole('button', { name: 'پروژه جدید' }));
    expect(await screen.findByText('ویدئوهای پروژه')).toBeTruthy();
    expect(screen.getByText('گالری تصاویر پروژه')).toBeTruthy();
    expect(screen.getByText('مدارک و مستندات قابل دانلود')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'افزودن ویدئو' }));
    expect(await screen.findByText('ویدئوی پروژه 1')).toBeTruthy();
  });

  it('links technical categories to their content CRUD page', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    expect(screen.getByRole('link', { name: 'دسته‌بندی‌ها' }).getAttribute('href'))
      .toBe('/admin/content-records?resource=categories');
  });

  it('bulk-updates the status of selected projects', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب پروژه‌های این صفحه' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'وضعیت گروهی پروژه‌ها' }), {
      target: { value: 'planned' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'اعمال وضعیت' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/projects/bulk/status', {
        method: 'PATCH',
        body: JSON.stringify({ ids: [7], status: 'planned' }),
      });
    });
  });

  it('confirms bulk deletion of selected projects', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    fireEvent.click(screen.getByRole('checkbox', { name: 'انتخاب پروژه‌های این صفحه' }));
    fireEvent.click(await screen.findByRole('button', { name: 'حذف انتخاب‌شده‌ها' }));
    fireEvent.click(screen.getByRole('button', { name: 'بله، انجام شود' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/projects/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: [7] }),
      });
    });
  });

  it('offers project viewing and duplicates into a new form with fresh identifiers', async () => {
    render(<MemoryRouter><ProjectsAdminPage /></MemoryRouter>);

    await screen.findAllByText('دسته آزمایشی');
    expect(screen.getAllByRole('link', { name: 'مشاهده پروژه پروژه سرچاهی' })[0].getAttribute('href'))
      .toBe('/projects/wellhead-project');
    fireEvent.click(screen.getAllByRole('button', { name: 'ساخت نسخهٔ جدید از پروژه سرچاهی' })[0]);

    await screen.findByText('افزودن پروژه جدید');
    const slugInput = screen.getByText('شناسهٔ لینک پروژه (slug)').parentElement?.querySelector('input');
    const contractNumberLabel = screen.getAllByText('شماره قرارداد')
      .find((element) => element.tagName === 'LABEL' && element.classList.contains('mb-1'));
    const contractNumberInput = contractNumberLabel?.nextElementSibling;
    expect((slugInput as HTMLInputElement).value).toBe('');
    expect((contractNumberInput as HTMLInputElement).value).toBe('');
    expect(apiRequest).toHaveBeenCalledWith('/admin/projects/7');
  });
});
