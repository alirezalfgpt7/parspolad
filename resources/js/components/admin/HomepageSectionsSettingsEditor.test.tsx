import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaultHomepageSectionsSettings,
  defaultPublicListingLimits,
} from '../../utils/homepageSections.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { HomepageSectionsSettingsEditor } from './HomepageSectionsSettingsEditor.tsx';

const mocks = vi.hoisted(() => ({
  apiRequest: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiRequest: mocks.apiRequest,
}));

describe('HomepageSectionsSettingsEditor', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    useAppStore.setState({ language: 'fa' });
  });

  it('searches public pages and edits their per-page display count', () => {
    const onPublicListingLimitsChange = vi.fn();
    render(
      <HomepageSectionsSettingsEditor
        settings={defaultHomepageSectionsSettings()}
        onChange={vi.fn()}
        selectedHomeSection=""
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={onPublicListingLimitsChange}
        showSectionSettings={false}
        showPublicListingLimits
      />,
    );

    expect(screen.queryByRole('checkbox', { name: 'نمایش این بخش در صفحهٔ خانه' })).toBeNull();
    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' }));
    fireEvent.change(screen.getByPlaceholderText('جستجو ...'), {
      target: { value: 'صفحهٔ محصولات' },
    });
    fireEvent.click(screen.getByRole('option', { name: /صفحهٔ محصولات/ }));

    const pageSize = screen.getByRole('spinbutton', { name: 'تعداد نمایش در هر صفحه' });
    expect(pageSize).toHaveProperty('value', '12');
    fireEvent.change(pageSize, { target: { value: '7' } });

    expect(onPublicListingLimitsChange).toHaveBeenCalledWith({
      ...defaultPublicListingLimits(),
      products: 7,
    });
  });

  it('uses the externally selected homepage section without a second section picker', () => {
    const onChange = vi.fn();
    render(
      <HomepageSectionsSettingsEditor
        settings={defaultHomepageSectionsSettings()}
        onChange={onChange}
        selectedHomeSection="projects"
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={vi.fn()}
        showSectionSettings
        showPublicListingLimits={false}
      />,
    );

    expect(screen.queryByRole('combobox', { name: 'انتخاب بخش یا صفحه' })).toBeNull();
    expect(screen.getByText('کارنامهٔ اجرایی')).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'نمایش این بخش در صفحهٔ خانه' })).toBeNull();
    const limit = screen.getByRole('spinbutton', { name: 'تعداد نمایش' });
    expect(limit).toHaveProperty('value', '6');
    fireEvent.change(limit, { target: { value: '4' } });

    expect(onChange).toHaveBeenLastCalledWith({
      ...defaultHomepageSectionsSettings(),
      projects: { ...defaultHomepageSectionsSettings().projects, limit: 4 },
    });
  });

  it('loads selectable products for the selected homepage section', async () => {
    const onChange = vi.fn();
    mocks.apiRequest.mockResolvedValue({
      data: [{ id: 12, name_fa: 'پمپ انتقال' }],
    });
    const initialSettings = defaultHomepageSectionsSettings();
    render(
      <HomepageSectionsSettingsEditor
        settings={initialSettings}
        onChange={onChange}
        selectedHomeSection="products"
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={vi.fn()}
        showSectionSettings
        showPublicListingLimits={false}
      />,
    );

    const productOption = await screen.findByRole('checkbox', { name: 'پمپ انتقال' });
    expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/products?per_page=20&page=1');
    fireEvent.click(productOption);
    expect(onChange).toHaveBeenLastCalledWith({
      ...initialSettings,
      products: {
        ...initialSettings.products,
        mode: 'selected',
        selected_items: [{ id: 12, label: 'پمپ انتقال' }],
      },
    });
  });

  it('offers active banners assigned to any homepage slot, excluding other page placements', async () => {
    const onChange = vi.fn();
    mocks.apiRequest.mockResolvedValue({
      data: [
        { id: 21, title_fa: 'عملکرد', placement: 'home_after_performance', is_active: true },
        { id: 22, title_fa: 'شرکا', placement: 'home_after_partners', is_active: true },
        { id: 23, title_fa: 'پروژه‌ها', placement: 'projects_top', is_active: true },
        { id: 24, title_fa: 'غیرفعال', placement: 'home_after_news', is_active: false },
      ],
    });
    render(
      <HomepageSectionsSettingsEditor
        settings={defaultHomepageSectionsSettings()}
        onChange={onChange}
        selectedHomeSection="banners"
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={vi.fn()}
        showSectionSettings
        showPublicListingLimits={false}
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'روش انتخاب منبع' }));
    fireEvent.click(screen.getByRole('option', { name: 'انتخاب دستی' }));

    expect(await screen.findByRole('checkbox', { name: 'عملکرد' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'شرکا' })).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'پروژه‌ها' })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'غیرفعال' })).toBeNull();
  });

  it('localizes homepage source and public-page controls in English', () => {
    useAppStore.setState({ language: 'en' });
    render(
      <HomepageSectionsSettingsEditor
        settings={defaultHomepageSectionsSettings()}
        onChange={vi.fn()}
        selectedHomeSection="projects"
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={vi.fn()}
        showSectionSettings
        showPublicListingLimits
      />,
    );

    expect(screen.getByText('Project portfolio')).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Source selection method' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Select a public page' })).toBeTruthy();
    expect(screen.getByText('Public page display limits')).toBeTruthy();
  });
});
