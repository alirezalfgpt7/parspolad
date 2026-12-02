import React, { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { cn } from '../../utils/i18n.ts';
import { useLiveSearch } from '../../hooks/useLiveSearch.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import './ExpandingSearchEffect.css';

interface ExpandingSearchEffectProps {
  placeholder?: string;
  onTriggerSearch: (initialQuery?: string) => void;
  className?: string;
}

/**
 * Effect 044: Expanding Search Bar
 * Collapses cleanly to an icon button and smoothly expands the text input on hover/focus.
 */
export const ExpandingSearchEffect: React.FC<ExpandingSearchEffectProps> = (props) => {
  const inRouter = useInRouterContext();
  return inRouter
    ? <ExpandingSearchWithRouter {...props} />
    : <ExpandingSearchInner {...props} onNavigate={(url) => window.location.assign(url)} />;
};

const ExpandingSearchWithRouter: React.FC<ExpandingSearchEffectProps> = (props) => {
  const navigate = useNavigate();
  return <ExpandingSearchInner {...props} onNavigate={navigate} />;
};

const ExpandingSearchInner: React.FC<
  ExpandingSearchEffectProps & { onNavigate: (url: string) => void }
> = ({
  placeholder = 'جستجو...',
  onTriggerSearch,
  className,
  onNavigate: navigate,
}) => {
  const language = useAppStore((state) => state.language);
  const isPersian = language === 'fa';
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const { results, loading } = useLiveSearch(query);
  const rootRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const normalized = query.trim();
    setOpen(normalized.length >= 2);
  }, [query]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onTriggerSearch(query.trim());
  };

  const go = (url: string) => {
    setOpen(false);
    setQuery('');
    navigate(url);
  };

  const searchResults = results || {
    projects: [],
    products: [],
    contracts: [],
    machinery: [],
    albums: [],
  };

  const sections = [
    {
      key: 'projects',
      label: isPersian ? 'پروژه‌ها' : 'Projects',
      items: searchResults.projects as Array<Record<string, unknown>> | undefined,
      title: (item: Record<string, unknown>) => String(isPersian ? item.title_fa : item.title_en ?? ''),
      description: (item: Record<string, unknown>) => String(isPersian ? item.summary_fa || item.contract_number : item.summary_en || item.contract_number || ''),
      image: (item: Record<string, unknown>) => item.image_url as string | undefined,
      url: (item: Record<string, unknown>) => `/projects/${String(item.slug)}`,
    },
    {
      key: 'products',
      label: isPersian ? 'محصولات' : 'Products',
      items: searchResults.products as Array<Record<string, unknown>> | undefined,
      title: (item: Record<string, unknown>) => String(isPersian ? item.name_fa : item.name_en ?? ''),
      description: (item: Record<string, unknown>) => String(isPersian ? item.summary_fa || item.model_code : item.summary_en || item.model_code || ''),
      image: (item: Record<string, unknown>) => item.image_url as string | undefined,
      url: (item: Record<string, unknown>) => `/products/${String(item.slug)}`,
    },
    {
      key: 'contracts',
      label: isPersian ? 'قراردادها' : 'Contracts',
      items: searchResults.contracts as Array<Record<string, unknown>> | undefined,
      title: (item: Record<string, unknown>) => String(isPersian ? item.title_fa : item.title_en ?? ''),
      description: (item: Record<string, unknown>) => String(isPersian ? item.scope_fa || item.contract_number : item.scope_en || item.contract_number || ''),
      image: (item: Record<string, unknown>) => item.image_url as string | undefined,
      url: () => '/contracts',
    },
    {
      key: 'machinery',
      label: isPersian ? 'ماشین‌آلات' : 'Machinery',
      items: searchResults.machinery as Array<Record<string, unknown>> | undefined,
      title: (item: Record<string, unknown>) => String(isPersian ? item.name_fa : item.name_en ?? ''),
      description: (item: Record<string, unknown>) => String(item.model || item.asset_code || ''),
      image: (item: Record<string, unknown>) => item.image_url as string | undefined,
      url: () => '/machinery',
    },
    {
      key: 'albums',
      label: isPersian ? 'آلبوم‌ها' : 'Photo Albums',
      items: searchResults.albums as Array<Record<string, unknown>> | undefined,
      title: (item: Record<string, unknown>) => String(isPersian ? item.title_fa : item.title_en ?? ''),
      description: (item: Record<string, unknown>) => String(isPersian ? item.description_fa : item.description_en || ''),
      image: (item: Record<string, unknown>) => item.image_url as string | undefined,
      url: (item: Record<string, unknown>) => `/albums/${String(item.slug)}`,
    },
  ].filter((section) => section.items?.length);

  return (
    <form
      ref={rootRef}
      onSubmit={handleSubmit}
      data-expanded={query.length > 0}
      className={cn('effect-expanding-search', className)}
      dir={isPersian ? 'rtl' : 'ltr'}
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="effect-expanding-search__input"
      />
      <button
        type="button"
        onClick={() => onTriggerSearch(query.trim())}
        aria-label={placeholder}
        className="effect-expanding-search__btn"
      >
        <Search className="h-4 w-4" />
      </button>
      {open && (
        <div className="effect-expanding-search__popover" role="listbox" aria-label={placeholder}>
          {loading && <div className="effect-expanding-search__status">{isPersian ? 'در حال جستجو...' : 'Searching...'}</div>}
          {!loading && sections.length === 0 && (
            <div className="effect-expanding-search__status">{isPersian ? 'نتیجه‌ای یافت نشد' : 'No results found'}</div>
          )}
          {!loading && sections.map((section) => (
            <div className="effect-expanding-search__section" key={section.key}>
              <div className={`effect-expanding-search__category effect-expanding-search__category--${section.key}`}>
                {section.label}
              </div>
              {(section.items || []).slice(0, 4).map((item, index) => (
                <button
                  type="button"
                  role="option"
                  key={String(item.id ?? index)}
                  className="effect-expanding-search__result"
                  onClick={() => go(section.url(item))}
                >
                  <ZeroBrokenImage
                    src={section.image(item)}
                    alt={String(section.title(item) ?? '')}
                    loading="lazy"
                    className="effect-expanding-search__thumb"
                  />
                  <span className="effect-expanding-search__text">
                    <strong>{String(section.title(item) ?? '')}</strong>
                    {section.description(item) && (
                      <small>{String(section.description(item) ?? '')}</small>
                    )}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <button type="button" className="effect-expanding-search__all" onClick={() => onTriggerSearch(query.trim())}>
            {isPersian ? 'مشاهدهٔ همهٔ نتایج' : 'View all results'}
          </button>
        </div>
      )}
    </form>
  );
};
