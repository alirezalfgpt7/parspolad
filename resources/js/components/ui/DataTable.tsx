import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Search } from 'lucide-react';
import { SearchableSelect } from './SearchableSelect.tsx';
import { Pagination } from './Pagination.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import portalLocalization from '../../data/portal-localization.json';

export type TableSortDirection = 'asc' | 'desc';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  align?: 'start' | 'end' | 'center';
  className?: string;
  hideable?: boolean;
  visibilityLabel?: string;
  sortKey?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  searchKeys?: Array<(row: T) => string>;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  pageSize?: number;
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (size: number) => void;
  currentPage?: number;
  lastPage?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  sortBy?: string;
  sortDirection?: TableSortDirection;
  onSortChange?: (sortBy: string, direction: TableSortDirection) => void;
  rowKey?: (row: T) => React.Key;
  loading?: boolean;
  loadingText?: React.ReactNode;
  emptyText?: React.ReactNode;
  actions?: React.ReactNode;
  mobileRenderer?: (row: T, visibleColumnKeys: string[]) => React.ReactNode;
  tableLabel?: string;
  headerVariant?: 'default' | 'primary';
  showCount?: boolean;
  visibleColumnKeys?: string[];
  onVisibleColumnKeysChange?: (keys: string[]) => void;
  columnVisibilityKey?: string;
  selectedRowKeys?: React.Key[];
  onSelectedRowKeysChange?: (keys: React.Key[]) => void;
  selectionColumnHideable?: boolean;
  selectionLabel?: (row: T) => string;
  selectAllLabel?: string;
}

const DEFAULT_PAGE_SIZES = [5, 10, 20, 50] as const;

const readHiddenColumnKeys = (storageKey: string): string[] => {
  if (typeof window === 'undefined') return [];
  const saved = window.localStorage.getItem(storageKey);
  if (!saved) return [];

  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === 'string')
      : [];
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
};

