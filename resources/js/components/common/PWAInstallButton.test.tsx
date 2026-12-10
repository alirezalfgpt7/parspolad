import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../../store/useAppStore.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

describe('PWAInstallButton', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    useAppStore.setState({ language: 'fa' });
  });

  it('keeps the footer install action visible and gives manual install steps when no prompt is available', () => {
    render(<PWAInstallButton />);

    fireEvent.click(screen.getByRole('button', { name: 'نصب نسخه وب‌اپلیکیشن' }));
    expect(screen.getByRole('dialog', { name: 'نصب وب‌اپلیکیشن' })).toBeTruthy();
    expect(screen.getByText(/منوی مرورگر را باز کنید/)).toBeTruthy();
  });

  it('uses the browser installation prompt when the browser provides one', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    const beforeInstallEvent = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
    });

    render(<PWAInstallButton />);
    act(() => {
      window.dispatchEvent(beforeInstallEvent);
    });
    fireEvent.click(screen.getByRole('button', { name: 'نصب نسخه وب‌اپلیکیشن' }));

    expect(prompt).toHaveBeenCalledOnce();
  });

  it('hides the install action after the browser confirms installation', () => {
    render(<PWAInstallButton />);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(screen.queryByRole('button', { name: 'نصب نسخه وب‌اپلیکیشن' })).toBeNull();
  });
});
