import { cleanup, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../../store/useAppStore.ts';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_BRAND_LOGOS,
  DEFAULT_PRELOADER_SETTINGS,
  DEFAULT_SITE_IMAGE_URL,
} from '../../utils/brandingDefaults.ts';
import { LoginAppearanceAdminPage } from './LoginAppearanceAdminPage.tsx';

const render = (ui: ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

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
      language: 'fa',
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    useAppStore.setState({ language: 'fa' });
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

  it('opens the exact logo editor field requested by the command palette', async () => {
    rtlRender(
      <MemoryRouter initialEntries={[{
        pathname: '/admin/login-appearance',
        state: {
          adminCommandPaletteHighlight: 'لوگوی صفحه ورود',
          adminCommandPaletteTarget: { kind: 'logo-field', key: 'login' },
        },
      }]}>
        <LoginAppearanceAdminPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.querySelector('[data-command-search-id="login-logo-login"]')).toBeTruthy();
    });
  });

  it('opens the system-pages tab and selects the 404 page from the command palette', async () => {
    rtlRender(
      <MemoryRouter initialEntries={[{
        pathname: '/admin/login-appearance',
        state: {
          adminCommandPaletteHighlight: 'صفحه خطای ۴۰۴ (یافت نشد)',
          adminCommandPaletteTarget: { kind: 'system-page', key: 'error_404' },
        },
      }]}>
        <LoginAppearanceAdminPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.querySelector('[data-command-search-id="system-page-error_404"]')).toBeTruthy();
    });
  });

  it('loads the existing company slogan into editable login text and saves its alignment', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: {
                slogan_fa: 'شعار فعلی شرکت',
                slogan_en: 'Current company slogan',
                logo_url: '/storage/logos/logo-main.png',
                logo_small_url: '/storage/logos/logo-small.png',
              },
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

    render(<LoginAppearanceAdminPage />);

    const persianSlogan = await screen.findByRole('textbox', { name: 'متن معرفی فارسی' });
    expect((persianSlogan as HTMLInputElement).value).toBe('شعار فعلی شرکت');
    expect((screen.getByRole('textbox', { name: 'Brand Text (EN)' }) as HTMLInputElement).value)
      .toBe('Current company slogan');

    fireEvent.change(persianSlogan, { target: { value: 'شعار اختصاصی ورود' } });
    fireEvent.click(screen.getByRole('button', { name: 'تراز متن معرفی فارسی: وسط‌چین' }));
    fireEvent.click(screen.getByRole('button', { name: 'بالای نوشته‌ها' }));
    fireEvent.click(screen.getByRole('button', { name: 'تراز لوگوی سربرگ ورود: وسط‌چین' }));
    fireEvent.change(screen.getByRole('slider', { name: 'اندازه لوگوی صفحه ورود' }), {
      target: { value: '72' },
    });
    fireEvent.click(screen.getByRole('button', { name: /ذخیره و انتشار «لاگین و ثبت‌نام»/ }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        login: {
          brand_slogan_fa: string;
          brand_slogan_en: string;
          brand_slogan_alignment: string;
          brand_logo_position: string;
          brand_logo_alignment: string;
          brand_logo_size: number;
        };
      };
      expect(payload.login.brand_slogan_fa).toBe('شعار اختصاصی ورود');
      expect(payload.login.brand_slogan_en).toBe('Current company slogan');
      expect(payload.login.brand_slogan_alignment).toBe('center');
      expect(payload.login.brand_logo_position).toBe('top');
      expect(payload.login.brand_logo_alignment).toBe('center');
      expect(payload.login.brand_logo_size).toBe(72);
    });
  });

  it('saves separate alignments for the Persian security badge, title, and subtitle', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByText('متون صفحه ورود و احراز هویت دوعاملی (FA / EN)'));
    fireEvent.click(screen.getByRole('button', { name: 'تراز برچسب امنیتی فارسی: چپ‌چین' }));
    fireEvent.click(screen.getByRole('button', { name: 'تراز تیتر ورود فارسی: وسط‌چین' }));
    fireEvent.click(screen.getByRole('button', { name: 'تراز زیرتیتر ورود فارسی: راست‌چین' }));
    fireEvent.click(screen.getByRole('button', { name: /ذخیره و انتشار «لاگین و ثبت‌نام»/ }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        login: {
          badge_text_alignment: string;
          title_alignment: string;
          subtitle_alignment: string;
        };
      };
      expect(payload.login.badge_text_alignment).toBe('left');
      expect(payload.login.title_alignment).toBe('center');
      expect(payload.login.subtitle_alignment).toBe('right');
    });
  });

  it('saves an empty login slogan without replacing it with the company slogan', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: { slogan_fa: 'شعار شرکت', slogan_en: 'Company slogan' },
              login: {},
              appearance: {},
              logos: {},
              pages_config: {},
              preloader: DEFAULT_PRELOADER_SETTINGS,
            },
          })
        : Promise.resolve({})
    ));

    render(<LoginAppearanceAdminPage />);

    const persianSlogan = await screen.findByRole('textbox', { name: 'متن معرفی فارسی' });
    fireEvent.change(persianSlogan, { target: { value: '' } });
    expect(screen.queryByText('شعار شرکت')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /ذخیره و انتشار «لاگین و ثبت‌نام»/ }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        login: { brand_slogan_fa: string };
      };
      expect(payload.login.brand_slogan_fa).toBe('');
    });
  });

  it('keeps an explicitly null login slogan empty instead of restoring the company slogan', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: { slogan_fa: 'شعار شرکت', slogan_en: 'Company slogan' },
              login: { brand_slogan_fa: null },
              appearance: {},
              logos: {},
              pages_config: {},
              preloader: DEFAULT_PRELOADER_SETTINGS,
            },
          })
        : Promise.resolve({})
    ));

    render(<LoginAppearanceAdminPage />);

    const persianSlogan = await screen.findByRole('textbox', { name: 'متن معرفی فارسی' });
    expect((persianSlogan as HTMLInputElement).value).toBe('');
    expect(screen.queryByText('شعار شرکت')).toBeNull();
  });

  it('renders login settings when the saved security badge text is null', async () => {
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: { slogan_fa: 'شعار شرکت', slogan_en: 'Company slogan' },
              login: { badge_text_fa: null },
              appearance: {},
              logos: {},
              pages_config: {},
              preloader: DEFAULT_PRELOADER_SETTINGS,
            },
          })
        : Promise.resolve({})
    ));

    render(<LoginAppearanceAdminPage />);

    const badgeText = await screen.findByRole('textbox', { name: 'برچسب امنیتی (فارسی)' });
    expect((badgeText as HTMLInputElement).value).toBe('');
  });

  it('saves the selected sidebar font and its independent size', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'فونت کل بخش‌ها' }));
    const sectionPicker = screen.getByRole('combobox', { name: 'انتخاب بخش برای تنظیم' });
    expect(sectionPicker.textContent).toContain('بدون انتخاب');
    expect(screen.queryByRole('slider', { name: 'اندازهٔ فونت · سایدبار سادهٔ پنل · دسکتاپ' })).toBeNull();

    fireEvent.click(sectionPicker);
    fireEvent.click(screen.getByRole('option', { name: /سایدبار سادهٔ پنل/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'اندازهٔ فونت · سایدبار سادهٔ پنل · دسکتاپ' }), {
      target: { value: '17' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'پاک کردن' }));
    expect(screen.queryByRole('slider', { name: 'اندازهٔ فونت · سایدبار سادهٔ پنل · دسکتاپ' })).toBeNull();
    fireEvent.click(sectionPicker);
    fireEvent.click(screen.getByRole('option', { name: /سایدبار سادهٔ پنل/ }));
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره و انتشار «فونت‌ها»' }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        appearance: { font_sidebar_simple: string; font_size_sidebar_simple: number };
      };
      expect(payload.appearance.font_sidebar_simple).toBe('vazirmatn');
      expect(payload.appearance.font_size_sidebar_simple).toBe(17);
    });
  });

  it('saves an independent card-title size without changing other font settings', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'فونت کل بخش‌ها' }));
    const sectionPicker = screen.getByRole('combobox', { name: 'انتخاب بخش برای تنظیم' });
    fireEvent.click(sectionPicker);
    fireEvent.click(screen.getByRole('option', { name: /عنوان کارت‌ها/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'اندازهٔ فونت · عنوان کارت‌ها · دسکتاپ' }), {
      target: { value: '19' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره و انتشار «فونت‌ها»' }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        appearance: { font_size_card_title: number; font_size_site_heading: number };
      };
      expect(payload.appearance.font_size_card_title).toBe(19);
      expect(payload.appearance.font_size_site_heading).toBe(24);
    });
  });

  it('provides seeded mobile size controls for every font section', async () => {
    const sections = [
      ['متن صفحات عمومی', 'font_size_site_mobile'],
      ['تیترهای صفحات عمومی', 'font_size_site_heading_mobile'],
      ['متن صفحهٔ خانه', 'font_size_landing_mobile'],
      ['تیترهای صفحهٔ خانه', 'font_size_landing_heading_mobile'],
      ['متن ورود و ثبت‌نام', 'font_size_login_mobile'],
      ['تیترهای ورود و ثبت‌نام', 'font_size_login_heading_mobile'],
      ['متن پنل مدیریت', 'font_size_admin_mobile'],
      ['تیترهای پنل مدیریت', 'font_size_admin_heading_mobile'],
      ['نوبار بالایی سایت', 'font_size_navbar_mobile'],
      ['فوتر سایت', 'font_size_footer_mobile'],
      ['سایدبار سادهٔ پنل', 'font_size_sidebar_simple_mobile'],
      ['سایدبار پیشرفتهٔ پنل', 'font_size_sidebar_advanced_mobile'],
      ['عنوان کارت‌ها', 'font_size_card_title_mobile'],
    ] as const;
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'فونت کل بخش‌ها' }));
    const sectionPicker = screen.getByRole('combobox', { name: 'انتخاب بخش برای تنظیم' });
    for (const [label, sizeKey] of sections) {
      fireEvent.click(sectionPicker);
      fireEvent.click(screen.getByRole('option', { name: new RegExp(label) }));
      const mobileSize = screen.getByRole('slider', { name: `اندازهٔ فونت موبایل · ${label}` }) as HTMLInputElement;
      expect(mobileSize.value).toBe(String(DEFAULT_APPEARANCE_SETTINGS[sizeKey]));
    }
  });

  it('saves desktop and mobile admin heading sizes independently', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'فونت کل بخش‌ها' }));
    const sectionPicker = screen.getByRole('combobox', { name: 'انتخاب بخش برای تنظیم' });
    fireEvent.click(sectionPicker);
    fireEvent.click(screen.getByRole('option', { name: /تیترهای پنل مدیریت/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'اندازهٔ فونت · تیترهای پنل مدیریت · دسکتاپ' }), {
      target: { value: '22' },
    });
    fireEvent.change(screen.getByRole('slider', { name: 'اندازهٔ فونت موبایل · تیترهای پنل مدیریت' }), {
      target: { value: '16' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره و انتشار «فونت‌ها»' }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        appearance: { font_size_admin_heading: number; font_size_admin_heading_mobile: number };
      };
      expect(payload.appearance.font_size_admin_heading).toBe(22);
      expect(payload.appearance.font_size_admin_heading_mobile).toBe(16);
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
    const logoPicker = screen.getByRole('combobox', { name: 'انتخاب نوع لوگو یا فایل متحرک برای ویرایش' });
    expect(logoPicker.textContent).toContain('بدون انتخاب');
    expect(screen.queryByDisplayValue(DEFAULT_SITE_IMAGE_URL)).toBeNull();
    fireEvent.click(logoPicker);
    fireEvent.click(screen.getByRole('option', { name: 'تصویر پیش‌فرض محتوای بدون تصویر' }));
    expect(screen.getByDisplayValue(DEFAULT_SITE_IMAGE_URL)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'پاک کردن' }));
    expect(screen.queryByDisplayValue(DEFAULT_SITE_IMAGE_URL)).toBeNull();
    expect(container.querySelector('[aria-label="پیش‌نمایش لوگوی سایدبار"]')).toBeNull();
  });

  it('opens the sidebar-logo editor when reached from a matching palette command', async () => {
    rtlRender(
      <MemoryRouter
        initialEntries={[{
          pathname: '/admin/login-appearance',
          state: { adminCommandPaletteHighlight: 'لوگوی سایدبار پنل مدیریت' },
        }]}
      >
        <LoginAppearanceAdminPage />
      </MemoryRouter>,
    );

    const logosTab = await screen.findByRole('tab', { name: 'لوگوها و فایل‌های متحرک' });
    await waitFor(() => expect(logosTab.getAttribute('aria-selected')).toBe('true'));
    const logoType = await screen.findByRole('combobox', {
      name: 'انتخاب نوع لوگو یا فایل متحرک برای ویرایش',
    });

    expect(logoType.textContent).toContain('لوگوی سایدبار پنل مدیریت');
    const logoFieldLabel = screen.getAllByText('لوگوی سایدبار پنل مدیریت')
      .find((element) => element.closest('[data-command-search]'));
    expect(logoFieldLabel?.closest('[data-command-search]')).toBeTruthy();
  });

  it('lets admins configure the default mega-menu preview image independently', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'لوگوها و فایل‌های متحرک' }));
    const logoPicker = screen.getByRole('combobox', { name: 'انتخاب نوع لوگو یا فایل متحرک برای ویرایش' });
    fireEvent.click(logoPicker);
    fireEvent.click(screen.getByRole('option', { name: 'تصویر پیش‌فرض پیش‌نمایش مگا منو' }));
    expect(screen.getByDisplayValue(DEFAULT_BRAND_LOGOS.mega_menu)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره و انتشار لوگوها' }));

    await waitFor(() => {
      const request = mocks.apiRequest.mock.calls.find(([path, options]) => (
        path === '/admin/settings' && options?.method === 'PUT'
      ));
      expect(request).toBeDefined();
      const payload = JSON.parse((request?.[1] as RequestInit).body as string) as {
        logos: { mega_menu: string };
      };
      expect(payload.logos.mega_menu).toBe(DEFAULT_BRAND_LOGOS.mega_menu);
    });
  });

  it('exposes separate static PNG settings for PWA installation icons', async () => {
    const { container } = render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'لوگوها و فایل‌های متحرک' }));
    const logoPicker = screen.getByRole('combobox', { name: 'انتخاب نوع لوگو یا فایل متحرک برای ویرایش' });
    fireEvent.click(logoPicker);
    fireEvent.click(screen.getByRole('option', { name: 'آیکون نصب PWA (۵۱۲×۵۱۲)' }));

    expect(screen.getByDisplayValue(DEFAULT_BRAND_LOGOS.pwa_icon_512)).toBeTruthy();
    expect(screen.getByText(/PNG مربعی با اندازهٔ ۵۱۲×۵۱۲/)).toBeTruthy();
    expect(container.querySelector<HTMLInputElement>('input[type="file"]')?.accept).toBe('.png');
  });

  it('keeps homepage section settings out of the system-page editor', async () => {
    render(<LoginAppearanceAdminPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'صفحات سیستمی' }));
    const pageSelector = screen.getByRole('combobox', { name: 'انتخاب صفحه برای ویرایش' });
    expect(pageSelector.textContent).toContain('بدون انتخاب');
    expect(screen.queryByLabelText('تیتر (فارسی)')).toBeNull();
    expect(screen.queryByRole('option', { name: 'بخش اسپات‌لایت صفحه اصلی' })).toBeNull();
    expect(screen.queryByLabelText('برچسب محصولات (فارسی)')).toBeNull();

    fireEvent.click(pageSelector);
    fireEvent.click(screen.getByRole('option', { name: /۴۰۴/ }));

    expect(screen.getByLabelText('تیتر (فارسی)')).toBeTruthy();
    expect(screen.queryByLabelText('برچسب محصولات (فارسی)')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'پاک کردن' }));
    expect(screen.queryByLabelText('تیتر (فارسی)')).toBeNull();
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

  it('shows English settings controls and the English login preview when English is active', async () => {
    useAppStore.setState({ language: 'en' });
    mocks.apiRequest.mockImplementation((path: string, options?: RequestInit) => (
      path === '/admin/settings' && options?.method !== 'PUT'
        ? Promise.resolve({
            data: {
              company: { logo_url: '/storage/logos/logo-main.png', logo_small_url: '/storage/logos/logo-small.png' },
              seo: { meta_image: '/storage/logos/logo-main.png' },
              login: { title_fa: 'عنوان فارسی', title_en: 'English login title' },
              appearance: {},
              logos: {},
              pages_config: {},
              preloader: DEFAULT_PRELOADER_SETTINGS,
            },
          })
        : Promise.resolve({})
    ));

    render(<LoginAppearanceAdminPage />);

    expect(await screen.findByRole('heading', { name: 'Login and appearance settings' })).toBeTruthy();
    expect(screen.getByText('English login title')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Fonts for all sections' }));
    expect(screen.getByRole('combobox', { name: 'Choose a section to configure' })).toBeTruthy();
  });
});
