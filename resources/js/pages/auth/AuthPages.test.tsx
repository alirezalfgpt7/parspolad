import { useEffect, type InputHTMLAttributes } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore.ts';
import { LoginPage } from './AuthPages.tsx';

const apiMocks = vi.hoisted(() => ({ apiRequest: vi.fn() }));

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, apiRequest: apiMocks.apiRequest };
});

vi.mock('../../components/forms/SelfHostedCaptcha.tsx', () => ({
  SelfHostedCaptcha: ({
    registration,
    onKeyChange,
  }: {
    registration: InputHTMLAttributes<HTMLInputElement>;
    onKeyChange: (key: string) => void;
  }) => {
    useEffect(() => onKeyChange('captcha-key'), [onKeyChange]);
    return <input aria-label="Captcha" {...registration} />;
  },
}));

vi.mock('../../components/common/LiveChatWidget.tsx', () => ({
  LiveChatWidget: () => null,
}));

vi.mock('../../components/common/BrandLogo.tsx', () => ({
  BrandLogo: () => <span />,
}));

describe('LoginPage brand text settings', () => {
  beforeEach(() => {
    apiMocks.apiRequest.mockReset();
    useAppStore.setState({
      language: 'fa',
      loading: false,
      bootstrap: {
        company: {
          name_fa: 'پارس پولاد آقایی',
          slogan_fa: 'شعار قدیمی شرکت',
        },
        login: {
          brand_slogan_fa: '',
          brand_slogan_alignment: 'center',
          brand_logo_position: 'top',
          brand_logo_alignment: 'center',
          brand_logo_size: 72,
          badge_text_alignment: 'left',
          title_alignment: 'center',
          subtitle_alignment: 'left',
          enable_bg_slideshow: false,
          enable_particles: false,
        },
        site: { allow_registration: false },
        sliders: [],
      } as never,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('hides an explicitly cleared slogan and applies card alignment and top logo placement', () => {
    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText('شعار قدیمی شرکت')).toBeNull();
    expect(container.querySelector('.login-glass-panel')?.getAttribute('style'))
      .not.toContain('text-align: center');

    const brandLink = screen.getByRole('link', { name: 'پارس پولاد آقایی' });
    expect(brandLink.className).toContain('flex-col');
    expect(brandLink.className).toContain('w-full');
    expect((brandLink as HTMLAnchorElement).style.alignItems).toBe('center');
    expect(brandLink.querySelector('div')?.getAttribute('style'))
      .toContain('width: 72px; height: 72px');
    expect(container.querySelector('h1')?.getAttribute('style')).toContain('text-align: center');
    expect(container.querySelector('.auth-security-badge')?.parentElement?.getAttribute('style'))
      .toContain('justify-content: flex-end');
  });

  it('hides the security badge icon when its localized text is empty', () => {
    const bootstrap = useAppStore.getState().bootstrap;
    useAppStore.setState({
      bootstrap: {
        ...bootstrap,
        login: { ...bootstrap?.login, badge_text_fa: '' },
      } as never,
    });

    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(container.querySelector('.auth-security-badge')).toBeNull();
  });

  it('does not restore the company slogan when the saved login slogan is null', () => {
    const bootstrap = useAppStore.getState().bootstrap;
    useAppStore.setState({
      bootstrap: {
        ...bootstrap,
        company: { ...bootstrap?.company, slogan_fa: 'شعار قدیمی شرکت' },
        login: { ...bootstrap?.login, brand_slogan_fa: null },
      } as never,
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText('شعار قدیمی شرکت')).toBeNull();
  });

  it('shows only the spinner while submitting the login form', async () => {
    apiMocks.apiRequest.mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    const email = await screen.findByPlaceholderText('name@parspooladaghaei.ir');
    const password = screen.getByPlaceholderText('••••••••');
    fireEvent.change(email, { target: { value: 'user@example.test' } });
    fireEvent.change(password, { target: { value: 'valid-password' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Captcha' }), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'ورود به حساب' }));

    const loadingStatus = await screen.findByRole('status', { name: 'در حال ورود...' });
    expect(loadingStatus.querySelector('.lucide-loader-circle.animate-spin')).toBeTruthy();
    expect(loadingStatus.querySelector('.effect-win11-spinner')).toBeNull();
    expect(screen.queryByText('در حال بررسی...')).toBeNull();
  });
});
