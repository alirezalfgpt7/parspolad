import { apiRequest } from './api.ts';

export interface GlobalSearchResult {
  projects: Array<Record<string, unknown>>;
  products: Array<Record<string, unknown>>;
  services: Array<Record<string, unknown>>;
  articles: Array<Record<string, unknown>>;
  licenses: Array<Record<string, unknown>>;
  pages: Array<Record<string, unknown>>;
  machinery: Array<Record<string, unknown>>;
  contracts: Array<Record<string, unknown>>;
  albums: Array<Record<string, unknown>>;
  faqs: Array<Record<string, unknown>>;
}

const cache = new Map<string, { value: GlobalSearchResult; expiresAt: number }>();
let pending: { query: string; controller: AbortController } | null = null;

export async function searchGlobalSite(query: string): Promise<GlobalSearchResult> {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) {
    return {
      projects: [],
      products: [],
      services: [],
      articles: [],
      licenses: [],
      pages: [],
      machinery: [],
      contracts: [],
      albums: [],
      faqs: [],
    };
  }

  const cached = cache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  if (pending) pending.controller.abort();
  const controller = new AbortController();
  pending = { query: normalized, controller };

  try {
    const value = await apiRequest<GlobalSearchResult>(
      `/search?q=${encodeURIComponent(normalized)}`,
      { signal: controller.signal },
    );
    cache.set(normalized, { value, expiresAt: Date.now() + 60_000 });
    return value;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw error;
  } finally {
    if (pending?.controller === controller) pending = null;
  }
}
