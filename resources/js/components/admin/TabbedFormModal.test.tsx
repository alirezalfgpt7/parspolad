import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TabbedFormModal, TabbedFormPanel } from './TabbedFormModal.tsx';

describe('TabbedFormModal', () => {
  it('switches panels without discarding values and submits through the shared footer', () => {
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => event.preventDefault());
    render(
      <TabbedFormModal
        open
        onClose={vi.fn()}
        title="ویرایش"
        tabs={[
          { id: 'details', label: 'اطلاعات' },
          { id: 'files', label: 'فایل‌ها' },
        ]}
        onSubmit={onSubmit}
        submitLabel="ذخیره"
      >
        <TabbedFormPanel id="details">
          <label>
            عنوان
            <input name="title" />
          </label>
        </TabbedFormPanel>
        <TabbedFormPanel id="files">
          <label>
            فایل
            <input name="file" />
          </label>
        </TabbedFormPanel>
      </TabbedFormModal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('max-sm:h-[90dvh]');
    const tabScroller = dialog.querySelector('[role="tablist"]')?.parentElement?.parentElement;
    expect(tabScroller?.className).toContain('overflow-x-auto');
    expect(tabScroller?.className).toContain('overflow-y-hidden');

    const title = screen.getByRole('textbox', { name: 'عنوان' }) as HTMLInputElement;
    fireEvent.change(title, { target: { value: 'محصول نمونه' } });
    fireEvent.click(screen.getByRole('tab', { name: 'فایل‌ها' }));

    expect(title.closest('fieldset')?.disabled).toBe(true);
    const file = screen.getByRole('textbox', { name: 'فایل' });
    expect(file.closest('fieldset')?.disabled).toBe(false);
    fireEvent.change(file, { target: { value: 'catalog.pdf' } });
    fireEvent.submit(screen.getByRole('button', { name: 'ذخیره' }).closest('form')!);

    expect(title.value).toBe('محصول نمونه');
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
