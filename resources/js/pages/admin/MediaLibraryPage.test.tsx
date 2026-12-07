import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { apiBlob, apiMultipartRequest, apiRequest } from '../../services/api.ts';
import { MediaLibraryPage } from './MediaLibraryPage.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  apiBlob: vi.fn(),
  apiMultipartRequest: vi.fn(),
  apiRequest: vi.fn(),
  createImageThumbnailInBrowser: vi.fn(),
}));

vi.mock('../../services/api.ts', () => ({
  apiBlob: mocks.apiBlob,
  apiMultipartRequest: mocks.apiMultipartRequest,
  apiRequest: mocks.apiRequest,
  mediaUrl: (path: string) => path,
}));

vi.mock('../../services/browserImageThumbnail.ts', () => ({
  createImageThumbnailInBrowser: mocks.createImageThumbnailInBrowser,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: { addToast: typeof mocks.addToast }) => unknown) => {
    const state = { addToast: mocks.addToast };
    return selector ? selector(state) : state;
  },
}));

vi.mock('../../components/ui/FileUploader.tsx', () => ({ FileUploader: () => null }));
vi.mock('../../components/admin/MediaThumbnail.tsx', () => ({ MediaThumbnail: () => null }));

const mediaFile = (id: number, thumbnailAvailable: boolean) => ({
  id,
  name: `image-${id}.jpg`,
  url: `/storage/uploads/image-${id}.jpg`,
  preview_url: `/api/v1/media/${id}/preview`,
  thumbnail_url: `/api/v1/media/${id}/thumbnail`,
  mime_type: 'image/jpeg',
  extension: 'jpg',
  size_bytes: 4096,
  folder: 'uploads',
  requires_auth: false,
  source_available: true,
  thumbnail_available: thumbnailAvailable,
  created_at: '2026-01-01T00:00:00Z',
});

describe('MediaLibraryPage thumbnail repair', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('creates only missing thumbnails when the library opens', async () => {
    const missing = mediaFile(101, false);
    const existing = mediaFile(102, true);
    const thumbnail = new File(['webp'], 'thumbnail.webp', { type: 'image/webp' });

    mocks.apiRequest.mockImplementation((path: string) => {
      if (path === '/admin/media/categories') return Promise.resolve({ data: [] });
      if (path.includes('thumbnail_scan=1')) {
        return Promise.resolve({ data: [missing, existing], meta: { last_page: 1 } });
      }
      if (path.startsWith('/admin/media?')) {
        return Promise.resolve({ data: [missing], meta: { last_page: 1, total: 1 } });
      }
      return Promise.resolve({});
    });
    mocks.apiBlob.mockResolvedValue(new Blob(['source'], { type: 'image/jpeg' }));
    mocks.createImageThumbnailInBrowser.mockResolvedValue(thumbnail);
    mocks.apiMultipartRequest.mockResolvedValue({ data: { id: 103, variant: 'thumbnail' } });

    render(<MediaLibraryPage />);

    await waitFor(() => expect(apiMultipartRequest).toHaveBeenCalledTimes(1));
    expect(apiRequest).toHaveBeenCalledWith(expect.stringContaining('thumbnail_scan=1'));
    expect(apiBlob).toHaveBeenCalledWith('/api/v1/media/101/preview');
    expect(mocks.createImageThumbnailInBrowser).toHaveBeenCalledTimes(1);
    const [path, form] = mocks.apiMultipartRequest.mock.calls[0] as [string, FormData];
    expect(path).toBe('/admin/media/101/thumbnail');
    expect(form.get('variant')).toBe('thumbnail');
    expect(form.get('file')).toBe(thumbnail);
    await screen.findByText(/پیش‌نمایش ساخته شد/);
  });
});
