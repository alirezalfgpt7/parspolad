import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  highlightCommandPaletteSection,
  highlightCommandPaletteTarget,
} from './commandPaletteHighlight.ts';

describe('highlightCommandPaletteTarget', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('shows a corner indicator for 15 seconds, tracks the target, then clears it', () => {
    vi.useFakeTimers();
    const target = document.createElement('input');
    const bounds = vi.spyOn(target, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(10, 20, 80, 40));
    document.body.append(target);

    highlightCommandPaletteTarget(target);
    expect(target.classList.contains('admin-command-palette-highlight')).toBe(true);
    const indicator = document.querySelector<HTMLElement>('.admin-command-palette-indicator');
    expect(indicator?.getAttribute('aria-hidden')).toBe('true');
    expect(indicator?.style.left).toBe('86px');
    expect(indicator?.style.top).toBe('24px');

    bounds.mockReturnValue(new DOMRect(30, 40, 100, 50));
    window.dispatchEvent(new Event('scroll'));
    expect(indicator?.style.left).toBe('126px');
    expect(indicator?.style.top).toBe('44px');

    vi.advanceTimersByTime(14_999);
    expect(target.classList.contains('admin-command-palette-highlight')).toBe(true);
    expect(indicator?.isConnected).toBe(true);

    vi.advanceTimersByTime(1);
    expect(target.classList.contains('admin-command-palette-highlight')).toBe(false);
    expect(indicator?.isConnected).toBe(false);

    bounds.mockRestore();
  });

  it('opens and highlights a matching subsection card', () => {
    vi.useFakeTimers();
    const root = document.createElement('main');
    root.innerHTML = '<details><summary>تنظیمات ظاهری داشبورد</summary><p>تنظیمات</p></details>';
    document.body.append(root);
    const card = root.querySelector<HTMLDetailsElement>('details');
    const summary = root.querySelector<HTMLElement>('summary');

    expect(highlightCommandPaletteSection(root, 'تنظیمات ظاهری داشبورد')).toBe(summary);
    expect(card?.open).toBe(true);
    expect(summary?.classList.contains('admin-command-palette-highlight')).toBe(true);
    vi.advanceTimersByTime(15_000);
  });

  it('activates and highlights a matching tab', () => {
    vi.useFakeTimers();
    const root = document.createElement('main');
    root.innerHTML = '<button role="tab" aria-selected="false">مدیران و کارکنان</button>';
    document.body.append(root);
    const tab = root.querySelector<HTMLButtonElement>('[role="tab"]');
    tab?.addEventListener('click', () => tab.setAttribute('aria-selected', 'true'));

    expect(highlightCommandPaletteSection(root, 'مدیران و کارکنان')).toBe(tab);
    expect(tab?.getAttribute('aria-selected')).toBe('true');
    expect(tab?.classList.contains('admin-command-palette-highlight')).toBe(true);
    vi.advanceTimersByTime(15_000);
  });

  it('clears the previous marker immediately when a new target is highlighted', () => {
    vi.useFakeTimers();
    const previousTarget = document.createElement('button');
    const nextTarget = document.createElement('button');
    document.body.append(previousTarget, nextTarget);

    highlightCommandPaletteTarget(previousTarget);
    const previousIndicator = document.querySelector('.admin-command-palette-indicator');
    highlightCommandPaletteTarget(nextTarget);

    expect(previousTarget.classList.contains('admin-command-palette-highlight')).toBe(false);
    expect(previousIndicator?.isConnected).toBe(false);
    expect(nextTarget.classList.contains('admin-command-palette-highlight')).toBe(true);
    expect(document.querySelectorAll('.admin-command-palette-indicator')).toHaveLength(1);

    vi.advanceTimersByTime(15_000);
  });
});
