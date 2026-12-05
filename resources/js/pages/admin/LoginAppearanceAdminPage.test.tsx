import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../../store/useAppStore.ts';
import { DEFAULT_PRELOADER_SETTINGS } from '../../utils/brandingDefaults.ts';
import { LoginAppearanceAdminPage } from './LoginAppearanceAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  apiRequest: vi.fn(),
  addToast: vi.fn(),
  fetchBootstrap: vi.fn().mockResolvedValue(undefined),
  setPreviewBranding: vi.fn(),
}));

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, apiRequest: mocks.apiRequest };
});

describe('LoginAppearanceAdminPage', () => {
  beforeEach(() => {
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: { logo_url: '/storage/logos/logo-main.png', logo_small_url: '/storage/logos/logo-small.png' },
              seo: { meta_image: '/storage/logos/logo-main.png' },
              login: {},
              appearance: {},
              logos: {},
              pages_config: {},
              preloader: DEFAULT_PRELOADER_SETTINGS,
            },
          })
        : Promise.resolve({})
    ));
    useAppStore.setState({
      addToast: mocks.addToast,
      fetchBootstrap: mocks.fetchBootstrap,
      setPreviewBranding: mocks.setPreviewBranding,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('saves only the active preloader tab', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'تنظیمات پریلودر' }));
    fireEvent.click(screen.getByRole('button', { name: /ذخیره و انتشار «تنظیمات پریلودر»/ }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenLastCalledWith('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ preloader: DEFAULT_PRELOADER_SETTINGS }),
      });
    });
  });

  it('starts the three login appearance cards collapsed and removes the large sidebar-logo preview', async () => {
    const { container } = render(<LoginAppearanceAdminPage />);
    await screen.findByText('متون صفحه ورود و احراز هویت دوعاملی (FA / EN)');

    for (const title of [
      'متون صفحه ورود و احراز هویت دوعاملی (FA / EN)',
      'متون فرم ثبت‌نام (کارت چرخشی پشتی / Register)',
      'آیکون‌های لاگین، رنگ‌بندی اختصاصی و افکت‌ها',
    ]) {
      expect(screen.getByText(title).closest('details')?.hasAttribute('open')).toBe(false);
    }

    fireEvent.click(screen.getByRole('tab', { name: 'لوگوها و فایل‌های متحرک' }));
    expect(container.querySelector('[aria-label="پیش‌نمایش لوگوی سایدبار"]')).toBeNull();
  });

  it('keeps homepage section settings out of the system-page editor', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'صفحات سیستمی' }));
    const pageSelector = screen.getByRole('combobox', { name: 'انتخاب صفحه برای ویرایش' });
    expect(screen.queryByRole('option', { name: 'بخش اسپات‌لایت صفحه اصلی' })).toBeNull();
    expect(screen.queryByLabelText('برچسب محصولات (فارسی)')).toBeNull();

    fireEvent.click(pageSelector);
    fireEvent.click(screen.getByRole('option', { name: /۴۰۴/ }));

    expect(screen.getByLabelText('تیتر (فارسی)')).toBeTruthy();
    expect(screen.queryByLabelText('برچسب محصولات (فارسی)')).toBeNull();
  });

  it('preserves homepage settings when resetting the system-page tab', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: { logo_url: '/storage/logos/logo-main.png', logo_small_url: '/storage/logos/logo-small.png' },
              seo: { meta_image: '/storage/logos/logo-main.png' },
              login: {},
              appearance: {},
              logos: {},
              pages_config: { home_spotlight: { products_title_fa: 'عنوان ذخیره‌شده' } },
              preloader: DEFAULT_PRELOADER_SETTINGS,
            },
          })
        : Promise.resolve({})
    ));

    render(<LoginAppearanceAdminPage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'صفحات سیستمی' }));
    fireEvent.click(screen.getByRole('button', { name: 'بازنشانی همین تب' }));
    fireEvent.click(screen.getByRole('button', { name: /ذخیره و انتشار «صفحات سیستمی»/ }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        pages_config: { home_spotlight: { products_title_fa: string } };
      };
      expect(payload.pages_config.home_spotlight.products_title_fa).toBe('عنوان ذخیره‌شده');
    });
  });

  it('matches the login preview two-column sticky layout and exposes the larger logo range', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'تنظیمات پریلودر' }));
    const desktopLogoSlider = screen.getByRole('slider', { name: 'اندازه لوگو در دسکتاپ' });
    const previewHeading = screen.getByRole('heading', { name: 'پیش‌نمایش زنده · لود اولیه' });
    const controlsSection = desktopLogoSlider.closest('section');
    const controlsColumn = controlsSection?.parentElement;
    const previewCard = previewHeading.parentElement;
    const previewColumn = previewCard?.parentElement;

    expect(desktopLogoSlider.getAttribute('max')).toBe('256');
    expect(screen.getByText('15 px')).toBeTruthy();
    expect(controlsColumn?.classList.contains('xl:col-span-7')).toBe(true);
    expect(previewColumn?.classList.contains('xl:col-span-5')).toBe(true);
    expect(previewColumn?.parentElement).toBe(controlsColumn?.parentElement);
    expect(previewCard?.classList.contains('sticky')).toBe(true);
    expect(previewCard?.classList.contains('top-20')).toBe(true);
  });
});
