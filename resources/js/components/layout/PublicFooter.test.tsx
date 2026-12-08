import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicFooter } from './PublicFooter.tsx';
import { useAppStore } from '../../store/useAppStore.ts';

vi.mock('../common/BrandLogo.tsx', () => ({ BrandLogo: () => null }));
vi.mock('../common/PublicSocialLinks.tsx', () => ({ PublicSocialLinks: () => null }));
vi.mock('../common/PWAInstallButton.tsx', () => ({ PWAInstallButton: () => null }));
vi.mock('../effects/index.ts', () => ({
  ThemeModeToggle: () => null,
  WaveHeroEffect: () => null,
}));

describe('PublicFooter developer contact', () => {
  beforeEach(() => {
    useAppStore.setState({
      language: 'fa',
      colorMode: 'light',
      previewMode: null,
      bootstrap: {
        company: {
          name_fa: 'شرکت نمونه',
          name_en: 'Example Company',
          footer_note_fa: '',
          footer_note_en: '',
        },
        menus: [],
        site: {},
      } as never,
    });
  });

  afterEach(() => cleanup());

  it('shows a bilingual click-to-call developer card and rights notice', () => {
    const view = render(
      <MemoryRouter>
        <PublicFooter />
      </MemoryRouter>,
    );

    expect(screen.getByText(/تمامی حقوق محفوظ است/)).toBeTruthy();
    expect(screen.getByText('رازان پویا · علیرضا لباف')).toBeTruthy();
    expect(screen.getByText('+989196600545')).toBeTruthy();
    expect(screen.queryByText('طراحی و توسعه')).toBeNull();
    expect(screen.queryByText('موبایل')).toBeNull();
    expect(screen.queryByText('تماس')).toBeNull();
    const persianContact = screen.getByRole('link', { name: /تماس با علیرضا لباف/ });
    expect(persianContact.getAttribute('href')).toBe('tel:+989196600545');
    expect(persianContact.querySelector('svg.lucide-phone-call')).toBeNull();
    const phoneRow = persianContact.querySelector('span[dir="ltr"].mt-1');
    expect(phoneRow?.getAttribute('dir')).toBe('ltr');
    expect(phoneRow?.firstElementChild?.matches('svg.lucide-phone')).toBe(true);

    useAppStore.setState({ language: 'en' });
    view.rerender(
      <MemoryRouter>
        <PublicFooter />
      </MemoryRouter>,
    );

    expect(screen.getByText(/All rights reserved\./)).toBeTruthy();
    expect(screen.getByText('Razan Pouya · Alireza Labaf')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Call Alireza Labaf/ }).getAttribute('href')).toBe('tel:+989196600545');
  });
});
