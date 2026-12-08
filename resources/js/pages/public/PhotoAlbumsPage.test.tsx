import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, apiUrl } from '../../services/api.ts';
import type { PhotoAlbum, PhotoAlbumSummary } from '../../types/index.ts';
import { PhotoAlbumsPage } from './PhotoAlbumsPage.tsx';

const addToast = vi.hoisted(() => vi.fn());
const languageState = vi.hoisted(() => ({ value: 'fa' }));
const album: PhotoAlbum = {
  id: 1,
  title_fa: 'عملیات میدانی',
  title_en: 'Field Operations',
  slug: 'field-operations',
  description_fa: 'تصاویر عملیات',
  description_en: 'Field operation photos',
  cover_media_id: 1,
  layout: 'grid',
  columns: 2,
  rows: 1,
  transition: 'fade',
  interval_ms: 5000,
  image_effect: 'zoom',
  card_effect: 'lift',
  sort_order: 0,
  is_active: true,
  media: [
    { id: 1, name: 'image-1.jpg', url: '/storage/image-1.jpg', thumbnail_url: '/storage/image-1-thumb.webp' },
    { id: 2, name: 'image-2.jpg', url: '/storage/image-2.jpg', thumbnail_url: '/storage/image-2-thumb.webp' },
    { id: 3, name: 'image-3.jpg', url: '/storage/image-3.jpg', thumbnail_url: '/storage/image-3-thumb.webp' },
  ],
};
let albumResponse = album;

vi.mock('../../services/api.ts', () => ({
  apiUrl: (path: string) => `/api/v1${path}`,
  mediaUrl: (path: string) => path.startsWith('/storage/') ? path : `/api/v1${path}`,
  apiRequest: vi.fn((path: string) => {
    if (path === '/albums/field-operations') {
      return Promise.resolve({ data: albumResponse });
    }

    return Promise.resolve({
      data: [{
        id: 1,
        title_fa: 'عملیات میدانی',
        title_en: 'Field Operations',
        slug: 'field-operations',
        description_fa: 'تصاویر عملیات',
        description_en: 'Field operation photos',
        cover_url: '/storage/cover.jpg',
        cover_thumbnail_url: '/storage/cover-thumb.webp',
        media_count: 3,
        updated_at: '2026-01-01T00:00:00Z',
      } satisfies PhotoAlbumSummary],
      meta: { current_page: 1, last_page: 1, total: 1 },
    });
  }),
}));

vi.mock('../../store/useAppStore.ts', () => {
  const state = {
    get language() {
      return languageState.value;
    },
    addToast,
    bootstrap: {
      pages: [{
        slug: 'albums',
        title_fa: 'آلبوم تصاویر',
        title_en: 'Photo Albums',
        subtitle_fa: 'مجموعهٔ تصاویر پروژه‌ها',
        subtitle_en: 'Project photo collections',
        content_fa: '',
        content_en: '',
        meta_title: 'آلبوم تصاویر',
        meta_title_en: 'Photo Albums',
        meta_description: '',
        meta_description_en: '',
        metadata: {},
      }],
    },
  };
  return {
    useAppStore: (selector?: (value: typeof state) => unknown) => selector ? selector(state) : state,
  };
});

vi.mock('../../components/common/SeoHead.tsx', () => ({ SeoHead: () => null }));
vi.mock('../../components/effects/AnimatedBackground.tsx', () => ({ AnimatedBackground: () => null }));

