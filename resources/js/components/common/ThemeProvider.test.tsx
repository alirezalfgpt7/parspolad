import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeAdminPage } from '../../pages/admin/ThemeAdminPage.tsx';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { ThemePreset, ThemeSettings } from '../../types/index.ts';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_LANDING_HEADER_SETTINGS,
  DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
  DEFAULT_THEME_PALETTE,
  FONT_CSS_MAP,
} from '../../utils/brandingDefaults.ts';
import { ThemeProvider } from './ThemeProvider.tsx';

vi.mock('../../services/api.ts', () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

function makeThemeSettings(defaultMode: 'light' | 'dark' = 'light'): ThemeSettings {
  return {
    active_preset_slug: 'industrial-red',
    default_mode: defaultMode,
    design_style: 'modern',
    button_shape: 'rounded',
    button_effect: 'shimmer',
    active_palette: { ...DEFAULT_THEME_PALETTE },
    landing_theme_enabled: true,
    landing_design_style: 'modern',
    landing_button_shape: 'rounded',
    landing_button_effect: 'shimmer',
    landing_header_settings: { ...DEFAULT_LANDING_HEADER_SETTINGS },
    public_page_title_settings: { ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS },
    landing_palette: { ...DEFAULT_THEME_PALETTE },
    admin_design_style: 'modern',
    admin_button_shape: 'rounded',
    admin_button_effect: 'shimmer',
    admin_palette: { ...DEFAULT_THEME_PALETTE },
  };
}

describe('ThemeProvider & Theme Studio behavior', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-color-mode');
    document.documentElement.style.cssText = '';
    useAppStore.setState({
      loading: false,
      colorMode: 'light',
      bootstrap: null,
      previewTheme: null,
      previewScope: null,
      previewMode: null,
    });
    vi.clearAllMocks();
  });

  it('applies server default_mode "dark" on bootstrap when localStorage has no saved ppa_mode', async () => {
    mockedApiRequest.mockResolvedValueOnce({
      theme: makeThemeSettings('dark'),
      presets: [],
      menus: [],
      sliders: [],
      kpis: [],
      banners: [],
      categories: [],
      partners: [],
      services: [],
      pages: [],
      company: {} as never,
      map: {} as never,
      seo: {} as never,
      site: {} as never,
      is_authenticated: false,
    });

    await act(async () => {
      await useAppStore.getState().fetchBootstrap();
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <div>Themed Content</div>
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(useAppStore.getState().colorMode).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.dataset.colorMode).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--theme-bg')).not.toBe('');
    expect(document.documentElement.style.getPropertyValue('--landing-header-bg'))
      .not.toBe(DEFAULT_THEME_PALETTE.headerBg);
  });

  it('keeps a landing-scope preview out of the admin panel while updating header preview tokens', () => {
    const savedTheme = makeThemeSettings();
    savedTheme.admin_palette = { ...DEFAULT_THEME_PALETTE, primary: '#0F4C81' };
    const pendingTheme = makeThemeSettings();
    pendingTheme.landing_palette = { ...DEFAULT_THEME_PALETTE, headerBg: '#123456' };

    useAppStore.setState({
      bootstrap: { theme: savedTheme } as never,
      previewTheme: pendingTheme,
      previewScope: 'landing',
    });

    render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <ThemeProvider>
          <div>Admin Theme Editor</div>
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(document.documentElement.dataset.themeScope).toBe('admin');
    expect(document.documentElement.style.getPropertyValue('--theme-primary')).toBe('#0F4C81');
    expect(document.documentElement.style.getPropertyValue('--landing-header-bg')).toBe('#123456');
  });

  it('applies independent admin and sidebar font sizes and families', () => {
    useAppStore.setState({
      bootstrap: {
        theme: makeThemeSettings(),
        appearance: {
          ...DEFAULT_APPEARANCE_SETTINGS,
          font_admin: 'lalezar',
          font_sidebar_simple: 'ibm-plex-arabic',
          font_size_admin: 17,
          font_size_admin_mobile: 15,
          font_size_admin_heading: 23,
          font_size_admin_heading_mobile: 16,
          font_size_sidebar_simple: 15,
        },
      } as never,
    });

    render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <ThemeProvider>
          <div>Admin Theme Editor</div>
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(document.documentElement.style.getPropertyValue('--font-active')).toBe(FONT_CSS_MAP.lalezar);
    expect(document.documentElement.style.getPropertyValue('--font-size-base')).toBe('17px');
    expect(document.documentElement.style.getPropertyValue('--font-size-base-mobile')).toBe('15px');
    expect(document.documentElement.style.getPropertyValue('--font-size-admin-heading')).toBe('23px');
    expect(document.documentElement.style.getPropertyValue('--font-size-admin-heading-mobile')).toBe('16px');
    expect(document.documentElement.style.getPropertyValue('--font-sidebar-simple')).toBe(FONT_CSS_MAP['ibm-plex-arabic']);
    expect(document.documentElement.style.getPropertyValue('--font-size-sidebar-simple')).toBe('15px');
  });

  it('applies the independent public card-title size', () => {
    useAppStore.setState({
      bootstrap: {
        theme: makeThemeSettings(),
        appearance: { ...DEFAULT_APPEARANCE_SETTINGS, font_size_card_title: 19 },
      } as never,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <div>Themed Content</div>
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(document.documentElement.style.getPropertyValue('--font-size-card-title')).toBe('19px');
  });

  it('previews landing header controls without changing the admin theme', async () => {
    const savedTheme = makeThemeSettings();
    savedTheme.admin_palette = { ...DEFAULT_THEME_PALETTE, primary: '#0F4C81' };
    mockedApiRequest.mockResolvedValueOnce({
      settings: savedTheme,
      presets: [],
    });

    useAppStore.setState({ bootstrap: { theme: savedTheme } as never });
    render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <ThemeProvider>
          <ThemeAdminPage />
        </ThemeProvider>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: /لندینگ/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'گردی گوشه‌های هدر' }), {
      target: { value: '27' },
    });

    expect(useAppStore.getState().previewTheme?.landing_header_settings.radius).toBe(27);
    expect(document.documentElement.dataset.themeScope).toBe('admin');
    expect(document.documentElement.style.getPropertyValue('--theme-primary')).toBe('#0F4C81');

    fireEvent.click(screen.getByRole('button', { name: 'دستی' }));
    fireEvent.change(screen.getByLabelText('پس‌زمینه نوار اطلاعات'), {
      target: { value: '#112233' },
    });

    const previewTheme = useAppStore.getState().previewTheme;
    expect(previewTheme?.landing_header_settings.color_source).toBe('custom');
    expect(previewTheme?.landing_header_settings.info_bar_background_color).toBe('#112233');
    expect(previewTheme?.landing_palette.headerBg).toBe(DEFAULT_THEME_PALETTE.headerBg);
    expect(document.documentElement.style.getPropertyValue('--landing-info-bar-bg')).toBe('#112233');
    expect(document.documentElement.style.getPropertyValue('--theme-primary')).toBe('#0F4C81');
  });

  it('previews public page title settings in the public pages scope', async () => {
    const savedTheme = makeThemeSettings();
    mockedApiRequest.mockResolvedValueOnce({
      settings: savedTheme,
      presets: [],
    });

    useAppStore.setState({ bootstrap: { theme: savedTheme } as never });
    render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <ThemeProvider>
          <ThemeAdminPage />
        </ThemeProvider>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: /صفحات عمومی/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'گردی گوشه‌های سربرگ صفحات عمومی' }), {
      target: { value: '36' },
    });

    expect(useAppStore.getState().previewTheme?.public_page_title_settings.radius).toBe(36);
  });

  it('toggles colorMode cleanly between dark and light even when previewMode was active', () => {
    useAppStore.setState({
      colorMode: 'light',
      previewTheme: makeThemeSettings('light'),
      previewMode: 'dark',
    });

    render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <ThemeProvider>
          <div>Admin Preview</div>
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => {
      useAppStore.getState().toggleColorMode();
    });

    expect(useAppStore.getState().colorMode).toBe('light');
    expect(useAppStore.getState().previewMode).toBeNull();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.dataset.colorMode).toBe('light');

    act(() => {
      useAppStore.getState().toggleColorMode();
    });

    expect(useAppStore.getState().colorMode).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.dataset.colorMode).toBe('dark');
  });

  it('renders rectangular Theme Studio preset previews without circular wrapper classes', async () => {
    const presets: ThemePreset[] = [
      {
        id: 1,
        slug: 'industrial-red',
        name_fa: 'قرمز صنعتی',
        name_en: 'Industrial Red',
        is_default: true,
        design_style: 'modern',
        button_shape: 'rounded',
        button_effect: 'shimmer',
        palette: { ...DEFAULT_THEME_PALETTE },
      },
      {
        id: 2,
        slug: 'navy-amber',
        name_fa: 'سرمه‌ای و کهربایی',
        name_en: 'Navy & Amber',
        is_default: false,
        design_style: 'industrial',
        button_shape: 'square',
        button_effect: 'plain',
        palette: {
          ...DEFAULT_THEME_PALETTE,
          primary: '#0F4C81',
          accent: '#F59E0B',
          buttonBg: '#0F4C81',
        },
      },
    ];

    mockedApiRequest.mockResolvedValueOnce({
      settings: makeThemeSettings('light'),
      presets,
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <ThemeProvider>
          <ThemeAdminPage />
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('قرمز صنعتی')).toBeTruthy();
    });

    const presetCards = container.querySelectorAll('.theme-preset-card');
    expect(presetCards).toHaveLength(2);

    presetCards.forEach((card) => {
      expect(card.className).not.toContain('rounded-full');
      const preview = card.querySelector('.theme-preset-preview');
      const miniHeader = card.querySelector('.theme-preset-mini-header');
      const miniCard = card.querySelector('.theme-preset-mini-card');
      const iconBadge = card.querySelector('.theme-preset-icon');

      expect(preview).not.toBeNull();
      expect(miniHeader).not.toBeNull();
      expect(miniCard).not.toBeNull();
      expect(iconBadge).not.toBeNull();
      expect(preview?.className).not.toContain('rounded-full');
      expect(iconBadge?.className).not.toContain('rounded-full');
    });

    fireEvent.click(presetCards[1]);
    expect(useAppStore.getState().previewTheme?.admin_palette.primary).toBe('#0F4C81');
  });
});
