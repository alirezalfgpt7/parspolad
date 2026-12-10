import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  AUTH_SESSION_EXPIRED_EVENT,
  apiMultipartRequest,
  apiRequest,
  apiUrl,
  mediaUrl,
} from './api.ts';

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
    document.documentElement.lang = 'fa';
  });

  it('sends the active UI language with JSON and multipart requests', async () => {
    document.documentElement.lang = 'en';
    const fetch = vi.fn().mockImplementation(() => Promise.resolve(new Response('{}', { status: 200 })));
    vi.stubGlobal('fetch', fetch);

    await apiRequest('/test');
    await apiMultipartRequest('/upload', new FormData());

    expect(fetch.mock.calls.map(([url, options]) => ({
      url,
      language: new Headers(options.headers).get('Accept-Language'),
    }))).toEqual([
      { url: '/api/v1/test', language: 'en' },
      { url: '/api/v1/upload', language: 'en' },
    ]);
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

  it('notifies the app when a protected API request receives an unauthenticated response', async () => {
    const onExpired = vi.fn();
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onExpired);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Unauthenticated.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    )));

    try {
      await expect(apiRequest('/admin/dashboard')).rejects.toMatchObject({ status: 401 });
      expect(onExpired).toHaveBeenCalledOnce();
    } finally {
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onExpired);
    }
  });

  it('does not expire an existing session for a rejected login attempt', async () => {
    const onExpired = vi.fn();
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onExpired);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Invalid credentials.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    )));

    try {
      await expect(apiRequest('/auth/login', { method: 'POST' })).rejects.toMatchObject({ status: 401 });
      expect(onExpired).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onExpired);
    }
  });
});
