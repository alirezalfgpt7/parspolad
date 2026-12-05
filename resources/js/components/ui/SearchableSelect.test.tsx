import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchableSelect } from './SearchableSelect.tsx';

describe('SearchableSelect', () => {
  it('renders portaled options outside an overflow-clipping parent and still selects them', () => {
    const onChange = vi.fn();
    const { container } = render(
      <div className="overflow-x-auto">
        <SearchableSelect
          portal
          ariaLabel="وضعیت پیگیری"
          value="new"
          onChange={onChange}
          options={[
            { value: 'new', label: 'جدید' },
            { value: 'reviewed', label: 'بررسی‌شده' },
          ]}
        />
      </div>,
    );

    const trigger = screen.getByRole('combobox', { name: 'وضعیت پیگیری' });
    expect(trigger.className).toContain('bg-(--theme-surface-muted)');
    expect(trigger.style.backgroundColor).toBe(
      'color-mix(in srgb, var(--theme-surface-muted) 60%, var(--theme-border-strong))',
    );
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(120, 100, 200, 40));
    fireEvent.click(trigger);

    const option = screen.getByRole('option', { name: 'بررسی‌شده' });
    const popover = option.closest('[role="listbox"]')?.parentElement;
    expect(container.contains(option)).toBe(false);
    expect(popover?.style.zIndex).toBe('1050');
    expect(popover?.style.left).toBe('120px');
    expect(popover?.style.width).toBe('200px');
    expect(popover?.className).toContain('bg-(--theme-surface)');
    expect(popover?.className).not.toContain('bg-(--theme-surface-muted)');

    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith('reviewed');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
