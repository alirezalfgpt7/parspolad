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

    fireEvent.click(screen.getByRole('combobox', { name: 'وضعیت پیگیری' }));

    const option = screen.getByRole('option', { name: 'بررسی‌شده' });
    expect(container.contains(option)).toBe(false);

    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith('reviewed');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
