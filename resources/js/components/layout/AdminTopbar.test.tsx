import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AdminTopbar } from './AdminTopbar.tsx';
import { adminNavItems } from './AdminSidebar.tsx';

vi.mock('../common/BrandLogo.tsx', () => ({
  BrandLogo: ({ placement }: { placement: string }) => (
    <span data-testid="admin-topbar-brand-logo" data-placement={placement} />
  ),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { previewMode: null }) => unknown) => selector({ previewMode: null }),
}));

describe('AdminTopbar', () => {
  afterEach(cleanup);

  const renderTopbar = (onLogout = vi.fn()) => {
    const toggleColorMode = vi.fn();
    const setLanguage = vi.fn();
    const onBack = vi.fn(() => false);
    const onExit = vi.fn();
    const onOpenCommandPalette = vi.fn();
    render(
      <MemoryRouter>
        <AdminTopbar
          user={null}
          language="fa"
          setLanguage={setLanguage}
          colorMode="light"
          toggleColorMode={toggleColorMode}
          currentItem={adminNavItems[0]}
          mobileSidebarOpen={false}
          onToggleMobileSidebar={vi.fn()}
          dockOpposite={false}
          onToggleDock={vi.fn()}
          onLogout={onLogout}
          onBack={onBack}
          onExit={onExit}
          onOpenCommandPalette={onOpenCommandPalette}
        />
      </MemoryRouter>,
    );
    return { onLogout, toggleColorMode, setLanguage, onBack, onExit, onOpenCommandPalette };
  };

  it('groups mobile toolbar actions into a dismissible dropdown', () => {
    const { toggleColorMode, setLanguage } = renderTopbar();

    expect(screen.queryByRole('menu', { name: 'ابزارهای پنل' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'ابزارهای پنل' }));

    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'داشبورد مدیریت' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'رفتن به وب‌سایت' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'اعلان‌ها' })).toBeTruthy();
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'تغییر تم روشن و تیره' }));
    expect(toggleColorMode).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'ابزارهای پنل' }));
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'تغییر زبان (EN)' }));
    expect(setLanguage).toHaveBeenCalledWith('en');
  });

  it('centers the animated sidebar toggle in its mobile control', () => {
    renderTopbar();

    expect(screen.getByTestId('admin-topbar-brand-logo').getAttribute('data-placement')).toBe('about');
    expect(screen.getByRole('link', { name: 'داشبورد' }).getAttribute('href')).toBe('/admin');
    const menuButton = screen.getByRole('button', { name: 'منو' });
    expect(menuButton.className).toContain('inline-flex');
    expect(menuButton.className).toContain('items-center');
    expect(menuButton.className).toContain('justify-center');
  });

  it('opens the admin command palette from the mobile search control', () => {
    const { onOpenCommandPalette } = renderTopbar();

    fireEvent.click(screen.getAllByRole('button', { name: 'جستجو و رفتن به بخش‌های پنل' })[1]);

    expect(onOpenCommandPalette).toHaveBeenCalledOnce();
  });

  it('confirms leaving the panel when there is no previous admin page', () => {
    const { onBack, onExit } = renderTopbar();

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به صفحه قبل' }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog', { name: 'خروج از پنل مدیریت' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'خیر' }));
    expect(onExit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به صفحه قبل' }));
    fireEvent.click(screen.getByRole('button', { name: 'بله، خروج' }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it('closes the mobile action dropdown on Escape and delegates logout', () => {
    const { onLogout } = renderTopbar();
    fireEvent.click(screen.getByRole('button', { name: 'ابزارهای پنل' }));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'ابزارهای پنل' }));
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'خروج از حساب' }));
    expect(onLogout).toHaveBeenCalledOnce();
  });
});
