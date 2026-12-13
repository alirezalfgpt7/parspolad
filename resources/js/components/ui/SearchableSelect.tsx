import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, LoaderCircle, Search, X } from 'lucide-react';
import { cn } from '../../utils/i18n.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { registerAdminSearchableControl } from '../layout/adminCommandCatalog.ts';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  style?: React.CSSProperties;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  allowClear?: boolean;
  className?: string;
  disabled?: boolean;
  serverSearch?: boolean;
  onSearchChange?: (query: string) => void;
  searchLoading?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  portal?: boolean;
  onMouseDown?: React.MouseEventHandler<HTMLButtonElement>;
  buttonClassName?: string;
  buttonStyle?: React.CSSProperties;
  startAdornment?: React.ReactNode;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder,
  label,
  allowClear = false,
  className,
  disabled = false,
  serverSearch = false,
  onSearchChange,
  searchLoading = false,
  compact = false,
  ariaLabel,
  portal = false,
  onMouseDown,
  buttonClassName,
  buttonStyle,
  startAdornment,
}) => {
  const language = useAppStore((state) => state.language);
  const placeholderText = placeholder ?? (language === 'fa' ? 'انتخاب کنید...' : 'Select...');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const controlId = useId();
  const listboxId = `${controlId}-options`;
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>();

  useEffect(() => {
    const root = containerRef.current;
    const trigger = buttonRef.current;
    if (!root || !trigger || disabled) return undefined;

    return registerAdminSearchableControl(root, {
      id: controlId,
      label: ariaLabel ?? label ?? placeholderText,
      options: options.map(({ value: optionValue, label: optionLabel, sublabel }) => ({
        value: optionValue,
        label: optionLabel,
        sublabel,
      })),
      trigger,
      select: (optionValue) => {
        if (!options.some((option) => option.value === optionValue)) return false;
        onChange(optionValue);
        setOpen(false);
        return true;
      },
    });
  }, [ariaLabel, controlId, disabled, label, onChange, options, placeholderText]);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    if (serverSearch) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query, serverSearch]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current && !containerRef.current.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 20);
      onSearchChange?.('');
    } else {
      setQuery('');
      onSearchChange?.('');
    }
  }, [open, onSearchChange]);

  useLayoutEffect(() => {
    if (!open || !portal) return;

    const updatePopoverPosition = () => {
      const trigger = buttonRef.current;
      const popover = popoverRef.current;
      if (!trigger || !popover) return;

      const triggerRect = trigger.getBoundingClientRect();
      const popoverRect = popover.getBoundingClientRect();
      const margin = 8;
      const width = Math.min(
        Math.max(triggerRect.width, 112),
        window.innerWidth - margin * 2,
      );
      const left = Math.min(
        Math.max(triggerRect.left, margin),
        window.innerWidth - width - margin,
      );
      const roomBelow = window.innerHeight - triggerRect.bottom - margin;
      const roomAbove = triggerRect.top - margin;
      const placeAbove = roomBelow < popoverRect.height && roomAbove > roomBelow;
      const top = placeAbove
        ? Math.max(margin, triggerRect.top - popoverRect.height - 6)
        : Math.min(triggerRect.bottom + 6, window.innerHeight - popoverRect.height - margin);

      setPopoverStyle({
        position: 'fixed',
        top,
        left,
        width,
        maxHeight: window.innerHeight - margin * 2,
        zIndex: 1050,
      });
    };

    updatePopoverPosition();
    window.addEventListener('resize', updatePopoverPosition);
    window.addEventListener('scroll', updatePopoverPosition, true);

    return () => {
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [open, portal, filtered.length, searchLoading, compact]);

  const popover = open && (
    <div
      ref={popoverRef}
      style={portal ? popoverStyle : undefined}
      className={cn(
        'theme-popover z-50 flex min-w-28 max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-lg border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) shadow-lg',
        portal ? 'fixed' : 'absolute inset-x-0 mt-1.5',
      )}
    >
      <div className={cn(
        'flex items-center gap-2 border-b border-(--theme-border) bg-(--theme-surface-muted)',
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
      )}>
        {searchLoading
          ? <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-(--theme-placeholder)" />
          : <Search className="h-4 w-4 shrink-0 text-(--theme-placeholder)" />}
        <input
          ref={searchRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            onSearchChange?.(e.target.value);
          }}
          placeholder={language === 'fa' ? 'جستجو ...' : 'Search...'}
          className="w-full bg-transparent text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:outline-none"
        />
      </div>
      <ul
        id={listboxId}
        role="listbox"
        aria-label={ariaLabel ?? label ?? placeholderText}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto py-1',
          compact ? 'max-h-[min(12rem,35dvh)]' : 'max-h-60',
        )}
      >
        {searchLoading ? (
          <li className="px-3 py-3 text-center text-xs text-(--theme-text-muted)" role="status">
            {language === 'fa' ? 'در حال جست‌وجو...' : 'Searching...'}
          </li>
        ) : filtered.length === 0 ? (
          <li className="px-3 py-3 text-center text-xs text-(--theme-text-muted)">
            {language === 'fa' ? 'موردی یافت نشد' : 'No results found'}
          </li>
        ) : (
          filtered.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 text-start text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)',
                    compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm',
                    isSelected && 'bg-(--theme-surface-muted) font-semibold text-(--theme-primary-ink)'
                  )}
                >
                  <span className="min-w-0 truncate" style={opt.style}>
                    {opt.label}
                    {opt.sublabel && (
                      <span className="ms-2 inline-block max-w-[45%] truncate align-bottom text-xs font-normal text-(--theme-text-muted)">
                        {opt.sublabel}
                      </span>
                    )}
                  </span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-(--theme-primary-ink)" />}
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );

  return (
    <div
      ref={containerRef}
      data-command-search-select={controlId}
      className={cn('relative min-w-0 w-full', className)}
    >
      {label && (
        <label htmlFor={controlId} className="mb-1.5 block text-xs font-medium text-(--theme-text)">
          {label}
        </label>
      )}
      <button
        id={controlId}
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel ?? label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onMouseDown={onMouseDown}
        onClick={() => setOpen((o) => !o)}
        style={{
          backgroundColor: 'color-mix(in srgb, var(--theme-surface-muted) 60%, var(--theme-border-strong))',
          ...buttonStyle,
        }}
        className={cn(
          'flex min-w-0 w-full items-center justify-between gap-2 rounded-lg border border-(--theme-input-border) bg-(--theme-surface-muted) text-start text-(--theme-input-text) transition-colors hover:border-(--theme-border-strong) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary)',
          compact ? 'min-h-9 px-2.5 py-1.5 text-xs' : 'min-h-10.5 px-3 py-2 text-sm',
          buttonClassName,
          disabled && 'cursor-not-allowed opacity-60'
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {startAdornment}
          <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-(--theme-text-muted)')}>
            <span style={selected?.style}>{selected ? selected.label : placeholderText}</span>
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {allowClear && value && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="rounded p-0.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-text)"
              aria-label={language === 'fa' ? 'پاک کردن' : 'Clear'}
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className={cn('h-4 w-4 text-(--theme-text-muted) transition-transform', open && 'rotate-180')} />
        </span>
      </button>

      {portal && popover && typeof document !== 'undefined'
        ? createPortal(popover, document.body)
        : popover}
    </div>
  );
};
