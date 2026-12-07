import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar.tsx';

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { bootstrap: null }) => unknown) => selector({ bootstrap: null }),
}));

vi.mock('../common/BrandLogo.tsx', () => ({
  BrandLogo: () => <span aria-hidden="true" />,
}));

vi.mock('../ui/ZeroBrokenImage.tsx', () => ({
  ZeroBrokenImage: () => <img alt="" />,
}));

const renderSidebar = (language: 'fa' | 'en' = 'fa', permissions?: string[]) => render(
  <MemoryRouter initialEntries={['/admin/projects']}>
    <AdminSidebar
      user={permissions ? {
        id: 1,
        name: 'مدیر',
        email: 'admin@example.test',
        role: 'admin',
        permissions,
        two_factor_enabled: false,
        is_active: true,
        created_at: '',
      } : null}
      language={language}
      mini={false}
      mobileOpen={false}
      onToggleMini={vi.fn()}
      onCloseMobile={vi.fn()}
      onLogout={vi.fn()}
    />
  </MemoryRouter>,
);

describe('AdminSidebar', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('restores the navigation scroll position after a refresh and saves subsequent scrolling', () => {
    const storageKey = 'ppa_admin_sidebar_scroll_guest';
    window.sessionStorage.setItem(storageKey, '140');

    renderSidebar();
    const nav = screen.getByRole('navigation', { name: 'منوی مدیریت' });
    expect(nav.scrollTop).toBe(140);

    nav.scrollTop = 75;
    fireEvent.scroll(nav);
    expect(window.sessionStorage.getItem(storageKey)).toBe('75');
  });

  it('restores collapsed navigation groups after remounting', () => {
    window.localStorage.setItem('ppa_admin_sidebar_mode', 'advanced');
    const groupLabel = 'محتوا و دارایی‌های سازمان';
    const firstRender = renderSidebar();
    const groupToggle = screen.getByRole('button', { name: new RegExp(groupLabel) });

    fireEvent.click(groupToggle);
    expect(groupToggle.getAttribute('aria-expanded')).toBe('false');
    firstRender.unmount();

    renderSidebar();
    expect(screen.getByRole('button', { name: new RegExp(groupLabel) }).getAttribute('aria-expanded')).toBe('false');
  });

  it('starts in the simple mode with only the active group expanded', () => {
    renderSidebar();

    expect(screen.getByRole('complementary').getAttribute('data-sidebar-mode')).toBe('simple');
    expect(window.localStorage.getItem('ppa_admin_sidebar_simple_group')).toBe('content');
    expect(screen.getByRole('button', { name: /محتوا و دارایی‌های سازمان/ }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: /تنظیمات وب‌سایت/ }).getAttribute('aria-expanded')).toBe('false');
  });

  it('opens a secondary panel for a selected group in simple mode', () => {
    renderSidebar();
    const websiteGroup = screen.getByRole('button', { name: /تنظیمات وب‌سایت/ });

    fireEvent.click(websiteGroup);

    const submenu = screen.getByRole('region', { name: 'تنظیمات وب‌سایت' });
    expect(websiteGroup.getAttribute('aria-expanded')).toBe('true');
    expect(within(submenu).getByRole('link', { name: /اسلایدر صفحه اول/ })).toBeTruthy();
    expect(within(submenu).getByRole('link', { name: /صفحات و مدیریت محتوای سایت/ })).toBeTruthy();
    expect(within(submenu).getByRole('link', { name: /مقادیر فیلدهای پویا/ })).toBeTruthy();
    expect(within(submenu).getByRole('link', { name: /ورود و خروج اکسل/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /صفحات و مدیریت محتوای سایت/ })).toBe(submenu.querySelector('a'));
  });

  it('places website content tools in the website group in advanced mode too', () => {
    window.localStorage.setItem('ppa_admin_sidebar_mode', 'advanced');
    renderSidebar();
    const websiteGroup = screen.getByRole('button', { name: /تنظیمات وب‌سایت/ });

    fireEvent.click(websiteGroup);

    expect(screen.getByRole('link', { name: /صفحات و مدیریت محتوای سایت/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /مقادیر فیلدهای پویا/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /ورود و خروج اکسل/ })).toBeTruthy();
  });

  it('closes the secondary menu when the main menu body is clicked', () => {
    renderSidebar();
    const submenu = screen.getByRole('region', { name: 'محتوا و دارایی‌های سازمان' });

    fireEvent.click(screen.getByRole('navigation', { name: 'منوی مدیریت' }));

    expect(submenu.getAttribute('data-open')).toBe('false');
    expect(submenu.getAttribute('aria-hidden')).toBe('true');
    expect(window.localStorage.getItem('ppa_admin_sidebar_simple_group')).toBe('closed');
  });

  it('starts mobile navigation at the main groups and opens the selected submenu', () => {
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminSidebar
          user={null}
          language="fa"
          mini={false}
          mobileOpen
          onToggleMini={vi.fn()}
          onCloseMobile={vi.fn()}
          onLogout={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('region', { name: 'محتوا و دارایی‌های سازمان' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /تنظیمات وب‌سایت/ }));
    expect(screen.getByRole('region', { name: 'تنظیمات وب‌سایت' })).toBeTruthy();
  });

  it('closes the open mobile drawer from its own control instead of collapsing it', () => {
    const onToggleMini = vi.fn();
    const onCloseMobile = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminSidebar
          user={null}
          language="fa"
          mini={false}
          mobileOpen
          onToggleMini={onToggleMini}
          onCloseMobile={onCloseMobile}
          onLogout={vi.fn()}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'بستن منوی مدیریت' }));

    expect(onCloseMobile).toHaveBeenCalledOnce();
    expect(onToggleMini).not.toHaveBeenCalled();
  });

  it('keeps the sidebar control wired to desktop collapse when the drawer is closed', () => {
    const onToggleMini = vi.fn();
    const onCloseMobile = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminSidebar
          user={null}
          language="fa"
          mini={false}
          mobileOpen={false}
          onToggleMini={onToggleMini}
          onCloseMobile={onCloseMobile}
          onLogout={vi.fn()}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'حالت مینی' }));

    expect(onToggleMini).toHaveBeenCalledOnce();
    expect(onCloseMobile).not.toHaveBeenCalled();
  });

  it.each(['simple', 'advanced'] as const)('keeps mobile menu entries reachable in %s mode', (mode) => {
    if (mode === 'advanced') window.localStorage.setItem('ppa_admin_sidebar_mode', mode);

    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminSidebar
          user={null}
          language="fa"
          mini={false}
          mobileOpen
          onToggleMini={vi.fn()}
          onCloseMobile={vi.fn()}
          onLogout={vi.fn()}
        />
      </MemoryRouter>,
    );

    const sidebar = screen.getByRole('complementary');
    expect(sidebar.getAttribute('data-sidebar-mode')).toBe(mode);
    expect(sidebar.getAttribute('data-mobile-open')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /تنظیمات وب‌سایت/ }));
    expect(screen.getByRole('link', { name: /صفحات و مدیریت محتوای سایت/ })).toBeTruthy();
  });

  it('keeps submenu labels visible when the simple sidebar is collapsed', () => {
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminSidebar
          user={null}
          language="fa"
          mini
          mobileOpen={false}
          onToggleMini={vi.fn()}
          onCloseMobile={vi.fn()}
          onLogout={vi.fn()}
        />
      </MemoryRouter>,
    );

    const submenu = screen.getByRole('region', { name: 'محتوا و دارایی‌های سازمان' });
    expect(within(submenu).getByText('مدیریت پروژه‌ها')).toBeTruthy();
    expect(within(submenu).getByText('مدیریت محصولات')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'محتوا و دارایی‌های سازمان' })).toBeTruthy();
  });

  it('expands matching parent groups when searching and allows switching to advanced mode', () => {
    const sidebar = renderSidebar();

    fireEvent.change(screen.getByRole('searchbox', { name: 'جستجو در منوی مدیریت' }), {
      target: { value: 'مدیریت محصولات' },
    });
    expect(screen.getByRole('button', { name: /محتوا و دارایی‌های سازمان/ }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: /مدیریت محصولات/ })).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'جستجو در منوی مدیریت' }), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'تنظیمات تم و سایدبار' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'سایدبار پیشرفته' }));

    expect(screen.getByRole('complementary').getAttribute('data-sidebar-mode')).toBe('advanced');
    expect(window.localStorage.getItem('ppa_admin_sidebar_mode')).toBe('advanced');
    expect(screen.getByRole('button', { name: /تنظیمات وب‌سایت/ }).getAttribute('aria-expanded')).toBe('true');

    sidebar.unmount();
    renderSidebar();
    expect(screen.getByRole('complementary').getAttribute('data-sidebar-mode')).toBe('advanced');
  });

  it('provides icon-only theme settings and logout actions side by side in the sidebar footer', () => {
    const onLogout = vi.fn();
    const { container } = render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminSidebar
          user={null}
          language="fa"
          mini={false}
          mobileOpen={false}
          onToggleMini={vi.fn()}
          onCloseMobile={vi.fn()}
          onLogout={onLogout}
        />
      </MemoryRouter>,
    );

    const settingsButton = screen.getByRole('button', { name: 'تنظیمات تم و سایدبار' });
    const logoutButton = screen.getByRole('button', { name: 'خروج از حساب' });
    expect(settingsButton.textContent).toBe('');
    expect(logoutButton.textContent).toBe('');
    expect(container.querySelector('.admin-sidebar-footer-actions')?.children).toHaveLength(2);

    fireEvent.click(settingsButton);
    expect(screen.getByRole('menuitem', { name: 'تنظیمات تم' }).getAttribute('href')).toBe('/admin/themes');
    fireEvent.click(logoutButton);
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('exposes dedicated products and articles management routes', () => {
    renderSidebar();
    expect(screen.getByRole('link', { name: /مدیریت محصولات/ }).getAttribute('href')).toBe('/admin/products');
    expect(screen.getByRole('link', { name: /اخبار و مقالات/ }).getAttribute('href')).toBe('/admin/articles');
  });

  it('links the profile card to the profile page and sets sidebar direction from the language', () => {
    renderSidebar('en');
    expect(screen.getByRole('link', { name: 'User profile' }).getAttribute('href')).toBe('/admin/profile');
    expect(screen.getByRole('complementary').getAttribute('dir')).toBe('ltr');
  });

  it('shows the notification center only to users with notification access', () => {
    const withoutAccess = renderSidebar('fa', []);
    expect(screen.queryByRole('link', { name: 'مرکز اعلان‌ها' })).toBeNull();
    withoutAccess.unmount();

    renderSidebar('fa', ['notifications.view']);
    fireEvent.click(screen.getByRole('button', { name: /سیستم و دسترسی/ }));
    expect(screen.getByRole('link', { name: 'مرکز اعلان‌ها' }).getAttribute('href')).toBe('/admin/notifications');
  });
});
