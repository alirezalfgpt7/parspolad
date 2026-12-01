import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomepageContentSettingsEditor } from './HomepageContentSettingsEditor.tsx';

describe('HomepageContentSettingsEditor', () => {
  it('exposes editable text for the homepage track-record section', () => {
    const onChange = vi.fn();
    render(
      <HomepageContentSettingsEditor
        settings={{
          projects_eyebrow_fa: 'کارنامه اجرایی',
          projects_eyebrow_en: 'Track record',
          projects_title_fa: 'پروژه‌های شاخص',
          projects_title_en: 'Selected projects',
          projects_all_fa: 'همه پروژه‌ها',
          projects_all_en: 'All projects',
        }}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'یک سکشن را انتخاب کنید...' }));
    fireEvent.click(screen.getByRole('button', { name: /کارنامهٔ اجرایی/ }));

    const title = screen.getByRole('textbox', { name: 'عنوان کارنامهٔ اجرایی (فارسی)' });
    expect(title).toHaveProperty('value', 'پروژه‌های شاخص');
    fireEvent.change(title, { target: { value: 'کارنامهٔ پروژه‌ها' } });

    expect(onChange).toHaveBeenLastCalledWith({ projects_title_fa: 'کارنامهٔ پروژه‌ها' });
    expect(screen.getByRole('textbox', { name: 'متن دکمهٔ همهٔ پروژه‌ها (فارسی)' })).toHaveProperty('value', 'همه پروژه‌ها');
  });
});
