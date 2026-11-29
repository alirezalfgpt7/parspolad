import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CollapsibleThemeCard } from './CollapsibleThemeCard.tsx';

describe('CollapsibleThemeCard', () => {
  it('starts closed by default and lets the user open and close a settings card', () => {
    const { container } = render(
      <CollapsibleThemeCard title="تنظیمات آزمایشی">
        <p>محتوای تنظیمات</p>
      </CollapsibleThemeCard>,
    );
    const details = container.querySelector('details');
    const summary = screen.getByText('تنظیمات آزمایشی');

    expect(details?.open).toBe(false);
    fireEvent.click(summary);
    expect(details?.open).toBe(true);
    fireEvent.click(summary);
    expect(details?.open).toBe(false);
  });

  it('can start open when explicitly requested', () => {
    const { container } = render(
      <CollapsibleThemeCard title="تنظیمات آزمایشی" defaultOpen>
        <p>محتوای تنظیمات</p>
      </CollapsibleThemeCard>,
    );

    expect(container.querySelector('details')?.open).toBe(true);
  });
});
