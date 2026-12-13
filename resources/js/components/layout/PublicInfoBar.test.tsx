import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicInfoBar } from './PublicInfoBar.tsx';
import { PublicSocialLinks } from '../common/PublicSocialLinks.tsx';
import { useAppStore } from '../../store/useAppStore.ts';

const pwaMock = vi.hoisted(() => ({ isPWA: false }));

vi.mock('../../hooks/usePWAInstall.ts', () => ({
  usePWAInstall: () => pwaMock,
}));

describe('PublicInfoBar icon colors', () => {
  beforeEach(() => {
    pwaMock.isPWA = false;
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

  it('keeps the clock and display controls visible on mobile and aligns them by language direction', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <PublicInfoBar />
      </MemoryRouter>,
    );

    const infoBar = container.querySelector('.public-info-bar');
    expect(infoBar?.getAttribute('dir')).toBe('rtl');
    expect(infoBar?.classList.contains('hidden')).toBe(false);
    expect(container.querySelector('.public-info-contact')?.classList.contains('hidden')).toBe(true);
    expect(screen.getByLabelText('تغییر تم روشن و تیره')).toBeTruthy();
    expect(screen.getByLabelText('Switch to English')).toBeTruthy();
    expect(screen.getByLabelText(/ساعت/)).toBeTruthy();
    expect(screen.getByLabelText('تغییر تم روشن و تیره').className).toContain('public-info-bar-round-control');
    expect(screen.getByLabelText('Switch to English').className).toContain('rounded-full');

    useAppStore.setState({ language: 'en' });
    rerender(
      <MemoryRouter>
        <PublicInfoBar />
      </MemoryRouter>,
    );
    expect(container.querySelector('.public-info-bar')?.getAttribute('dir')).toBe('ltr');
  });

  it('marks the shared info bar as mobile-only when used on secondary public pages', () => {
    const { container } = render(
      <MemoryRouter>
        <PublicInfoBar mobileOnly />
      </MemoryRouter>,
    );

    expect(container.querySelector('.public-info-bar')?.classList.contains('public-info-bar--mobile-only')).toBe(true);
  });

  it('explains that the installed app must be closed with device controls', () => {
    pwaMock.isPWA = true;
    render(
      <MemoryRouter>
        <PublicInfoBar />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'خروج از برنامه' }));
    expect(screen.getByRole('dialog', { name: 'خروج از برنامه' })).toBeTruthy();
    expect(screen.getByText(/مرورگر اجازهٔ بستن برنامه از داخل صفحه را نمی‌دهد/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'متوجه شدم' }));
    expect(screen.queryByRole('dialog', { name: 'خروج از برنامه' })).toBeNull();
  });

  it('reuses active configured social links in the footer with footer theme colors', () => {
    render(<PublicSocialLinks variant="footer" className="mobile-social-links" />);

    const themeLink = screen.getByRole('link', { name: 'Theme network' });
    expect(themeLink.classList.contains('public-footer-social')).toBe(true);
    expect(themeLink.style.getPropertyValue('--info-bar-icon-color')).toBe('var(--theme-footer-text)');
    expect(themeLink.style.getPropertyValue('--info-bar-icon-hover-color')).toBe('var(--theme-footer-accent)');

    const customLink = screen.getByRole('link', { name: 'Custom network' });
    expect(customLink.style.getPropertyValue('--info-bar-icon-color')).toBe('#2563EB');
    expect(screen.getByRole('navigation', { name: 'شبکه‌های اجتماعی' }).classList.contains('mobile-social-links')).toBe(true);
  });

  it('respects the existing setting that disables the information bar and its social links', () => {
    useAppStore.setState({
      bootstrap: {
        company: {},
        site: { info_bar_enabled: false, social_links: [{ id: 1, name: 'Hidden', url: 'https://social.example.test', icon: 'Instagram', is_active: true }] },
      } as never,
    });

    const { container } = render(<PublicSocialLinks variant="footer" />);
    expect(container.querySelector('nav')).toBeNull();
  });
});
