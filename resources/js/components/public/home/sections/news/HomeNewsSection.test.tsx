import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { HomepageArticle } from '../../../../../utils/homepageSections.ts';
import { HomeNewsSection } from './HomeNewsSection.tsx';

const article: HomepageArticle = {
  id: 12,
  slug: 'sample-article',
  title_fa: 'مقاله آزمایشی',
  title_en: 'Sample article',
  excerpt_fa: 'خلاصه مقاله',
  excerpt_en: 'Article summary',
  category_fa: 'خبر',
  category_en: 'News',
  cover_image: '',
  image_fit: 'cover',
  author_fa: 'نویسنده',
  published_at: '2026-01-01',
  read_minutes: 3,
};

const CurrentPath = () => {
  const { pathname } = useLocation();
  return <output data-testid="current-path">{pathname}</output>;
};

describe('HomeNewsSection', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('reveals article details on the first mobile tap and follows the article link on the next tap', () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(hover: none)',
      media,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as MediaQueryList));

    render(
      <MemoryRouter initialEntries={['/']}>
        <CurrentPath />
        <HomeNewsSection
          articles={[article]}
          language="fa"
          text={(key) => key === 'article_read' ? 'خواندن مقاله' : key}
        />
      </MemoryRouter>,
    );

    const card = screen.getByRole('link', { name: /مقاله آزمایشی/ });
    const overlay = document.getElementById('home-news-details-12');
    expect(card.className).toContain('group');
    expect(card.getAttribute('aria-expanded')).toBe('false');
    expect(overlay?.className).toContain('translate-y-full');
    expect(overlay?.className).toContain('md:group-hover:translate-y-0');

    fireEvent.click(card);

    expect(screen.getByTestId('current-path').textContent).toBe('/');
    expect(card.getAttribute('aria-expanded')).toBe('true');
    expect(card.getAttribute('data-expanded')).toBe('true');
    expect(overlay?.className).toContain('translate-y-0');
    expect(overlay?.style.translate).toBe('0px');

    fireEvent.click(card);
    expect(screen.getByTestId('current-path').textContent).toBe('/news/sample-article');
  });
});
