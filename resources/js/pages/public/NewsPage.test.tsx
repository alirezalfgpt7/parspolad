import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Article } from '../../types/index.ts';
import { apiRequest } from '../../services/api.ts';
import { NewsPage } from './NewsPage.tsx';

const addToast = vi.hoisted(() => vi.fn());
const article: Article = {
  id: 5,
  slug: 'tungsten-news',
  title_fa: 'گزارش کوره تنگستن',
  title_en: 'Tungsten furnace report',
  excerpt_fa: 'خلاصه خبر فنی درباره تولید',
  excerpt_en: 'Technical production update',
  content_fa: '<p>متن فارسی خبر</p>',
  content_en: '<p>English article body</p>',
  category_fa: 'اخبار فنی',
  category_en: 'Tungsten news',
  article_category_id: 3,
  cover_image: '/storage/articles/cover.jpg',
  image_fit: 'cover',
  author_fa: 'تحریریه',
  published_at: '۱۴۰۵/۰۹/۰۱',
  read_minutes: 4,
};

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => path.startsWith('/storage/') ? path : `/api/v1${path}`,
  apiRequest: vi.fn((path: string) => {
    if (path === '/articles/filters') {
      return Promise.resolve({
        data: [{ id: 3, slug: 'tungsten-news', name_fa: 'اخبار تنگستن', name_en: 'Tungsten news' }],
      });
    }

    return Promise.resolve({ data: [article], meta: { last_page: 1 } });
  }),
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: { language: string; bootstrap: null; addToast: typeof addToast }) => unknown) => {
    const state = { language: 'fa', bootstrap: null, addToast };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../components/common/CmsPageIntro.tsx', () => ({
  CmsPageIntro: () => null,
}));

describe('NewsPage', () => {
  it('shows flip cards and applies search and category filters from the sidebar', async () => {
    render(
      <MemoryRouter initialEntries={['/news']}>
        <Routes>
          <Route path="/news" element={<NewsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findAllByRole('heading', { name: article.title_fa })).toHaveLength(2);
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/articles?page=1&per_page=9');
    });

    const flipButton = screen.getByRole('button', { name: 'مشاهدهٔ جزئیات مقاله' });
    fireEvent.click(flipButton);
    expect(flipButton.closest('.news-article-card-flip')?.getAttribute('data-flipped')).toBe('true');
    expect(screen.getByRole('link', { name: 'خواندن مقاله' }).getAttribute('href')).toBe('/news/tungsten-news');
    fireEvent.click(screen.getByRole('button', { name: 'بازگشت به تصویر' }));
    expect(flipButton.closest('.news-article-card-flip')?.getAttribute('data-flipped')).toBe('false');

    fireEvent.change(screen.getByRole('searchbox', { name: 'جستجوی عنوان یا متن مقاله' }), {
      target: { value: 'tungsten' },
    });
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/articles?page=1&per_page=9&q=tungsten');
    });

    fireEvent.click(screen.getByRole('button', { name: 'همهٔ دسته‌ها' }));
    fireEvent.click(await screen.findByRole('button', { name: 'اخبار تنگستن' }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith('/articles?page=1&per_page=9&q=tungsten&category=tungsten-news');
    });
  });
});