export function DataTable<T>({
  data,
  columns,
  searchKeys,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'جست‌وجو در جدول...',
  searchLabel = 'جست‌وجو در جدول',
  pageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  onPageSizeChange,
  currentPage,
  lastPage: remoteLastPage,
  total,
  onPageChange,
  sortBy,
  sortDirection,
  onSortChange,
  rowKey,
  loading = false,
  loadingText = 'در حال بارگذاری...',
  emptyText = 'داده‌ای برای نمایش وجود ندارد.',
  actions,
  mobileRenderer,
  tableLabel,
  headerVariant = 'default',
  showCount = true,
  visibleColumnKeys,
  onVisibleColumnKeysChange,
  columnVisibilityKey,
  selectedRowKeys = [],
  onSelectedRowKeysChange,
  selectionColumnHideable = true,
  selectionLabel = () => 'انتخاب ردیف',
  selectAllLabel = 'انتخاب ردیف‌های این صفحه',
}: DataTableProps<T>) {
  const bootstrap = useAppStore((state) => state.bootstrap);
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const tableTranslations: Record<string, string> = useMemo(() => ({
    ...portalLocalization.table_header_translations,
    ...bootstrap?.site?.table_header_translations,
  }), [bootstrap?.site?.table_header_translations]);
  const localize = (value: string) => isEnglish ? tableTranslations[value] ?? value : value;
  const localizedColumns = useMemo(() => columns.map((column) => ({
    ...column,
    header: typeof column.header === 'string' ? localize(column.header) : column.header,
    visibilityLabel: column.visibilityLabel ? localize(column.visibilityLabel) : undefined,
  })), [columns, isEnglish, tableTranslations]);
  const effectiveSearchPlaceholder = localize(searchPlaceholder);
  const effectiveSearchLabel = localize(searchLabel);
  const effectiveLoadingText = typeof loadingText === 'string' ? localize(loadingText) : loadingText;
  const effectiveEmptyText = typeof emptyText === 'string' ? localize(emptyText) : emptyText;
  const effectiveSelectionLabel = (row: T) => localize(selectionLabel(row));
  const effectiveSelectAllLabel = localize(selectAllLabel);
  const [uncontrolledSearch, setUncontrolledSearch] = useState('');
  const [uncontrolledSortBy, setUncontrolledSortBy] = useState<string | null>(null);
  const [uncontrolledSortDirection, setUncontrolledSortDirection] = useState<TableSortDirection>('asc');
  const [uncontrolledPage, setUncontrolledPage] = useState(1);
  const [uncontrolledPageSize, setUncontrolledPageSize] = useState(pageSize);
  const selectionEnabled = Boolean(onSelectedRowKeysChange);
  const selectedKeySet = new Set(selectedRowKeys);
  const getSelectionKey = (row: T): React.Key => rowKey ? rowKey(row) : data.indexOf(row);
  const selectionColumn: Column<T> | null = selectionEnabled ? {
    key: 'select',
    header: null,
    align: 'center',
    hideable: true,
    visibilityLabel: localize('انتخاب'),
    render: (row) => (
      <input
        type="checkbox"
        aria-label={effectiveSelectionLabel(row)}
        checked={selectedKeySet.has(getSelectionKey(row))}
        onChange={(event) => {
          const key = getSelectionKey(row);
          onSelectedRowKeysChange?.(event.target.checked
            ? [...selectedRowKeys, key]
            : selectedRowKeys.filter((selectedKey) => selectedKey !== key));
        }}
        className="h-4 w-4 accent-(--theme-primary)"
      />
    ),
  } : null;
  const effectiveColumns = selectionColumn
    ? [selectionColumn, ...localizedColumns.filter((column) => column.key !== 'select')]
    : localizedColumns;
  const canHideColumn = (column: Column<T>) => column.key === 'select'
    ? selectionEnabled && selectionColumnHideable
    : column.hideable ?? !['actions', 'select'].includes(column.key);
  const hideableColumnSignature = effectiveColumns
    .filter(canHideColumn)
    .map((column) => column.key)
    .join('|');
  const storageKey = `ppa:table-columns:${columnVisibilityKey || tableLabel || hideableColumnSignature}`;
  const [hiddenColumnKeys, setHiddenColumnKeys] = useState<string[]>(() => readHiddenColumnKeys(storageKey));
  useEffect(() => {
    if (typeof window !== 'undefined' && !onVisibleColumnKeysChange) {
      const currentColumns = new Set(hideableColumnSignature.split('|').filter(Boolean));
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(hiddenColumnKeys.filter((key) => currentColumns.has(key))),
      );
    }
  }, [hiddenColumnKeys, hideableColumnSignature, onVisibleColumnKeysChange, storageKey]);
  const isRemote = Boolean(onPageChange);
  const query = onSearchChange ? (searchValue ?? '') : uncontrolledSearch;
  const activeSortBy = onSortChange ? sortBy ?? null : uncontrolledSortBy;
  const activeSortDirection = onSortChange ? sortDirection ?? 'asc' : uncontrolledSortDirection;
  const activePage = onPageChange ? currentPage ?? 1 : uncontrolledPage;
  const activePageSize = onPageSizeChange ? pageSize : uncontrolledPageSize;
  const hideableColumns = effectiveColumns.filter(canHideColumn);
  const hideableColumnKeys = new Set(hideableColumns.map((column) => column.key));

  const filtered = useMemo(() => {
    let rows = data;
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!isRemote && normalizedQuery && searchKeys?.length) {
      rows = rows.filter((row) =>
        searchKeys.some((searchKey) => searchKey(row).toLocaleLowerCase().includes(normalizedQuery)),
      );
    }

    if (!isRemote && activeSortBy) {
      const column = effectiveColumns.find((item) => item.key === activeSortBy || item.sortKey === activeSortBy);
      if (column?.sortValue) {
        rows = [...rows].sort((first, second) => {
          const firstValue = column.sortValue!(first);
          const secondValue = column.sortValue!(second);
          if (firstValue < secondValue) return activeSortDirection === 'asc' ? -1 : 1;
          if (firstValue > secondValue) return activeSortDirection === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }

    return rows;
  }, [data, query, isRemote, searchKeys, activeSortBy, activeSortDirection, effectiveColumns]);

  const localLastPage = Math.max(1, Math.ceil(filtered.length / activePageSize));
  const lastPage = isRemote ? Math.max(1, remoteLastPage ?? 1) : localLastPage;
  const safePage = Math.min(activePage, lastPage);
  const visible = isRemote
    ? data
    : filtered.slice((safePage - 1) * activePageSize, safePage * activePageSize);
  const totalRows = isRemote ? (total ?? data.length) : filtered.length;
  const firstRow = totalRows === 0 ? 0 : (safePage - 1) * activePageSize + 1;
  const lastRow = Math.min(safePage * activePageSize, totalRows);
  const displayedColumns = effectiveColumns
    .filter((column) => (
      !hideableColumnKeys.has(column.key)
      || (onVisibleColumnKeysChange
        ? visibleColumnKeys?.includes(column.key) ?? true
        : !hiddenColumnKeys.includes(column.key))
    ))
    .map((column) => column.key === 'select'
      ? {
          ...column,
          header: (
            <input
              type="checkbox"
              aria-label={effectiveSelectAllLabel}
              checked={visible.length > 0 && visible.every((row) => selectedKeySet.has(getSelectionKey(row)))}
              onChange={(event) => {
                const visibleKeys = new Set(visible.map(getSelectionKey));
                const next = event.target.checked
                  ? [...new Set([...selectedRowKeys, ...visibleKeys])]
                  : selectedRowKeys.filter((key) => !visibleKeys.has(key));
                onSelectedRowKeysChange?.(next);
              }}
              className="h-4 w-4 accent-(--theme-primary)"
            />
          ),
        }
      : column);
  const hasSearch = Boolean(onSearchChange || searchKeys?.length);
  const hasColumnChooser = hideableColumns.length > 0;
  const hasToolbar = hasSearch || Boolean(actions) || pageSizeOptions.length > 0 || hasColumnChooser;

  const handlePageChange = (nextPage: number) => {
    if (onPageChange) onPageChange(nextPage);
    else setUncontrolledPage(nextPage);
  };

  const handleSort = (column: Column<T>) => {
    if (onSortChange) {
      const key = column.sortKey ?? column.key;
      const direction = activeSortBy === key && activeSortDirection === 'asc' ? 'desc' : 'asc';
      onSortChange(key, direction);
      return;
    }
    if (!column.sortValue) return;
    const key = column.sortKey ?? column.key;
    if (activeSortBy === key) {
      setUncontrolledSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc');
    } else {
      setUncontrolledSortBy(key);
      setUncontrolledSortDirection('asc');
    }
    setUncontrolledPage(1);
  };

  const toggleColumn = (columnKey: string) => {
    const currentVisibleKeys = onVisibleColumnKeysChange
      ? (visibleColumnKeys ?? hideableColumns.map((column) => column.key))
        .filter((key) => hideableColumnKeys.has(key))
      : hideableColumns
        .filter((column) => !hiddenColumnKeys.includes(column.key))
        .map((column) => column.key);
    if (currentVisibleKeys.includes(columnKey) && currentVisibleKeys.length <= 1) return;

    if (onVisibleColumnKeysChange) {
      onVisibleColumnKeysChange(
        currentVisibleKeys.includes(columnKey)
          ? currentVisibleKeys.filter((key) => key !== columnKey)
          : [...currentVisibleKeys, columnKey],
      );
      return;
    }

    setHiddenColumnKeys((current) => current.includes(columnKey)
      ? current.filter((key) => key !== columnKey)
      : [...current, columnKey]);
  };

  const renderTable = (rows: T[], responsive = false) => (
    <div className={responsive ? 'hidden overflow-x-auto rounded-t-2xl md:block' : 'overflow-x-auto rounded-t-2xl'}>
      <table aria-label={tableLabel} className="w-full border-collapse text-start text-sm tabular-nums">
        <thead>
          <tr className={`border-b border-(--theme-border) text-xs font-semibold ${
            headerVariant === 'primary'
              ? 'bg-(--theme-primary) text-(--theme-primary-foreground)'
              : 'bg-(--theme-surface-muted) text-(--theme-text-muted)'
          }`}>
            {displayedColumns.map((column) => {
              const sortKey = column.sortKey ?? column.key;
              const sortable = onSortChange ? Boolean(column.sortKey || column.sortValue) : Boolean(column.sortValue);
              const sorted = activeSortBy === sortKey;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={sortable && sorted ? activeSortDirection === 'asc' ? 'ascending' : 'descending' : undefined}
                  className={`whitespace-nowrap px-4 py-3 text-${column.align || 'start'} ${column.className || ''}`}
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(column)}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-(--theme-text)"
                    >
                      <span>{column.header}</span>
                      {sorted
                        ? activeSortDirection === 'asc'
                          ? <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          : <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        : <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />}
                    </button>
                  ) : column.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-(--theme-border)">
          {loading ? (
            Array.from({ length: Math.min(activePageSize, 5) }, (_, index) => (
              <tr key={index} className="animate-pulse">
                {displayedColumns.map((column) => (
                  <td key={column.key} className="px-4 py-3.5">
                    <div className="h-4 w-3/4 rounded bg-(--theme-surface-muted)" />
                  </td>
                ))}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={displayedColumns.length} className="px-4 py-12 text-center text-sm text-(--theme-text-muted)">
                {effectiveEmptyText}
              </td>
            </tr>
          ) : rows.map((row, index) => (
            <tr
              key={rowKey ? rowKey(row) : index}
              className="cursor-pointer transition-colors duration-150 hover:bg-(--theme-primary)/10"
            >
              {displayedColumns.map((column) => (
                <td key={column.key} className={`px-4 py-3.5 text-${column.align || 'start'} ${column.className || ''}`}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <section className="relative rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) text-(--theme-text) shadow-(--theme-card-shadow)">
      {hasToolbar && (
        <div className="flex flex-col gap-3 border-b border-(--theme-border) p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {hasSearch && (
              <label className="relative min-w-0 flex-1 sm:max-w-md">
                <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    if (onSearchChange) onSearchChange(event.target.value);
                    else {
                      setUncontrolledSearch(event.target.value);
                      setUncontrolledPage(1);
                    }
                  }}
                  placeholder={effectiveSearchPlaceholder}
                  aria-label={effectiveSearchLabel}
                  className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) py-2.5 pe-3 ps-10 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary) focus:ring-2 focus:ring-(--theme-primary)/15"
                />
              </label>
            )}
            {pageSizeOptions.length > 0 && (
              <div className="flex shrink-0 items-center gap-2 text-xs text-(--theme-text-muted)">
                <span>{localize('ردیف در صفحه')}</span>
                <div className="w-20">
                  <SearchableSelect
                    ariaLabel={localize('تعداد ردیف در هر صفحه')}
                    value={String(activePageSize)}
                    onChange={(value) => {
                      const nextPageSize = Number(value);
                      if (onPageSizeChange) onPageSizeChange(nextPageSize);
                      else setUncontrolledPageSize(nextPageSize);
                      handlePageChange(1);
                    }}
                    options={pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }))}
                    compact
                  />
                </div>
              </div>
            )}
            {hasColumnChooser && (
              <details className="relative shrink-0">
                <summary className="flex h-10.5 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) [&::-webkit-details-marker]:hidden">
                  <Columns3 className="h-4 w-4" aria-hidden="true" />
                  <span>{localize('ستون‌ها')}</span>
                </summary>
                <div className="theme-popover absolute inset-s-0 top-full z-50 mt-2 max-h-80 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-2.5 text-(--theme-text) shadow-xl">
                  <p className="px-2 py-1.5 text-xs font-bold text-(--theme-text-muted)">{localize('ستون‌های قابل نمایش')}</p>
                  {hideableColumns.map((column) => {
                    const checked = displayedColumns.some((item) => item.key === column.key);
                    return (
                      <label key={column.key} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-xs transition hover:bg-(--theme-surface-muted)">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={checked && displayedColumns.filter((item) => hideableColumnKeys.has(item.key)).length <= 1}
                          onChange={() => toggleColumn(column.key)}
                          className="h-4 w-4 shrink-0 accent-(--theme-primary)"
                        />
                        <span className="min-w-0">
                          {typeof column.visibilityLabel === 'string'
                            ? localize(column.visibilityLabel)
                            : column.visibilityLabel ?? column.header}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </details>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}

      {showCount && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-(--theme-text-muted) sm:px-5">
          <span>
            {totalRows > 0
              ? isEnglish
                ? `Showing ${firstRow.toLocaleString('en-US')} to ${lastRow.toLocaleString('en-US')} of ${totalRows.toLocaleString('en-US')}`
                : `نمایش ${firstRow.toLocaleString('fa-IR')} تا ${lastRow.toLocaleString('fa-IR')} از ${totalRows.toLocaleString('fa-IR')}`
              : localize('رکوردی برای نمایش نیست')}
          </span>
          {loading && <span aria-live="polite">{effectiveLoadingText}</span>}
        </div>
      )}
      {loading && !showCount && (
        <p role="status" className="px-4 py-2.5 text-center text-xs text-(--theme-text-muted)">
          {effectiveLoadingText}
        </p>
      )}

      {mobileRenderer ? (
        <>
          {renderTable(visible, true)}
          <div className="space-y-3 p-3 md:hidden">
            {loading ? (
              Array.from({ length: Math.min(activePageSize, 4) }, (_, index) => (
                <div key={index} className="h-24 animate-pulse rounded-xl bg-(--theme-surface-muted)" />
              ))
            ) : visible.length === 0 ? (
              <div className="px-3 py-10 text-center text-sm text-(--theme-text-muted)">{effectiveEmptyText}</div>
            ) : visible.map((row, index) => (
              <React.Fragment key={rowKey ? rowKey(row) : index}>
                {selectionColumn && displayedColumns.some((column) => column.key === 'select') ? (
                  <div className="flex min-w-0 items-start gap-2">
                    <div className="shrink-0 pt-3">{selectionColumn.render(row)}</div>
                    <div className="min-w-0 flex-1">
                      {mobileRenderer(row, displayedColumns.map((column) => column.key))}
                    </div>
                  </div>
                ) : mobileRenderer(row, displayedColumns.map((column) => column.key))}
              </React.Fragment>
            ))}
          </div>
        </>
      ) : renderTable(visible)}

      {lastPage > 1 && (
        <div className="border-t border-(--theme-border) px-4 pb-4 pt-1">
          <Pagination page={safePage} lastPage={lastPage} onChange={handlePageChange} />
        </div>
      )}
    </section>
  );
}
