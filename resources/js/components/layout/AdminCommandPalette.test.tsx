import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { AdminCommandPalette } from './AdminCommandPalette.tsx';
import { adminNavItems } from './AdminSidebar.tsx';
import { adminDeepCommands, scoreAdminCommand } from './adminCommandCatalog.ts';
import { CollapsibleThemeCard } from '../admin/theme/CollapsibleThemeCard.tsx';
import { SearchableSelect } from '../ui/SearchableSelect.tsx';
import type { User } from '../../types/index.ts';

const LocationProbe = () => {
  const location = useLocation();
  return (
    <>
      <output data-testid="location">{location.pathname}</output>
      <output data-testid="location-state">{JSON.stringify(location.state)}</output>
    </>
  );
};

const adminUser: User = {
  id: 1,
  name: 'مدیر',
  email: 'admin@example.test',
  role: 'admin',
  permissions: [],
  two_factor_enabled: false,
  is_active: true,
  created_at: '',
};

const renderPalette = (onClose = vi.fn(), user: User | null = adminUser) => render(
  <MemoryRouter initialEntries={['/admin']}>
    <AdminCommandPalette
      open
      user={user}
      language="fa"
      onOpen={vi.fn()}
      onClose={onClose}
    />
    <LocationProbe />
  </MemoryRouter>,
);

