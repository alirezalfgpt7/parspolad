import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/i18n.ts';
import { useAppStore } from '../../store/useAppStore.ts';

interface PaginationProps {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ page, lastPage, onChange }) => {
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  if (lastPage <= 1) return null;
  const pages: Array<number | 'left-ellipsis' | 'right-ellipsis'> = lastPage <= 7
    ? Array.from({ length: lastPage }, (_, i) => i + 1)
    : page <= 4
      ? [1, 2, 3, 4, 5, 'right-ellipsis', lastPage]
      : page >= lastPage - 3
        ? [1, 'left-ellipsis', lastPage - 4, lastPage - 3, lastPage - 2, lastPage - 1, lastPage]
        : [1, 'left-ellipsis', page - 1, page, page + 1, 'right-ellipsis', lastPage];

  return (
    <div className="mt-6 flex items-center justify-center gap-1.5 tabular-nums">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted) disabled:opacity-40"
        aria-label={isEnglish ? 'Previous page' : 'صفحه قبل'}
      >
        {isEnglish ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button>
      {pages.map((p) => p === 'left-ellipsis' || p === 'right-ellipsis' ? (
        <span key={p} className="px-1 text-(--theme-text-muted)" aria-hidden="true">…</span>
      ) : (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={cn(
            'flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-sm font-medium transition-colors',
            p === page
              ? 'border-(--theme-primary) bg-(--theme-primary) text-(--theme-primary-foreground)'
              : 'border-(--theme-border) bg-(--theme-surface) text-(--theme-text) hover:bg-(--theme-surface-muted)'
          )}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted) disabled:opacity-40"
        aria-label={isEnglish ? 'Next page' : 'صفحه بعد'}
      >
        {isEnglish ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </div>
  );
};
