const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const AUTH_SESSION_EXPIRED_EVENT = 'ppa:auth-session-expired';

function notifyAuthSessionExpired(path: string, status: number): void {
  if (status !== 401 || typeof window === 'undefined') return;

  const endpoint = apiUrl(path);
  const pathname = endpoint.startsWith('http')
    ? new URL(endpoint).pathname
    : endpoint;
  if (pathname.endsWith('/auth/login') || pathname.endsWith('/auth/register')) return;

  window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
}

function currentLanguage(): string {
  const language = document.documentElement.lang;
  return language === 'en' ? 'en' : 'fa';
}

export function apiUrl(path: string): string {
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = API_BASE.replace(/\/+$/, '');
  if (normalizedPath === base || normalizedPath.startsWith(`${base}/`)) return normalizedPath;
  if (normalizedPath === '/api/v1' || normalizedPath.startsWith('/api/v1/')) {
    return `${base}${normalizedPath.slice('/api/v1'.length)}`;
  }
  return `${base}${normalizedPath}`;
}

export function mediaUrl(path: string): string {
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (!normalizedPath.startsWith('/storage/')) return apiUrl(normalizedPath);

  try {
    return `${new URL(API_BASE).origin}${normalizedPath}`;
  } catch {
    return normalizedPath;
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function parseJsonResponse<T>(response: Response, path: string): Promise<T> {
  const endpoint = apiUrl(path);
  const isEnglish = currentLanguage() === 'en';
  notifyAuthSessionExpired(path, response.status);
  const body = await response.text();
  let data: unknown;

  try {
    data = JSON.parse(body);
  } catch {
    const message = response.ok
      ? isEnglish ? 'The API returned an invalid JSON response.' : 'پاسخ API در قالب JSON معتبر نیست.'
      : isEnglish
        ? `The server rejected the request with HTTP ${response.status}.`
        : `سرور درخواست را با خطای HTTP ${response.status} رد کرد.`;
    throw new ApiError(response.status, `${message} (${endpoint})`);
  }

  if (!response.ok) {
    const apiMessage = typeof data === 'object' && data !== null && 'message' in data
      && typeof data.message === 'string'
      ? data.message
      : isEnglish
        ? `The server rejected the request with HTTP ${response.status}.`
        : `سرور درخواست را با خطای HTTP ${response.status} رد کرد.`;
    throw new ApiError(response.status, `${apiMessage} (${endpoint})`);
  }

  return data as T;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('ppa_token');
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': currentLanguage(),
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      ...options,
      headers,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : currentLanguage() === 'en' ? 'Unknown network error' : 'خطای شبکه نامشخص';
    throw new Error(currentLanguage() === 'en'
      ? `Could not connect to the API. Check the Laravel server and Vite proxy. (${reason})`
      : `اتصال به API برقرار نشد؛ سرور Laravel و پراکسی Vite را بررسی کنید. (${reason})`);
  }

  return parseJsonResponse<T>(res, path);
}

export async function apiBlob(path: string): Promise<Blob> {
  const token = localStorage.getItem('ppa_token');
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': currentLanguage() };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(apiUrl(path), { headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : currentLanguage() === 'en' ? 'Unknown network error' : 'خطای شبکه نامشخص';
    throw new Error(currentLanguage() === 'en' ? `Could not download the file. (${reason})` : `دریافت فایل از API ناموفق بود. (${reason})`);
  }

  if (!response.ok) {
    notifyAuthSessionExpired(path, response.status);
    let message = currentLanguage() === 'en'
      ? `File download failed with HTTP ${response.status}.`
      : `دریافت فایل با خطای HTTP ${response.status} ناموفق بود.`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      // The error response may not contain JSON.
    }
    throw new ApiError(response.status, `${message} (${apiUrl(path)})`);
  }

  return response.blob();
}

export async function apiMultipartRequest<T>(path: string, body: FormData): Promise<T> {
  const token = localStorage.getItem('ppa_token');
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': currentLanguage(),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(apiUrl(path), { method: 'POST', headers, body });
  } catch (error) {
    const reason = error instanceof Error ? error.message : currentLanguage() === 'en' ? 'Unknown network error' : 'خطای شبکه نامشخص';
    throw new Error(currentLanguage() === 'en' ? `Could not upload the file. (${reason})` : `ارسال فایل به API ناموفق بود. (${reason})`);
  }

  return parseJsonResponse<T>(response, path);
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('خطا در خواندن فایل'));
    reader.readAsDataURL(file);
  });
}
