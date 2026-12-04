import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PublicInfoBar } from './PublicInfoBar.tsx';
import { useAppStore } from '../../store/useAppStore.ts';

describe('PublicInfoBar icon colors', () => {
  beforeEach(() => {
    useAppStore.setState({
      language: 'fa',
      colorMode: 'light',
      previewMode: null,
      bootstrap: {
        company: {},
        site: {
          info_bar_enabled: true,
          info_bar_phone: '06112345678',
          info_bar_phone_sync_with_theme: false,
          info_bar_phone_icon_color: '#16A34A',
          info_bar_phone_hover_color: '#15803D',
          social_links: [
            {
              id: 1,
              name: 'Theme network',
              icon: 'Instagram',
              url: 'https://social.example.test/theme',
              is_active: true,
              sync_with_theme: true,
            },
            {
              id: 2,
              name: 'Custom network',
              icon: 'Linkedin',
              url: 'https://social.example.test/custom',
              is_active: true,
              sync_with_theme: false,
              icon_color: '#2563EB',
              hover_color: '#1D4ED8',
            },
          ],
        },
      } as never,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('uses theme defaults and applies manual phone and social icon colors', () => {
    render(
      <MemoryRouter>
        <PublicInfoBar />
      </MemoryRouter>,
    );

    const themeLink = screen.getByRole('link', { name: 'Theme network' });
    expect(themeLink.style.getPropertyValue('--info-bar-icon-color')).toBe('var(--theme-primary-foreground)');
    expect(themeLink.style.getPropertyValue('--info-bar-icon-hover-color')).toBe('var(--theme-primary-foreground)');

    const customLink = screen.getByRole('link', { name: 'Custom network' });
    expect(customLink.style.getPropertyValue('--info-bar-icon-color')).toBe('#2563EB');
    expect(customLink.style.getPropertyValue('--info-bar-icon-hover-color')).toBe('#1D4ED8');

    const phoneLink = screen.getByRole('link', { name: 'تماس با 06112345678' });
    expect(phoneLink.style.getPropertyValue('--info-bar-icon-color')).toBe('#16A34A');
    expect(phoneLink.style.getPropertyValue('--info-bar-icon-hover-color')).toBe('#15803D');
  });
});
