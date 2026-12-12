import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MediaFile } from '../../types/index.ts';
import { MediaLibraryPreview } from './MediaLibraryPreview.tsx';

const storeMocks = vi.hoisted(() => ({ language: 'fa' as 'fa' | 'en' }));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: typeof storeMocks) => unknown) => selector(storeMocks),
}));

const mediaFile = (patch: Partial<MediaFile>): MediaFile => ({
  id: 1,
  name: 'sample',
  url: '/storage/uploads/sample.png',
  mime_type: 'image/png',
  extension: 'png',
  size_bytes: 1024,
  folder: 'uploads',
  requires_auth: false,
  created_at: '2026-01-01T00:00:00Z',
  ...patch,
});

describe('MediaLibraryPreview', () => {
  afterEach(() => {
    cleanup();
    storeMocks.language = 'fa';
  });

  it('uses the media thumbnail route for static images', async () => {
    render(
      <MediaLibraryPreview item={mediaFile({
        preview_url: '/api/v1/media/1/preview',
        thumbnail_url: '/api/v1/media/1/thumbnail',
      })} />,
    );

    const image = await screen.findByRole('img', { name: 'sample' });
    expect(image.getAttribute('src')).toBe('/api/v1/media/1/thumbnail');
  });

  it('keeps animated GIFs on their original preview URL', () => {
    const { container } = render(
      <MediaLibraryPreview item={mediaFile({
        url: '/storage/uploads/animated.gif',
        preview_url: '/api/v1/media/2/preview',
        thumbnail_url: '/api/v1/media/2/thumbnail',
        mime_type: 'image/gif',
        extension: 'gif',
      })} />,
    );

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v1/media/2/preview');
  });

  it('preserves GIF animation while applying the white-background effect', () => {
    const { container } = render(
      <MediaLibraryPreview item={mediaFile({
        url: '/storage/uploads/animated.gif',
        preview_url: '/api/v1/media/2/preview?remove_white_background=1',
        thumbnail_url: '/api/v1/media/2/thumbnail?remove_white_background=1',
        mime_type: 'image/gif',
        extension: 'gif',
        remove_white_background: true,
      })} />,
    );

    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe('/api/v1/media/2/preview?remove_white_background=1');
    expect(image?.getAttribute('style')).toContain('filter: url(');
  });

  it('uses the English alt text when English is active', async () => {
    storeMocks.language = 'en';
    render(
      <MediaLibraryPreview item={mediaFile({
        url: '/storage/uploads/animated.gif',
        mime_type: 'image/gif',
        extension: 'gif',
        alt_text: 'شرح فارسی',
        alt_text_en: 'English image description',
      })} />,
    );

    expect(await screen.findByRole('img', { name: 'English image description' })).toBeTruthy();
  });

  it('uses the original video URL and its thumbnail poster', () => {
    const { container } = render(
      <MediaLibraryPreview item={mediaFile({
        url: '/storage/uploads/animation.mp4',
        preview_url: '/api/v1/media/3/preview',
        thumbnail_url: '/api/v1/media/3/thumbnail',
        mime_type: 'video/mp4',
        extension: 'mp4',
      })} />,
    );
    const video = container.querySelector('video');

    expect(video?.getAttribute('src')).toBe('/api/v1/media/3/preview');
    expect(video?.getAttribute('poster')).toBe('/api/v1/media/3/thumbnail');
    expect(video?.hasAttribute('controls')).toBe(true);
    expect(video?.getAttribute('preload')).toBe('metadata');
  });

  it('keeps the original video URL when playback fails', () => {
    const { container } = render(
      <MediaLibraryPreview item={mediaFile({
        url: '/storage/uploads/animation.webm',
        preview_url: '/api/v1/media/3/preview',
        thumbnail_url: '/api/v1/media/3/thumbnail',
        mime_type: 'video/webm',
        extension: 'webm',
      })} />,
    );
    const video = container.querySelector('video');
    expect(video?.getAttribute('src')).toBe('/api/v1/media/3/preview');
    fireEvent.error(video!);

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v1/media/3/thumbnail');
  });
});