describe('AdminCommandPalette', () => {
  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
    document.body.style.overscrollBehavior = '';
  });

  it('keeps deep-command routes valid and command identifiers unique', () => {
    const ids = adminDeepCommands.map((command) => command.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const command of adminDeepCommands) {
      expect(adminNavItems.some((item) => item.to === command.route)).toBe(true);
    }
  });

  it('finds Persian typos and adjacent transpositions without fuzzy-matching unrelated terms', () => {
    const exactScore = scoreAdminCommand('تنظیمات', ['تنظیمات']);
    const typoScore = scoreAdminCommand('تنظمات', ['تنظیمات']);
    const transposedScore = scoreAdminCommand('تنظمیات', ['تنظیمات']);

    expect(exactScore).toBeGreaterThan(0);
    expect(typoScore).toBeLessThan(0);
    expect(transposedScore).toBeLessThan(0);
    expect(scoreAdminCommand('تنظمات', ['کاربران'])).toBeNull();
  });

  it('suggests settings for the common Persian misspelling تنظمات', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'تنظمات' } });

    const similarGroup = screen.getByRole('group', { name: 'واژه‌های نزدیک' });
    expect(similarGroup.textContent).toContain('تنظیمات');
    expect(screen.queryByRole('group', { name: 'مطابقت‌های دقیق' })).toBeNull();
  });

  it('shows exact matches before nearby spelling suggestions', () => {
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <div className="admin-shell">
          <main>
            <button type="button" role="tab" aria-selected="false">کاربرن</button>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={vi.fn()}
        />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'کاربران' } });

    const exactGroup = screen.getByRole('group', { name: 'مطابقت‌های دقیق' });
    const similarGroup = screen.getByRole('group', { name: 'واژه‌های نزدیک' });
    expect(exactGroup.compareDocumentPosition(similarGroup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(similarGroup.textContent).toContain('کاربرن');
  });

  it('opens with Ctrl+K and restores focus and scrolling when dismissed', () => {
    const Harness = () => {
      const [open, setOpen] = useState(false);
      return (
        <MemoryRouter>
          <button type="button" onClick={() => setOpen(true)}>Open palette</button>
          <AdminCommandPalette
            open={open}
            user={adminUser}
            language="fa"
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
          />
        </MemoryRouter>
      );
    };
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open palette' });
    trigger.focus();
    const shortcut = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    act(() => trigger.dispatchEvent(shortcut));

    expect(shortcut.defaultPrevented).toBe(true);
    expect(screen.getByRole('dialog', { name: 'جستجوی بخش‌های پنل' })).toBeTruthy();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' }), { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'جستجوی بخش‌های پنل' })).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
  });

  it('searches English labels from Persian mode and navigates with the keyboard', () => {
    const onClose = vi.fn();
    renderPalette(onClose);
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'Projects' } });

    expect(screen.getByRole('option', { name: /مدیریت پروژه‌ها/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /مرکز اعلان‌ها/ })).toBeNull();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/projects');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteHighlight":true');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('finds dashboard card titles from other admin pages and carries the card target', () => {
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={vi.fn()}
        />
        <LocationProbe />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'تعداد' } });

    const pageViewsCard = screen.getByRole('option', { name: /تعداد نمایش صفحه‌های عمومی/ });
    expect(pageViewsCard).toBeTruthy();
    fireEvent.click(pageViewsCard);

    expect(screen.getByTestId('location').textContent).toBe('/admin');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteTargetId":"dashboard-card-analytics"');
  });

  it('searches dashboard card headings instead of their expand and collapse controls', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <div className="admin-shell">
          <main>
            <section>
              <div>
                <h2 data-command-search-id="dashboard-card-analytics">تعداد نمایش صفحه‌های عمومی</h2>
                <button type="button" aria-expanded="true" aria-label="جمع کردن تعداد نمایش صفحه‌های عمومی" />
              </div>
            </section>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={vi.fn()}
        />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'تعداد' } });

    const options = screen.getAllByRole('option');
    expect(options.some((option) => option.textContent?.includes('تعداد نمایش صفحه‌های عمومی'))).toBe(true);
    expect(options.every((option) => !/جمع کردن|بازکردن|collapse|expand/iu.test(option.textContent ?? ''))).toBe(true);
  });

  it('finds a nested card from another admin page and carries its highlight target', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'تنظیمات ظاهری داشبورد' } });

    expect(screen.getByRole('option', { name: /تنظیمات ظاهری داشبورد/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/themes');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteHighlight":"تنظیمات ظاهری داشبورد"');
  });

  it('lists button-shape settings separately for public, landing, and admin scopes', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'فرم دکمه ها' } });

    const options = screen.getAllByRole('option', { name: /فرم دکمه‌ها/ });
    expect(options).toHaveLength(3);
    const optionText = options.map((option) => option.textContent).join(' ');
    expect(optionText).toContain('صفحات عمومی');
    expect(optionText).toContain('لندینگ');
    expect(optionText).toContain('پنل مدیریت');

    fireEvent.click(options[0]);

    expect(screen.getByTestId('location').textContent).toBe('/admin/themes');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteTarget":{"kind":"theme-scope","key":"site"}');
  });

  it('finds the 404 system page from any admin route and carries its dropdown selection', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: '404' } });

    expect(screen.getByRole('option', { name: /صفحه خطای ۴۰۴/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/login-appearance');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteTarget":{"kind":"system-page","key":"error_404"}');
  });

  it('finds a settings tab from another admin route', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'SMTP' } });

    expect(screen.getByRole('option', { name: /تنظیمات ایمیل \(SMTP\)/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/settings');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteHighlight":"تنظیمات ایمیل (SMTP)"');
  });

  it('finds and targets the footer-menu tab from another admin route', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'منوی فوتر' } });

    expect(screen.getByRole('option', { name: /منوی فوتر/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/menus');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteTarget":{"kind":"menu","key":"footer"}');
  });

  it('searches and selects options from dropdowns on the active page', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <div className="admin-shell">
          <main>
            <SearchableSelect
              label="انتخاب دسته پروژه"
              options={[
                { value: 'general', label: 'عمومی' },
                { value: 'special', label: 'پروژه‌های خاص' },
              ]}
              value=""
              onChange={onSelect}
            />
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={onClose}
        />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'پروژه‌های خواص' } });
    expect(screen.getByRole('option', { name: /پروژه‌های خاص/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(onSelect).toHaveBeenCalledWith('special');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('updates dropdown search results when a selector loads after the query', async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    const Harness = () => {
      const [loaded, setLoaded] = useState(false);
      return (
        <MemoryRouter initialEntries={['/admin/projects']}>
          <div className="admin-shell">
            <main>
              <button type="button" onClick={() => setLoaded(true)}>Load options</button>
              {loaded && (
                <SearchableSelect
                  label="Dynamic project category"
                  options={[{ value: 'special', label: 'New dynamic category' }]}
                  value=""
                  onChange={onSelect}
                />
              )}
            </main>
          </div>
          <AdminCommandPalette
            open
            user={adminUser}
            language="fa"
            onOpen={vi.fn()}
            onClose={onClose}
          />
        </MemoryRouter>
      );
    };
    render(<Harness />);
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });
    fireEvent.change(search, { target: { value: 'New dynamic category' } });
    expect(screen.queryByRole('option', { name: /New dynamic category/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Load options' }));

    fireEvent.click(await screen.findByRole('option', { name: /New dynamic category/ }));
    expect(onSelect).toHaveBeenCalledWith('special');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('searches and selects native dropdown options on the active page', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <div className="admin-shell">
          <main>
            <label htmlFor="project-status">وضعیت پروژه</label>
            <select id="project-status" name="project_status" onChange={onSelect}>
              <option value="active">فعال</option>
              <option value="paused">متوقف شده</option>
            </select>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={onClose}
        />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'متوقف شده' } });
    expect(screen.getByRole('option', { name: 'متوقف شده' })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(onSelect).toHaveBeenCalledOnce();
    expect((screen.getByLabelText('وضعیت پروژه') as HTMLSelectElement).value).toBe('paused');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps global logo-field results available across repeated searches and carries the exact target', () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'لوگو سایدبار' } });

    expect(screen.getByRole('option', { name: /لوگوی سایدبار پنل مدیریت/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /پیش‌بارگذاری/ })).toBeNull();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/login-appearance');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteHighlight":"لوگوی سایدبار پنل مدیریت"');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteTarget":{"kind":"logo-field","key":"admin_sidebar"}');

    fireEvent.change(search, { target: { value: 'لوگوی صفحه ورود' } });
    expect(screen.getByRole('option', { name: /لوگوی صفحه ورود/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/login-appearance');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteTarget":{"kind":"logo-field","key":"login"}');
  });

  it('supports arrow selection and opens the selected route', () => {
    const onClose = vi.fn();
    renderPalette(onClose);
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'اسلایدر صفحه اول' } });
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/slider');
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.keyDown(document.activeElement ?? document, { key: 'Escape' });
  });

  it('does not expose permission-restricted sections to users without that permission', () => {
    renderPalette(vi.fn(), { ...adminUser, permissions: [] });

    expect(screen.queryByRole('option', { name: /مرکز اعلان‌ها/ })).toBeNull();
    expect(screen.getByRole('option', { name: /مدیریت پروژه‌ها/ })).toBeTruthy();
  });

  it('does not expose the custom-notification tab without its management permission', () => {
    renderPalette(vi.fn(), { ...adminUser, permissions: ['notifications.view'] });
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'پیام سفارشی' } });

    expect(screen.queryByRole('option', { name: /ارسال پیام سفارشی/ })).toBeNull();
  });

  it('lists every admin route and searches fields and subsections in the current form', () => {
    const userWithAllPermissions = {
      ...adminUser,
      permissions: ['notifications.view', 'settings.manage'],
    };
    const allRoutes = adminNavItems.map((item) => item.to);
    const onClose = vi.fn();
    const { container } = render(
      <MemoryRouter initialEntries={['/admin/projects']}>
        <div className="admin-shell">
          <main>
            <label htmlFor="project-title-fa">عنوان فارسی پروژه</label>
            <input id="project-title-fa" name="title_fa" placeholder="عنوان پروژه" />
            <button type="button" role="tab" aria-selected="false">تنظیمات پیشرفته پروژه</button>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={userWithAllPermissions}
          language="fa"
          onOpen={vi.fn()}
          onClose={onClose}
        />
      </MemoryRouter>,
    );

    for (const route of allRoutes) {
      expect(screen.getAllByRole('option').some((option) => option.textContent?.includes(route))).toBe(true);
    }

    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });
    fireEvent.change(search, { target: { value: 'عنوان فارسی پروژه' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(document.activeElement).toBe(container.querySelector('#project-title-fa'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('activates a matching form subsection tab from the palette', () => {
    const onClose = vi.fn();
    const onActivate = vi.fn();
    render(
      <MemoryRouter>
        <div className="admin-shell">
          <main>
            <button type="button" role="tab" aria-selected="false" onClick={onActivate}>
              تنظیمات پیشرفته پروژه
            </button>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={onClose}
        />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'تنظیمات پیشرفته' } });
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(onActivate).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('finds and opens card titles such as dashboard appearance settings', () => {
    render(
      <MemoryRouter initialEntries={['/admin/themes']}>
        <div className="admin-shell">
          <main>
            <CollapsibleThemeCard title="تنظیمات ظاهری داشبورد">
              <label>
                نوع کارت
                <input name="card-style" />
              </label>
            </CollapsibleThemeCard>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={vi.fn()}
        />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'تنظیمات ظاهری داشبورد' } });
    const cardOption = screen.getAllByRole('option', { name: /تنظیمات ظاهری داشبورد/ })
      .find((option) => option.textContent?.includes('بازکردن زیربخش'));
    expect(screen.getAllByRole('option', { name: /تنظیمات ظاهری داشبورد/ })).toHaveLength(1);
    expect(cardOption).toBeTruthy();
    fireEvent.click(cardOption!);

    const card = document.querySelector<HTMLDetailsElement>('details.theme-editor-section');
    const cardTitle = card?.querySelector('summary');
    expect(card?.open).toBe(true);
    expect(cardTitle?.classList.contains('admin-command-palette-highlight')).toBe(true);
  });

  it('finds and opens nested admin links from the current page', () => {
    render(
      <MemoryRouter initialEntries={['/admin/content']}>
        <div className="admin-shell">
          <main>
            <Link to="/admin/content-records?resource=articles">مدیریت دسته‌بندی اخبار</Link>
          </main>
        </div>
        <AdminCommandPalette
          open
          user={adminUser}
          language="fa"
          onOpen={vi.fn()}
          onClose={vi.fn()}
        />
        <LocationProbe />
      </MemoryRouter>,
    );
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'دسته‌بندی اخبار' } });
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.getByTestId('location').textContent).toBe('/admin/content-records');
    expect(screen.getByTestId('location-state').textContent).toContain('"adminCommandPaletteHighlight":true');
  });

  it('keeps focus on a selected form field after the palette closes', () => {
    const Harness = () => {
      const [open, setOpen] = useState(true);
      return (
        <MemoryRouter>
          <div className="admin-shell">
            <main>
              <label htmlFor="phone-field">شماره همراه تماس</label>
              <input id="phone-field" name="phone" />
            </main>
          </div>
          <AdminCommandPalette
            open={open}
            user={adminUser}
            language="fa"
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
          />
        </MemoryRouter>
      );
    };
    render(<Harness />);
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'شماره همراه تماس' } });
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(screen.queryByRole('dialog', { name: 'جستجوی بخش‌های پنل' })).toBeNull();
    const phoneField = screen.getByLabelText('شماره همراه تماس');
    expect(document.activeElement).toBe(phoneField);
    expect(phoneField.classList.contains('admin-command-palette-highlight')).toBe(true);
  });

  it('finds and focuses fields from the visible text of wrapping form labels', () => {
    const Harness = () => {
      const [open, setOpen] = useState(true);
      return (
        <MemoryRouter>
          <div role="dialog" aria-label="ویرایش صفحه">
            <form>
              <label>
                عنوان سربرگ صفحه
                <input name="heading" />
              </label>
            </form>
          </div>
          <AdminCommandPalette
            open={open}
            user={adminUser}
            language="fa"
            onOpen={() => setOpen(true)}
            onClose={() => setOpen(false)}
          />
        </MemoryRouter>
      );
    };
    render(<Harness />);
    const search = screen.getByRole('combobox', { name: 'جستجوی بخش‌ها' });

    fireEvent.change(search, { target: { value: 'عنوان سربرگ صفحه' } });
    fireEvent.keyDown(search, { key: 'Enter' });

    const headingInput = document.querySelector('input[name="heading"]');
    expect(document.activeElement).toBe(headingInput);
    expect(headingInput?.classList.contains('admin-command-palette-highlight')).toBe(true);
  });
});
