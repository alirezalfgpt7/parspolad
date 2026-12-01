import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiMultipartRequest, apiRequest, apiUrl, mediaUrl } from './api.ts';

describe('mediaUrl', () => {
  it('keeps public storage files outside the API prefix', () => {
    expect(mediaUrl('/storage/products/photo.jpg')).toBe('/storage/products/photo.jpg');
  });

  it('routes album media endpoints through the configured API base', () => {
    expect(mediaUrl('/albums/field-operations/media/4/thumbnail')).toBe(apiUrl('/albums/field-operations/media/4/thumbnail'));
  });
});

describe('API JSON responses', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports non-JSON responses without exposing a JSON parser error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(
      new Response('<html>upload failed</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    )));

    await expect(apiRequest('/admin/media/upload'))
      .rejects.toThrow('پاسخ API در قالب JSON معتبر نیست.');
    await expect(apiMultipartRequest('/admin/media/upload-chunk', new FormData()))
      .rejects.toBeInstanceOf(ApiError);
  });
});
