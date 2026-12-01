import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  defaultHomepageSectionsSettings,
  defaultPublicListingLimits,
} from '../../utils/homepageSections.ts';
import { HomepageSectionsSettingsEditor } from './HomepageSectionsSettingsEditor.tsx';

describe('HomepageSectionsSettingsEditor', () => {
  it('searches public pages and edits their per-page display count', () => {
    const onChange = vi.fn();
    const onPublicListingLimitsChange = vi.fn();
    const { container } = render(
      <HomepageSectionsSettingsEditor
        settings={defaultHomepageSectionsSettings()}
        onChange={onChange}
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={onPublicListingLimitsChange}
      />,
    );

    expect(screen.queryByRole('checkbox', { name: 'نمایش این بخش در صفحهٔ خانه' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب کنید...' }));
    expect(container.querySelector('.theme-popover ul li button')?.textContent).toContain('شاخص‌های عملکرد');
    fireEvent.click(screen.getByRole('button', { name: /شاخص‌های عملکرد/ }));
    fireEvent.click(screen.getByRole('button', { name: /شاخص‌های عملکرد/ }));
    fireEvent.click(screen.getByRole('button', { name: /زنجیرهٔ محصولات/ }));

    const enabled = screen.getByRole('checkbox', { name: 'نمایش این بخش در صفحهٔ خانه' });
    expect(enabled).toHaveProperty('checked', true);
    fireEvent.click(enabled);
    expect(onChange).toHaveBeenCalledWith({
      ...defaultHomepageSectionsSettings(),
      products: { ...defaultHomepageSectionsSettings().products, enabled: false },
    });

    fireEvent.click(screen.getByRole('button', { name: /زنجیرهٔ محصولات/ }));
    fireEvent.change(screen.getByPlaceholderText('جست‌وجوی بخش‌ها و صفحه‌ها...'), {
      target: { value: 'صفحهٔ محصولات' },
    });
    fireEvent.click(screen.getByRole('button', { name: /صفحهٔ محصولات/ }));

    const pageSize = screen.getByRole('spinbutton', { name: 'تعداد نمایش در هر صفحه' });
    expect(pageSize).toHaveProperty('value', '12');
    fireEvent.change(pageSize, { target: { value: '7' } });

    expect(onPublicListingLimitsChange).toHaveBeenCalledWith({
      ...defaultPublicListingLimits(),
      products: 7,
    });
  });

  it('lists and edits the homepage track-record section', () => {
    const onChange = vi.fn();
    render(
      <HomepageSectionsSettingsEditor
        settings={defaultHomepageSectionsSettings()}
        onChange={onChange}
        publicListingLimits={defaultPublicListingLimits()}
        onPublicListingLimitsChange={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'انتخاب کنید...' }));
    fireEvent.click(screen.getByRole('button', { name: /کارنامهٔ اجرایی/ }));

    expect(screen.getByRole('checkbox', { name: 'نمایش این بخش در صفحهٔ خانه' })).toHaveProperty('checked', true);
    const limit = screen.getByRole('spinbutton', { name: 'تعداد نمایش' });
    expect(limit).toHaveProperty('value', '6');
    fireEvent.change(limit, { target: { value: '4' } });

    expect(onChange).toHaveBeenLastCalledWith({
      ...defaultHomepageSectionsSettings(),
      projects: { ...defaultHomepageSectionsSettings().projects, limit: 4 },
    });
  });
});
