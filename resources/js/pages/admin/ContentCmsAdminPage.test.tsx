import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentCmsAdminPage } from './ContentCmsAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  apiRequest: vi.fn(),
  fetchBootstrap: vi.fn().mockResolvedValue(undefined),
  bootstrap: null as unknown,
  language: 'fa' as 'fa' | 'en',
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
  mediaUrl: (path: string) => path,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: Record<string, unknown>) => unknown) => {
    const state = {
      addToast: mocks.addToast,
      bootstrap: mocks.bootstrap,
      fetchBootstrap: mocks.fetchBootstrap,
      language: mocks.language,
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock('./ContentRecordsAdminPage.tsx', () => ({
  ContentRecordsAdminPage: () => <div data-testid="homepage-content-records" />,
}));

const page = (id: number, slug: string, title_fa: string) => ({
  id,
  slug,
  title_fa,
  title_en: title_fa,
  subtitle_fa: '',
  subtitle_en: '',
  content_fa: '<p>متن فارسی</p>',
  content_en: '',
  meta_title: '',
  meta_description: '',
  updated_at: '',
});

describe('ContentCmsAdminPage', () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.language = 'fa';
    mocks.bootstrap = {
      menus: [{
        key: 'header',
        items: [
          { id: 1, menu_id: 1, parent_id: null, title_fa: 'خانه', title_en: 'Home', url: '/', sort_order: 1, is_active: true },
          { id: 2, menu_id: 1, parent_id: null, title_fa: 'خدمات', title_en: 'Services', url: '/services', sort_order: 2, is_active: true },
          { id: 3, menu_id: 1, parent_id: null, title_fa: 'درباره', title_en: 'About', url: '/about', sort_order: 3, is_active: true },
        ],
      }],
      pages_config: {
        home_spotlight: {
          products_title_fa: 'زنجیرهٔ تجهیزات ویژه',
          products_title_en: 'Special equipment chain',
        },
      },
    };
    mocks.apiRequest.mockResolvedValue({
      data: [
        page(3, 'about', 'درباره ما'),
        page(2, 'services', 'خدمات'),
        page(1, 'home', 'صفحه اصلی'),
        page(4, 'home-spotlight', 'تولید بومی تجهیزات'),
      ],
    });
  });

  it('keeps homepage records out of dynamic pages and follows public navigation order', async () => {
    const { container } = render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    const pageSelect = await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    expect(pageSelect.textContent).toContain('جست‌وجو و انتخاب صفحه...');
    expect(screen.queryByRole('button', { name: 'ذخیره تغییرات صفحه' })).toBeNull();
    fireEvent.click(pageSelect);
    await waitFor(() => {
      const pageOptions = screen.getAllByRole('option').map((option) => option.textContent?.trim().split('/')[0].trim());
      expect(pageOptions).toEqual([
        'خدمات',
        'درباره ما',
      ]);
    });

    fireEvent.click(screen.getByRole('option', { name: /خدمات/ }));
    const preview = container.querySelector('.cms-rich-content[dir="rtl"]');
    expect(preview).toBeNull();
    expect(screen.queryByText(/این رکورد محتوای معرفی مسیر موجود/)).toBeNull();
    expect(screen.queryByLabelText('عنوان سربرگ معرفی (فارسی)')).toBeNull();
    fireEvent.click(screen.getByText('ظاهر و تایپوگرافی همین صفحه'));
    const typographyPreview = screen.getByTestId('dynamic-page-typography-preview');
    expect(typographyPreview.querySelectorAll('.cms-rich-content[dir="rtl"]')).toHaveLength(1);
    expect(typographyPreview.querySelectorAll('h1')).toHaveLength(1);
    expect(typographyPreview.querySelector('.cms-rich-content[dir="rtl"]')).not.toBeNull();
    expect(typographyPreview.className).not.toContain('grid-cols-2');
    const previewText = typographyPreview.querySelector('.cms-rich-content[dir="rtl"]');
    expect(previewText).not.toBeNull();
    expect(previewText?.getAttribute('style')).toContain('text-align: right');
    expect(screen.getByRole('link', { name: /مشاهدهٔ صفحهٔ عمومی/ }).getAttribute('href')).toBe('/services');
    expect(screen.getByRole('button', { name: 'ذخیره تغییرات صفحه' }).parentElement?.getAttribute('dir')).toBe('ltr');

    fireEvent.click(screen.getByText('محتوای صفحه', { selector: 'span' }));
    await screen.findByRole('textbox', { name: 'محتوای صفحه (فارسی)' });
    expect(screen.queryByText('از فهرست برای ساخت تیتر استفاده کنید؛ محتوای چسبانده‌شده پیش از ثبت پاک‌سازی می‌شود.')).toBeNull();
  });

  it('does not expose home or spotlight records among dynamic pages', async () => {
    mocks.apiRequest.mockResolvedValueOnce({
      data: [
        page(1, 'home', 'صفحه اصلی'),
        page(2, 'about', 'درباره ما'),
        page(3, 'home-spotlight', 'تولید بومی تجهیزات'),
      ],
    });

    render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    const pageSelect = await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    fireEvent.click(pageSelect);
    fireEvent.change(screen.getByPlaceholderText('جستجو ...'), { target: { value: 'about' } });
    expect(await screen.findAllByRole('option')).toHaveLength(1);
    fireEvent.click(screen.getByRole('option', { name: /درباره ما/ }));
    expect(screen.queryByLabelText('تصویر اصلی صفحهٔ دربارهٔ ما')).toBeNull();
    expect(screen.queryByLabelText('عنوان SEO (فارسی)')).toBeNull();
    expect(screen.queryByLabelText('محتوای صفحه')).toBeNull();
    expect(screen.getByText('تصویر و اسناد صفحهٔ دربارهٔ ما')).toBeTruthy();

    fireEvent.click(pageSelect);
    const pageOptions = screen.getAllByRole('option').map((option) => option.textContent);
    expect(pageOptions).toHaveLength(1);
    expect(pageOptions[0]).toContain('درباره ما');
  });

  it('localizes the dynamic-pages editor and exposes English page content', async () => {
    mocks.language = 'en';
    mocks.apiRequest.mockResolvedValueOnce({
      data: [
        { ...page(2, 'about', 'درباره ما'), title_en: 'About', subtitle_en: 'Company overview', content_en: '<p>About us</p>' },
      ],
    });
    render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Website content management' })).toBeTruthy();
    const pageSelect = await screen.findByRole('combobox', { name: 'Select a public page' });
    fireEvent.click(pageSelect);
    fireEvent.click(await screen.findByRole('option', { name: /About/ }));

    fireEvent.click(screen.getByText('Page heading and introduction'));
    expect(screen.getByLabelText('Page intro title (Persian)')).toBeTruthy();
    expect(screen.getByLabelText('Page intro title (English)')).toBeTruthy();

    fireEvent.click(screen.getByText('Page content', { selector: 'span' }));
    expect(await screen.findByRole('textbox', { name: 'Page content (Persian)' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Page content (English)' })).toBeTruthy();
  });

  it('starts without a selected page and allows clearing the selection', async () => {
    render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    const pageSelect = await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    expect(pageSelect.textContent).toContain('جست‌وجو و انتخاب صفحه...');
    expect(screen.queryByRole('button', { name: 'ذخیره تغییرات صفحه' })).toBeNull();

    fireEvent.click(pageSelect);
    fireEvent.click(screen.getByRole('option', { name: /درباره ما/ }));
    expect(await screen.findByRole('button', { name: 'ذخیره تغییرات صفحه' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'پاک کردن' }));
    expect(pageSelect.textContent).toContain('جست‌وجو و انتخاب صفحه...');
    expect(screen.queryByRole('button', { name: 'ذخیره تغییرات صفحه' })).toBeNull();
  });

  it('maps the machinery page to its public route and refreshes bootstrap after saving', async () => {
    mocks.apiRequest.mockResolvedValueOnce({
      data: [page(18, 'machinery', 'ماشین‌آلات و تجهیزات تولیدی')],
    });

    render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    const pageSelect = await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    fireEvent.click(pageSelect);
    fireEvent.click(await screen.findByRole('option', { name: /ماشین‌آلات و تجهیزات تولیدی/ }));
    expect(screen.getByRole('link', { name: /مشاهدهٔ صفحهٔ عمومی/ }).getAttribute('href')).toBe('/machinery');

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره تغییرات صفحه' }));
    await waitFor(() => expect(mocks.fetchBootstrap).toHaveBeenCalledTimes(1));
  });

  it('moves populated homepage text fields beside dynamic pages and saves them as homepage settings', async () => {
    mocks.apiRequest.mockResolvedValueOnce({
      data: [
        page(3, 'about', 'درباره ما'),
        page(2, 'services', 'خدمات'),
        page(1, 'home', 'صفحه اصلی'),
        page(4, 'home-spotlight', 'تولید بومی تجهیزات'),
      ],
    });
    const { container } = render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    fireEvent.click(screen.getByRole('tab', { name: 'بخش‌های خانه' }));
    expect(screen.queryByTestId('homepage-content-records')).toBeNull();
    fireEvent.click(screen.getByText('تنظیمات و محتوای سکشن‌های خانه'));
    expect(screen.queryByText(/مقادیر فعلی صفحهٔ خانه از تنظیمات ذخیره‌شده بارگذاری شده‌اند/)).toBeNull();
    expect(screen.queryByLabelText('عنوان سکشن محصولات (فارسی)')).toBeNull();
    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب سکشن صفحهٔ خانه' }));
    expect(
      Array.from(container.querySelectorAll('.theme-popover ul li button'))
        .map((button) => button.textContent?.trim()),
    ).toEqual([
      'شاخص‌های عملکردابتدای صفحهٔ خانه',
      'توانمندی‌های مهندسی و تولیدیپس از شاخص‌های عملکرد',
      'زنجیرهٔ محصولات و تجهیزاتپس از خدمات مهندسی',
      'بخش معرفی صفحهٔ خانهپس از محصولات',
      'کارنامهٔ اجراییپس از بخش معرفی',
      'کارفرمایان و شرکاپس از کارنامهٔ اجرایی',
      'اخبار و مقالاتپس از شرکای راهبردی',
      'بنرها و CTA صفحهٔ خانهمدیریت متن، تصویر و جایگاه در بخش بنرها و CTA',
    ]);
    fireEvent.click(screen.getByRole('option', { name: /زنجیرهٔ محصولات و تجهیزات/ }));
    fireEvent.click(screen.getByText('انتساب محتوا به سکشن‌های خانه'));
    expect(screen.queryByRole('combobox', { name: 'انتخاب بخش یا صفحه' })).toBeNull();
    expect(screen.getByText('تنظیم نمایش و انتساب محتوا')).toBeTruthy();
    fireEvent.click(screen.getByRole('combobox', { name: 'روش انتخاب منبع' }));
    fireEvent.click(screen.getByRole('option', { name: 'انتخاب دستی' }));
    expect(await screen.findByRole('checkbox', { name: 'درباره ما' })).toBeTruthy();

    const title = await screen.findByLabelText('عنوان سکشن محصولات (فارسی)') as HTMLInputElement;
    expect(title.value).toBe('زنجیرهٔ تجهیزات ویژه');
    expect((screen.getByLabelText('Products section title (English)') as HTMLInputElement).value)
      .toBe('Special equipment chain');

    fireEvent.change(title, { target: { value: 'عنوان به‌روزشده' } });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ متن و ظاهر سکشن‌ها' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/settings', expect.objectContaining({
        method: 'PUT',
        body: expect.stringContaining('"products_title_fa":"عنوان به‌روزشده"'),
      }));
      expect(mocks.fetchBootstrap).toHaveBeenCalled();
    });
  });

  it('saves metadata-backed partner descriptions with the homepage content settings', async () => {
    mocks.apiRequest.mockResolvedValueOnce({
      data: [
        page(3, 'about', 'درباره ما'),
        page(2, 'services', 'خدمات'),
        page(1, 'home', 'صفحه اصلی'),
        page(4, 'home-spotlight', 'تولید بومی تجهیزات'),
      ],
    });
    render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    fireEvent.click(screen.getByRole('tab', { name: 'بخش‌های خانه' }));
    fireEvent.click(screen.getByText('تنظیمات و محتوای سکشن‌های خانه'));
    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب سکشن صفحهٔ خانه' }));
    fireEvent.click(screen.getByRole('option', { name: /کارفرمایان و شرکا/ }));

    const description = await screen.findByRole('textbox', { name: 'متن توضیحی (فارسی)' });
    fireEvent.change(description, { target: { value: 'متن جدید برای معرفی همکاری با کارفرمایان.' } });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ متن و ظاهر سکشن‌ها' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/pages/4', expect.objectContaining({
        method: 'PUT',
        body: expect.stringContaining('"partners_description_fa":"متن جدید برای معرفی همکاری با کارفرمایان."'),
      }));
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/settings', expect.objectContaining({
        method: 'PUT',
      }));
    });
  });

  it('saves homepage SEO from the Home tab and refreshes public bootstrap data', async () => {
    mocks.apiRequest.mockResolvedValueOnce({
      data: [
        { ...page(1, 'home', 'صفحه اصلی'), meta_title: 'عنوان اصلی', meta_description: 'توضیح اصلی' },
        page(4, 'home-spotlight', 'تولید بومی تجهیزات'),
        page(2, 'about', 'درباره ما'),
      ],
    });
    render(
      <MemoryRouter>
        <ContentCmsAdminPage />
      </MemoryRouter>,
    );

    await screen.findByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' });
    fireEvent.click(screen.getByRole('tab', { name: 'بخش‌های خانه' }));
    fireEvent.click(screen.getByText('سئوی صفحهٔ اصلی'));

    const title = await screen.findByLabelText('عنوان SEO صفحهٔ اصلی (فارسی)');
    fireEvent.change(title, { target: { value: 'عنوان سئوی جدید' } });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ سئوی صفحهٔ اصلی' }));

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/pages/1', expect.objectContaining({
        method: 'PUT',
        body: expect.stringContaining('"meta_title":"عنوان سئوی جدید"'),
      }));
      expect(mocks.fetchBootstrap).toHaveBeenCalled();
    });
  });
});