describe('PhotoAlbumsPage', () => {
  beforeEach(() => {
    cleanup();
    albumResponse = album;
    languageState.value = 'fa';
  });

  it('lists albums with their cover thumbnails', async () => {
    render(
      <MemoryRouter initialEntries={['/albums']}>
        <Routes>
          <Route path="/albums" element={<PhotoAlbumsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'عملیات میدانی' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'آلبوم تصاویر', level: 1 })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'عملیات میدانی' }).getAttribute('src')).toBe('/storage/cover-thumb.webp');
    expect(apiRequest).toHaveBeenCalledWith('/albums?page=1&per_page=12');
  });

  it('keeps the dark fullscreen shell while preserving each gallery mode', async () => {
    render(
      <MemoryRouter initialEntries={['/albums/field-operations']}>
        <Routes>
          <Route path="/albums/:slug" element={<PhotoAlbumsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const dialog = await screen.findByRole('dialog', { name: 'نمایش تمام‌صفحهٔ آلبوم' });
    const modeSelect = within(dialog).getByRole('combobox', { name: 'حالت نمایش آلبوم' });
    expect(dialog.classList.contains('photo-album-fullscreen')).toBe(true);
    expect(modeSelect.style.color).toBe('var(--theme-text)');
    expect(modeSelect.style.backgroundColor).toContain('color-mix');
    expect(within(dialog).getByText('عملیات میدانی')).toBeTruthy();
    expect(dialog.querySelector('.photo-album-gallery--grid')).toBeTruthy();
    expect(dialog.querySelector('.photo-album-gallery--grid')?.getAttribute('style')).toContain('--album-columns: 10');
    expect(within(dialog).getByTitle('image-1.jpg')).toBeTruthy();
    expect(dialog.querySelectorAll('.photo-album-image-details')).toHaveLength(3);
    expect(within(dialog).getByRole('link', { name: 'دانلود تصویر image-1.jpg' }).getAttribute('download')).toBe('image-1.jpg');
    expect(dialog.querySelector('.photo-album-fullscreen-stage')).toBeNull();
    expect(dialog.querySelectorAll('.photo-album-film-frame')).toHaveLength(0);

    fireEvent.click(within(dialog).getByRole('button', { name: 'image-1.jpg، تصویر 1' }));
    const previewDialog = await screen.findByRole('dialog', { name: 'image-1.jpg' });
    expect(previewDialog.querySelector('img')?.getAttribute('src')).toBe('/storage/image-1.jpg');
    expect(within(previewDialog).getByRole('link', { name: 'دانلود تصویر image-1.jpg' }).getAttribute('download')).toBe('image-1.jpg');
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'image-1.jpg' })).toBeNull());
    expect(document.body.querySelector('.photo-album-fullscreen')).toBeTruthy();

    fireEvent.click(modeSelect);
    fireEvent.click(screen.getByRole('option', { name: 'نامنظم' }));
    expect(dialog.querySelector('.photo-album-gallery--masonry')).toBeTruthy();
    expect(dialog.querySelectorAll('.photo-album-image-details')).toHaveLength(3);
    fireEvent.click(modeSelect);
    fireEvent.click(screen.getByRole('option', { name: 'مترو' }));
    expect(dialog.querySelector('.photo-album-gallery--mosaic')).toBeTruthy();
    expect(dialog.querySelectorAll('.photo-album-image-details')).toHaveLength(3);
    expect(dialog.querySelector('.photo-album-fullscreen-stage')).toBeNull();

    fireEvent.click(modeSelect);
    fireEvent.click(screen.getByRole('option', { name: 'اسلایدر' }));
    expect(dialog.querySelector('.photo-album-fullscreen-stage')).toBeTruthy();
    expect(dialog.querySelectorAll('.photo-album-film-frame')).toHaveLength(3);
    expect(within(dialog).getByRole('link', { name: 'دانلود تصویر image-1.jpg' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'تصویر بعدی' }));
    expect(within(dialog).getByText('02 / 03')).toBeTruthy();
    expect(within(dialog).getByRole('img', { name: 'image-2.jpg' }).getAttribute('src')).toBe('/storage/image-2.jpg');
    expect(within(dialog).getByRole('link', { name: 'دانلود تصویر image-2.jpg' })).toBeTruthy();
  });

  it('exits the dark slideshow with Escape or its textless close control', async () => {
    render(
      <MemoryRouter initialEntries={['/albums/field-operations']}>
        <Routes>
          <Route path="/albums" element={<PhotoAlbumsPage />} />
          <Route path="/albums/:slug" element={<PhotoAlbumsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const dialog = await screen.findByRole('dialog', { name: 'نمایش تمام‌صفحهٔ آلبوم' });
    const exitLink = within(dialog).getByRole('link', { name: 'خروج از آلبوم' });
    expect(exitLink.textContent).toBe('');
    expect(dialog.querySelector('.photo-album-gallery--grid')).toBeTruthy();

    fireEvent.click(exitLink);
    expect(await screen.findByRole('heading', { name: 'آلبوم تصاویر', level: 1 })).toBeTruthy();
    await waitFor(() => expect(document.body.querySelector('.photo-album-fullscreen')).toBeNull());

    fireEvent.click(screen.getByRole('link', { name: /عملیات میدانی/ }));
    await screen.findByRole('dialog', { name: 'نمایش تمام‌صفحهٔ آلبوم' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(await screen.findByRole('heading', { name: 'آلبوم تصاویر', level: 1 })).toBeTruthy();
    await waitFor(() => expect(document.body.querySelector('.photo-album-fullscreen')).toBeNull());
  });

  it('shows the interactive 3D carousel inside the shared fullscreen shell', async () => {
    albumResponse = {
      ...album,
      layout: 'gallery3d',
      gallery3d_settings: {
        autoplay: false,
        transitionSpeed: 900,
        visibleSideCards: 1,
      },
    };

    render(
      <MemoryRouter initialEntries={['/albums/field-operations']}>
        <Routes>
          <Route path="/albums/:slug" element={<PhotoAlbumsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const dialog = await screen.findByRole('dialog', { name: 'نمایش تمام‌صفحهٔ آلبوم' });
    expect(dialog.querySelector('.gallery3d__stage')).toBeTruthy();
    expect(dialog.querySelector('.photo-album-fullscreen-stage')).toBeNull();
    expect(dialog.querySelectorAll('.gallery3d__card-download')).toHaveLength(3);
    expect(within(dialog).getByRole('link', { name: 'دانلود تصویر image-1.jpg' }).getAttribute('download')).toBe('image-1.jpg');
    fireEvent.click(within(dialog).getByRole('button', { name: 'رفتن به تصویر 2' }));
    expect(dialog.querySelector('.photo-album-image-count')?.textContent).toBe('02 / 03');
    expect(within(dialog).getByRole('img', { name: 'image-2.jpg' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'image-2.jpg' }));
    const previewDialog = await screen.findByRole('dialog', { name: 'image-2.jpg' });
    expect(within(previewDialog).getByRole('link', { name: 'دانلود تصویر' }).getAttribute('download')).toBe('image-2.jpg');
  });

  it('uses the English image alt text when English is selected', async () => {
    languageState.value = 'en';
    albumResponse = {
      ...album,
      media: [{
        ...album.media[0],
        alt_text: 'تصویر مجموعه سرچاهی',
        alt_text_en: 'Wellhead assembly',
      }],
    };

    render(
      <MemoryRouter initialEntries={['/albums/field-operations']}>
        <Routes>
          <Route path="/albums/:slug" element={<PhotoAlbumsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const dialog = await screen.findByRole('dialog', { name: 'Full-screen album slideshow' });
    expect(within(dialog).getByRole('button', { name: 'Wellhead assembly, image 1' })).toBeTruthy();
    expect(within(dialog).getByRole('img', { name: 'Wellhead assembly' })).toBeTruthy();
  });
});
