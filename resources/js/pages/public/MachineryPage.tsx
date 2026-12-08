import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { Breadcrumb } from '../../components/ui/Breadcrumb.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { CmsPageHeader } from '../../components/common/CmsPageHeader.tsx';
import { SeoHead } from '../../components/common/SeoHead.tsx';
import { MachineryCard, type MachineryAssetRecord } from '../../components/public/MachineryCard.tsx';
import { DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS } from '../../utils/brandingDefaults.ts';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';

interface MachineryListResponse {
  data: MachineryAssetRecord[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

interface MachineryDocument {
  url: string;
  label: string;
}

export const MachineryPage: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const theme = useAppStore((state) => state.previewTheme || state.bootstrap?.theme);
  const perPage = usePublicListingLimit('machinery');
  const [assets, setAssets] = useState<MachineryAssetRecord[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [documents, setDocuments] = useState<MachineryDocument[]>([]);
  const [documentError, setDocumentError] = useState('');
  const [retry, setRetry] = useState(0);
  const isPersian = language === 'fa';
  const savedTitleSettings = theme?.public_page_title_settings;
  const legacyWaveColor = savedTitleSettings?.wave_color || DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS.wave_color;
  const titleSettings = {
    ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
    ...savedTitleSettings,
    wave_colors: savedTitleSettings?.wave_colors ?? [legacyWaveColor, legacyWaveColor, legacyWaveColor],
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });
    if (search) query.set('search', search);

    setLoading(true);
    setError('');
    apiRequest<MachineryListResponse>(`/machinery?${query.toString()}`)
      .then((response) => {
        if (!active) return;
        setAssets(response.data);
        setLastPage(response.meta.last_page);
        setTotal(response.meta.total);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error
            ? requestError.message
            : isPersian ? 'دریافت فهرست ماشین‌آلات ناموفق بود.' : 'The machinery list could not be loaded.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, perPage, retry, search]);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: { metadata?: Record<string, unknown> } }>('/pages/about')
      .then(({ data }) => {
        if (!active) return;
        const metadata = data.metadata ?? {};
        const available = [1, 2].flatMap((index) => {
          const url = metadata[`download_${index}_url`];
          const label = metadata[`download_${index}_label_${isPersian ? 'fa' : 'en'}`];
          if (typeof url !== 'string' || typeof label !== 'string' || !url.trim() || !label.trim()) return [];
          try {
            const parsedUrl = new URL(url, window.location.origin);
            return ['http:', 'https:'].includes(parsedUrl.protocol)
              ? [{ url: parsedUrl.href, label }]
              : [];
          } catch {
            return [];
          }
        });
        setDocuments(available);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setDocumentError(requestError instanceof Error
            ? requestError.message
            : isPersian ? 'دریافت اسناد تجهیزات ناموفق بود.' : 'Equipment documents could not be loaded.');
        }
      });

    return () => {
      active = false;
    };
  }, [isPersian]);

  const number = (value: number): string => new Intl.NumberFormat(isPersian ? 'fa-IR' : 'en-US').format(value);
  const labels = isPersian
    ? {
        title: 'ماشین‌آلات و تجهیزات تولیدی',
        subtitle: 'فهرست تجهیزات کارخانه بر اساس اطلاعات ثبت‌شده در سامانه؛ مشخصات ناموجود با خط تیره نمایش داده می‌شود.',
        count: 'دستگاه ثبت‌شده',
        search: 'جستجو در نام، کد، مدل یا شماره سریال',
        loading: 'در حال دریافت فهرست تجهیزات…',
        empty: 'موردی مطابق جستجوی شما پیدا نشد.',
        noData: 'هنوز تجهیزی برای نمایش ثبت نشده است.',
        retry: 'تلاش دوباره',
        list: 'فهرست تجهیزات',
        documents: 'اسناد و فهرست‌های مرجع',
        documentError: 'دریافت اسناد مرجع ناموفق بود.',
      }
    : {
        title: 'Manufacturing Machinery & Equipment',
        subtitle: 'Factory equipment listed from the records maintained in this system. Unavailable details are shown as a dash.',
        count: 'registered machines',
        search: 'Search name, asset code, model or serial number',
        loading: 'Loading equipment…',
        empty: 'No equipment matches your search.',
        noData: 'No equipment has been added yet.',
        retry: 'Try again',
        list: 'Equipment register',
        documents: 'Reference documents',
        documentError: 'Reference documents could not be loaded.',
      };

  return (
    <main className="mx-auto max-w-7xl space-y-7 px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title={labels.title}
        description={labels.subtitle}
        language={language}
      />
      <Breadcrumb items={[{ label: isPersian ? 'درباره شرکت' : 'About Us', to: '/about' }, { label: labels.title }]} />

      <section className="space-y-3">
        <CmsPageHeader
          title={labels.title}
          subtitle={labels.subtitle}
          badge={isPersian ? 'توانمندی تولید' : 'MANUFACTURING CAPABILITIES'}
          settings={titleSettings}
          titleClassName="text-2xl font-extrabold leading-snug sm:text-3xl"
        />
      </section>

      <section className="space-y-3">
        {(documents.length > 0 || documentError) && (
          <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 sm:p-5">
            <h2 className="text-sm font-extrabold text-(--theme-text)">{labels.documents}</h2>
            {documentError ? (
              <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-300">
                {labels.documentError} {documentError}
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {documents.map((document) => (
                  <a
                    key={document.url}
                    href={document.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:text-(--theme-primary-ink)"
                  >
                    <Download className="h-4 w-4 text-(--theme-primary-ink)" aria-hidden="true" />
                    {document.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-(--theme-text)">{labels.list}</h2>
              <p className="mt-1 text-xs text-(--theme-text-muted)" aria-live="polite">
                {number(total)} {labels.count}
              </p>
            </div>
            <label className="relative block w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  setPage(1);
                }}
                aria-label={labels.search}
                placeholder={labels.search}
                className="h-11 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) ps-10 pe-3 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary) focus:ring-2 focus:ring-(--theme-primary)/15"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <p role="status" className="rounded-2xl border border-(--theme-border) bg-(--theme-surface) p-8 text-center text-sm text-(--theme-text-muted)">
            {labels.loading}
          </p>
        ) : error ? (
          <div role="alert" className="space-y-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-center text-sm text-red-700 dark:text-red-200">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
              className="rounded-lg border border-red-500/30 px-4 py-2 text-xs font-bold transition hover:bg-red-500/10"
            >
              {labels.retry}
            </button>
          </div>
        ) : assets.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-(--theme-border) bg-(--theme-surface) p-8 text-center text-sm text-(--theme-text-muted)">
            {search ? labels.empty : labels.noData}
          </p>
        ) : (
          <div
            id="machinery-list"
            className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            {assets.map((asset) => (
              <MachineryCard key={asset.id} asset={asset} language={language} />
            ))}
          </div>
        )}

        {!loading && !error && assets.length > 0 && (
          <Pagination page={page} lastPage={lastPage} onChange={setPage} />
        )}
      </section>
    </main>
  );
};
