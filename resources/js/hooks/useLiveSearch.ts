import { useEffect, useRef, useState } from 'react';
import { GlobalSearchResult, searchGlobalSite } from '../services/globalSearch.ts';

export function useLiveSearch<T = GlobalSearchResult>(query: string, debounceMs = 220) {
  const [results, setResults] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const requestRef = useRef(0);

  useEffect(() => {
    const normalized = query.trim();
    const requestId = ++requestRef.current;
    if (!normalized) {
      setLoading(false);
      setResults(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const value = await searchGlobalSite(normalized);
        if (requestRef.current === requestId) setResults(value as T);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        if (requestRef.current === requestId) setResults(null);
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [debounceMs, query]);

  return { results, loading };
}
