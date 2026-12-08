import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultHomepageSectionsSettings } from '../../utils/homepageSections.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { HomepageContentSettingsEditor } from './HomepageContentSettingsEditor.tsx';

describe('HomepageContentSettingsEditor', () => {
  afterEach(() => {
    cleanup();
    useAppStore.setState({ language: 'fa' });
  });

  const spotlightPage = {
    id: 1,
    slug: 'home-spotlight',
    title_fa: 'خانه',
    title_en: 'Home',
    subtitle_fa: '',
    subtitle_en: '',
    content_fa: '<p>توضیحات فعلی</p>',
    content_en: '<p>Existing description</p>',
    meta_title: '',
    meta_description: '',
    metadata: {
      capabilities_title_fa: 'چرخهٔ مهندسی',
      image_url: '/images/factory.jpg',
    },
    updated_at: '',
  };

  it('exposes editable text for the homepage track-record section', () => {
    const onChange = vi.fn();
    const onSectionSelected = vi.fn();
    const props = {
      settings: {
        projects_eyebrow_fa: 'کارنامه اجرایی',
        projects_eyebrow_en: 'Track record',
        projects_title_fa: 'پروژه‌های شاخص',
        projects_title_en: 'Selected projects',
        projects_all_fa: 'همه پروژه‌ها',
        projects_all_en: 'All projects',
      },
      onChange,
      homeSections: defaultHomepageSectionsSettings(),
      onHomeSectionsChange: vi.fn(),
      spotlightPage,
      onSpotlightPageChange: vi.fn(),
      onSectionSelected,
    };
    const { rerender } = render(
      <HomepageContentSettingsEditor
        {...props}
        selectedSection=""
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب سکشن صفحهٔ خانه' }));
    const projectOption = screen.getAllByRole('option')
      .find((option) => option.textContent?.trim().startsWith('کارنامهٔ اجرایی'));
    if (!projectOption) throw new Error('Homepage projects section option was not found.');
    fireEvent.click(projectOption);
    expect(onSectionSelected).toHaveBeenCalledWith('projects');
    rerender(<HomepageContentSettingsEditor {...props} selectedSection="projects" />);

    const title = screen.getByRole('textbox', { name: 'عنوان کارنامهٔ اجرایی (فارسی)' });
    expect(title).toHaveProperty('value', 'پروژه‌های شاخص');
    fireEvent.change(title, { target: { value: 'کارنامهٔ پروژه‌ها' } });

    expect(onChange).toHaveBeenLastCalledWith({ projects_title_fa: 'کارنامهٔ پروژه‌ها' });
    expect(screen.getByRole('textbox', { name: 'متن دکمهٔ همهٔ پروژه‌ها (فارسی)' })).toHaveProperty('value', 'همه پروژه‌ها');
  });

  it('edits homepage capabilities copy and the indigenous-manufacturing description in this panel', () => {
    const onSpotlightPageChange = vi.fn();
    const props = {
      settings: {},
      onChange: vi.fn(),
      homeSections: defaultHomepageSectionsSettings(),
      onHomeSectionsChange: vi.fn(),
      spotlightPage,
      onSpotlightPageChange,
      onSectionSelected: vi.fn(),
    };
    const { rerender } = render(
      <HomepageContentSettingsEditor
        {...props}
        selectedSection=""
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب سکشن صفحهٔ خانه' }));
    fireEvent.click(screen.getByRole('option', { name: /توانمندی‌های مهندسی/ }));
    rerender(<HomepageContentSettingsEditor {...props} selectedSection="capabilities" />);

    fireEvent.click(screen.getByRole('checkbox', { name: 'نمایش این سکشن در صفحهٔ خانه' }));
    expect(props.onHomeSectionsChange).toHaveBeenCalledWith({
      ...defaultHomepageSectionsSettings(),
      services: { ...defaultHomepageSectionsSettings().services, enabled: false },
    });
    expect(onSpotlightPageChange).toHaveBeenLastCalledWith({
      ...spotlightPage,
      metadata: {
        ...spotlightPage.metadata,
        home_section_visibility: { capabilities: false },
      },
    });

    const title = screen.getByRole('textbox', { name: 'عنوان توانمندی‌ها (فارسی)' });
    expect(title).toHaveProperty('value', 'چرخهٔ مهندسی');
    fireEvent.change(title, { target: { value: 'طراحی تا تولید' } });
    expect(onSpotlightPageChange).toHaveBeenLastCalledWith({
      ...spotlightPage,
      metadata: { ...spotlightPage.metadata, capabilities_title_fa: 'طراحی تا تولید' },
    });

    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب سکشن صفحهٔ خانه' }));
    fireEvent.click(screen.getByRole('option', { name: /بخش معرفی صفحهٔ خانه/ }));
    rerender(<HomepageContentSettingsEditor {...props} selectedSection="introduction" />);
    expect(screen.getByRole('textbox', { name: 'توضیحات بخش معرفی (فارسی)' }).textContent)
      .toContain('توضیحات فعلی');
    expect(screen.getByDisplayValue('/images/factory.jpg')).toBeTruthy();
  });

  it('restores the built-in background artwork for performance and capabilities', () => {
    const onChange = vi.fn();
    const props = {
      settings: {
        performance_background_url: '/images/performance.jpg',
        capabilities_background_url: '/images/capabilities.jpg',
      },
      onChange,
      homeSections: defaultHomepageSectionsSettings(),
      onHomeSectionsChange: vi.fn(),
      spotlightPage,
      onSpotlightPageChange: vi.fn(),
      onSectionSelected: vi.fn(),
    };
    const { rerender } = render(
      <HomepageContentSettingsEditor {...props} selectedSection="performance" />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به تصویرسازی پیش‌فرض' }));
    expect(onChange).toHaveBeenLastCalledWith({ performance_background_url: '' });

    rerender(<HomepageContentSettingsEditor {...props} selectedSection="capabilities" />);
    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به تصویرسازی پیش‌فرض' }));
    expect(onChange).toHaveBeenLastCalledWith({ capabilities_background_url: '' });
  });

  it('localizes homepage section controls and labels in English', () => {
    useAppStore.setState({ language: 'en' });
    render(
      <HomepageContentSettingsEditor
        settings={{}}
        onChange={vi.fn()}
        homeSections={defaultHomepageSectionsSettings()}
        onHomeSectionsChange={vi.fn()}
        spotlightPage={spotlightPage}
        onSpotlightPageChange={vi.fn()}
        selectedSection="performance"
        onSectionSelected={vi.fn()}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Select a homepage section' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Performance metrics' })).toBeTruthy();
    expect(screen.getByLabelText('Show this section on the homepage')).toBeTruthy();
    expect(screen.getByText('Metrics background image')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Title (Persian)' })).toBeTruthy();
  });
});
