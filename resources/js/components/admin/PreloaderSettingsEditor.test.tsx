import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PreloaderSettingsEditor } from './PreloaderSettingsEditor.tsx';
import { DEFAULT_PRELOADER_SETTINGS } from '../../utils/brandingDefaults.ts';

describe('PreloaderSettingsEditor', () => {
  it('lets the internal loader preview grow with an enlarged logo', () => {
    const settings = {
      ...DEFAULT_PRELOADER_SETTINGS,
      internal: {
        ...DEFAULT_PRELOADER_SETTINGS.internal,
        logo_size_desktop: 256,
      },
    };
    const { container } = render(<PreloaderSettingsEditor settings={settings} onChange={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'لود داخلی بخش‌ها' }));

    const loader = screen.getByRole('status');
    const preview = loader.parentElement;
    const logo = container.querySelector<HTMLElement>('.effect-preloader-logo-frame');
    expect(logo?.style.width).toBe('256px');
    expect(preview?.style.height).toBe('');
    expect(preview?.classList.contains('overflow-hidden')).toBe(false);
    expect(preview?.classList.contains('overflow-visible')).toBe(true);
  });
});
