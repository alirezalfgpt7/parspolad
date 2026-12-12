import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../services/api.ts';
import { SliderAdminPage } from './SliderAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  fetchBootstrap: vi.fn(),
  language: 'fa' as 'fa' | 'en',
}));

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path,
  apiRequest: vi.fn((path: string, options?: { method?: string }) => {
    if (path === '/admin/sliders' && options?.method === 'POST') {
      return Promise.resolve({
        data: {
          id: 9,
          key: 'projects',
          title_fa: 'اسلایدر پروژه‌ها',
          title_en: 'Projects slider',
          page_slug: 'projects',
          is_active: true,
          slides: [],
        },
      });
    }
    if (path === '/admin/sliders') {
      return Promise.resolve({
        data: [{
          id: 8,
          key: 'home',
          title_fa: 'اسلایدر خانه',
          title_en: 'Home slider',
          page_slug: 'home',
          is_active: true,
          pause_on_hover: true,
          slides: [{
            id: 81,
            slider_id: 8,
            title_fa: 'عنوان',
            title_en: 'Title',
            subtitle_fa: '',
            subtitle_en: '',
            cta_text_fa: '',
            cta_text_en: '',
            cta_link: '/projects',
            media_type: 'image',
            desktop_media: '/banner.jpg',
            mobile_media: '',
            media_fit: 'cover',
            media_position: 'center',
            mobile_media_type: 'image',
            mobile_media_fit: 'cover',
            mobile_media_position: 'center',
            text_position: 'right',
            text_color: '#FFFFFF',
            text_border_enabled: false,
            text_border_color: '#FFFFFF',
            text_border_width: 1,
            button_color: '#B91C1C',
            button_text_color: '#FFFFFF',
            overlay_gradient: '',
            duration_ms: 6000,
            media_loop: true,
            transition_duration_ms: 1800,
            effect: 'ken-burns',
            text_animation: 'fade-up',
            particles_enabled: false,
            particles_position: 'over',
            sort_order: 1,
            is_active: true,
          }],
        }],
      });
    }
    if (path === '/admin/partners?per_page=100') {
      return Promise.resolve({ data: [] });
    }
    return Promise.resolve({ data: { id: 9, slides: [] }, ok: true });
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: () => ({ addToast: mocks.addToast, fetchBootstrap: mocks.fetchBootstrap, language: mocks.language }),
}));

describe('SliderAdminPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.language = 'fa';
  });

  it('offers the edit action as an icon button and suggests real page destinations', async () => {
    render(
      <MemoryRouter>
        <SliderAdminPage />
      </MemoryRouter>,
    );

    const editButton = await screen.findByRole('button', { name: 'ویرایش افکت و محتوا' });
    expect(editButton.textContent).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'اسلایدر صفحه جدید' }));
    fireEvent.change(screen.getByPlaceholderText('عنوان فارسی'), { target: { value: 'اسلایدر پروژه‌ها' } });
    fireEvent.change(screen.getByPlaceholderText('عنوان انگلیسی'), { target: { value: 'Projects slider' } });
    fireEvent.change(screen.getByPlaceholderText('کلید یکتا (مثلاً services)'), { target: { value: 'projects' } });
    fireEvent.click(screen.getByRole('combobox', { name: 'صفحهٔ مقصد اسلایدر' }));
    fireEvent.click(screen.getByRole('option', { name: 'پروژه‌ها · /projects' }));

    expect(screen.getByRole('combobox', { name: 'صفحهٔ مقصد اسلایدر' }).textContent)
      .toContain('پروژه‌ها · /projects');
    fireEvent.click(screen.getByRole('button', { name: 'ایجاد اسلایدر' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/sliders', {
        method: 'POST',
        body: JSON.stringify({
          key: 'projects',
          title_fa: 'اسلایدر پروژه‌ها',
          title_en: 'Projects slider',
          page_slug: 'projects',
        }),
      });
    });
  });

  it('deletes the selected slider after confirmation', async () => {
    render(
      <MemoryRouter>
        <SliderAdminPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'حذف اسلایدر انتخاب‌شده' }));
    fireEvent.click(screen.getByRole('button', { name: 'بله، اسلایدر حذف شود' }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/admin/sliders/8', { method: 'DELETE' });
      expect(mocks.addToast).toHaveBeenCalledWith('success', 'اسلایدر و اسلایدهای آن حذف شدند.');
      expect(screen.queryByRole('button', { name: 'حذف اسلایدر انتخاب‌شده' })).toBeNull();
    });

  });

  it('localizes the slider deletion confirmation in English', async () => {
    mocks.language = 'en';
    render(
      <MemoryRouter>
        <SliderAdminPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Delete selected slider' }));
    expect(await screen.findByRole('button', { name: 'Yes, delete slider' })).toBeTruthy();
    expect(screen.getByText(/Delete slider “Home slider” and all its slides/)).toBeTruthy();
  });

  it('saves the per-slide video loop setting', async () => {
    render(
      <MemoryRouter>
        <SliderAdminPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'ویرایش افکت و محتوا' }));
    fireEvent.click(screen.getByRole('tab', { name: 'زمان‌بندی' }));
    const loopToggle = screen.getByRole('checkbox', { name: 'تکرار ویدئو در مدت نمایش اسلاید' });
    expect((loopToggle as HTMLInputElement).checked).toBe(true);
    fireEvent.click(loopToggle);
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره اسلاید' }));

    await waitFor(() => {
      const saveCall = vi.mocked(apiRequest).mock.calls.find(([path]) => path === '/admin/sliders/8/slides');
      expect(saveCall).toBeDefined();
      expect(JSON.parse(String(saveCall?.[1]?.body)).slides[0].media_loop).toBe(false);
    });
  });

  it('localizes the homepage partner-logo tab and its upload form in English', async () => {
    mocks.language = 'en';
    render(
      <MemoryRouter>
        <SliderAdminPage />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: 'Homepage partner logos' }));
    expect(await screen.findByRole('heading', { name: 'Homepage slider logos' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Add logo' }));
    expect(await screen.findByRole('dialog', { name: 'Add partner logo' })).toBeTruthy();
    expect(screen.getByText('Name (Persian)')).toBeTruthy();
    expect(screen.getByText('Name (English)')).toBeTruthy();
    expect(screen.getByText('No logos have been added to the slider yet.')).toBeTruthy();
  });
});
