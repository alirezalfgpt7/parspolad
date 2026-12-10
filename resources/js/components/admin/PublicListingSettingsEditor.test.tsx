import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPublicListingLimits } from '../../utils/homepageSections.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { PublicListingSettingsEditor } from './PublicListingSettingsEditor.tsx';

describe('PublicListingSettingsEditor', () => {
  afterEach(() => {
    cleanup();
    useAppStore.setState({ language: 'fa' });
  });

  it('updates per-page counts for each dynamic public listing', () => {
    const limits = defaultPublicListingLimits();
    expect(new Set(Object.values(limits))).toEqual(new Set([9]));
    const onChange = vi.fn();
    render(<PublicListingSettingsEditor limits={limits} onChange={onChange} />);

    fireEvent.click(screen.getByRole('combobox', { name: 'انتخاب صفحهٔ عمومی' }));
    fireEvent.change(screen.getByPlaceholderText('جستجو ...'), {
      target: { value: 'صفحهٔ محصولات' },
    });
    fireEvent.click(screen.getByRole('option', { name: /صفحهٔ محصولات/ }));

    const pageSize = screen.getByRole('spinbutton', { name: 'تعداد نمایش در هر صفحه' });
    expect(pageSize).toHaveProperty('value', '9');
    fireEvent.change(pageSize, { target: { value: '7' } });

    expect(onChange).toHaveBeenCalledWith({ ...limits, products: 7 });
  });

  it('localizes the public listing controls', () => {
    useAppStore.setState({ language: 'en' });
    render(<PublicListingSettingsEditor limits={defaultPublicListingLimits()} onChange={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Public listing page size' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Select a public page' })).toBeTruthy();
  });
});
