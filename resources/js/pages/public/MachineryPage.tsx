import React, { useEffect, useState } from 'react';
import { ArrowUpLeft, Download, Factory, MapPin, Search, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { Breadcrumb } from '../../components/ui/Breadcrumb.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SeoHead } from '../../components/common/SeoHead.tsx';

interface MachineryAssetRecord {
  id: number;
  name_fa: string | null;
  name_en: string | null;
  asset_code: string | null;
  model: string | null;
  year: string | null;
  location_fa: string | null;
  location_en: string | null;
  manufacturer_fa: string | null;
  manufacturer_en: string | null;
  serial_number: string | null;
  notes_fa: string | null;
  notes_en: string | null;
}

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

const PER_PAGE = 12;

const printable = (value: string | null): string => value?.trim() || '—';

export const MachineryPage: React.FC = () => {
  const language = useAppStore((state) => state.language);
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
      per_page: String(PER_PAGE),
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
          setError(requestError instanceof Error ? requestError.message : 'دریافت فهرست ماشین‌آلات ناموفق بود.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, retry, search]);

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
          setDocumentError(requestError instanceof Error ? requestError.message : 'دریافت اسناد تجهیزات ناموفق بود.');
        }
      });

    return () => {
      active = false;
    };
  }, [isPersian]);

  const number = (value: number): string => new Intl.NumberFormat(isPersian ? 'fa-IR' : 'en-US').format(value);
  const name = (asset: MachineryAssetRecord): string =>
    (isPersian ? asset.name_fa?.trim() || asset.name_en?.trim() : asset.name_en?.trim() || asset.name_fa?.trim())
      || '—';
  const manufacturer = (asset: MachineryAssetRecord): string =>
    printable(isPersian ? asset.manufacturer_fa : asset.manufacturer_en);
  const location = (asset: MachineryAssetRecord): string =>
    printable(isPersian ? asset.location_fa : asset.location_en);
  const notes = (asset: MachineryAssetRecord): string =>
    printable(isPersian ? asset.notes_fa : asset.notes_en);

  const labels = isPersian
    ? {
        title: 'ماشین‌آلات و تجهیزات تولیدی',
        subtitle: 'فهرست تجهیزات کارخانه بر اساس اطلاعات ثبت‌شده در سامانه؛ مشخصات ناموجود با خط تیره نمایش داده می‌شود.',
        ownershipNote: 'طبق فهرست ماشین‌آلات منبع، تجهیزات این فهرست متعلق به شرکت هستند و استیجاری نیستند.',
        count: 'دستگاه ثبت‌شده',
        search: 'جستجو در نام، کد، مدل یا شماره سریال',
        equipment: 'نام دستگاه',
        model: 'مدل و مشخصات',
        year: 'سال ساخت / خرید',
        location: 'محل استقرار',
        manufacturer: 'سازنده',
        serial: 'شماره سریال',
        notes: 'یادداشت',
        loading: 'در حال دریافت فهرست تجهیزات…',
        empty: 'موردی مطابق جستجوی شما پیدا نشد.',
        noData: 'هنوز تجهیزی برای نمایش ثبت نشده است.',
        retry: 'تلاش دوباره',
        about: 'بازگشت به درباره شرکت',
        results: 'نمایش',
        from: 'تا',
        of: 'از',
        documents: 'اسناد و فهرست‌های مرجع',
        documentError: 'دریافت اسناد مرجع ناموفق بود.',
      }
    : {
        title: 'Manufacturing Machinery & Equipment',
        subtitle: 'Factory equipment listed from the records maintained in this system. Unavailable details are shown as a dash.',
        ownershipNote: 'According to the source machinery register, the listed equipment is company-owned and not leased.',
        count: 'registered machines',
        search: 'Search name, asset code, model or serial number',
        equipment: 'Equipment',
        model: 'Model & specifications',
        year: 'Built / purchased',
        location: 'Location',
        manufacturer: 'Manufacturer',
        serial: 'Serial number',
        notes: 'Notes',
        loading: 'Loading equipment…',
        empty: 'No equipment matches your search.',
        noData: 'No equipment has been added yet.',
        retry: 'Try again',
        about: 'Back to About us',
        results: 'Showing',
        from: 'to',
        of: 'of',
        documents: 'Reference documents',
        documentError: 'Reference documents could not be loaded.',
      };

  const from = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const to = Math.min(page * PER_PAGE, total);

  return (
    <main className="mx-auto max-w-7xl space-y-7 px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title={labels.title}
        description={labels.subtitle}
        language={language}
      />
      <Breadcrumb items={[{ label: isPersian ? 'درباره شرکت' : 'About Us', to: '/about' }, { label: labels.title }]} />

      <section className="overflow-hidden rounded-3xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
        <div className="grid gap-6 bg-linear-to-br from-(--theme-primary)/10 via-(--theme-surface) to-(--theme-accent)/10 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-(--theme-primary) text-(--theme-primary-foreground) shadow-lg">
              <Factory className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wide text-(--theme-primary-ink)">
                {isPersian ? 'توانمندی تولید' : 'MANUFACTURING CAPABILITIES'}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold leading-snug text-(--theme-text) sm:text-3xl">
                {labels.title}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-(--theme-text-muted)">
                {labels.subtitle}
              </p>
              <p className="mt-2 text-xs font-medium text-(--theme-text-muted)">
                {labels.ownershipNote}
              </p>
            </div>
          </div>
          <Link
            to="/about"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-sm font-bold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:text-(--theme-primary-ink)"
          >
            <ArrowUpLeft className="h-4 w-4" aria-hidden="true" />
            {labels.about}
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
        {(documents.length > 0 || documentError) && (
          <div className="border-b border-(--theme-border) p-4 sm:p-5">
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
        <div className="flex flex-col gap-4 border-b border-(--theme-border) p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-base font-extrabold text-(--theme-text)">
              {isPersian ? 'فهرست تجهیزات' : 'Equipment register'}
            </h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)" aria-live="polite">
              {number(total)} {labels.count}
            </p>
          </div>
          <label className="relative block w-full sm:max-w-md">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-text-muted)" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={labels.search}
              aria-label={labels.search}
              className="h-11 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) ps-10 pe-3 text-sm text-(--theme-input-text) outline-none transition placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:ring-2 focus:ring-(--theme-primary)/15"
            />
          </label>
        </div>

        {error ? (
          <div role="alert" className="m-5 rounded-2xl border border-red-500/25 bg-red-500/5 p-5 text-center">
            <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
              className="mt-3 rounded-lg border border-red-500/30 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-500/10 dark:text-red-200"
            >
              {labels.retry}
            </button>
          </div>
        ) : loading ? (
          <p role="status" className="p-8 text-center text-sm text-(--theme-text-muted)">{labels.loading}</p>
        ) : assets.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Wrench className="mx-auto h-9 w-9 text-(--theme-text-muted)" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-(--theme-text)">
              {search ? labels.empty : labels.noData}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-[900px] w-full text-sm">
                <thead className="bg-(--theme-surface-muted) text-(--theme-text)">
                  <tr>
                    {[labels.equipment, labels.model, labels.year, labels.location, labels.manufacturer, labels.serial, labels.notes].map((heading) => (
                      <th key={heading} scope="col" className="whitespace-nowrap px-4 py-3.5 text-start text-xs font-extrabold">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--theme-border)">
                  {assets.map((asset) => (
                    <tr key={asset.id} className="align-top text-(--theme-text-muted) transition-colors hover:bg-(--theme-surface-muted)/60">
                      <td className="min-w-44 px-4 py-4">
                        <p className="font-bold text-(--theme-text)">{name(asset)}</p>
                        <p className="mt-1 font-mono text-xs" dir="ltr">{printable(asset.asset_code)}</p>
                      </td>
                      <td className="max-w-56 px-4 py-4">{printable(asset.model)}</td>
                      <td className="whitespace-nowrap px-4 py-4 tabular-nums">{printable(asset.year)}</td>
                      <td className="min-w-32 px-4 py-4">{location(asset)}</td>
                      <td className="min-w-32 px-4 py-4">{manufacturer(asset)}</td>
                      <td className="whitespace-nowrap px-4 py-4 font-mono text-xs" dir="ltr">{printable(asset.serial_number)}</td>
                      <td className="max-w-56 px-4 py-4">{notes(asset)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-3 lg:hidden">
              {assets.map((asset) => (
                <article key={asset.id} className="rounded-2xl border border-(--theme-border) bg-(--theme-surface) p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-(--theme-text)">{name(asset)}</h3>
                      <p className="mt-1 font-mono text-xs text-(--theme-text-muted)" dir="ltr">{printable(asset.asset_code)}</p>
                    </div>
                    <Wrench className="mt-1 h-4 w-4 shrink-0 text-(--theme-primary-ink)" aria-hidden="true" />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                    {[
                      [labels.model, printable(asset.model)],
                      [labels.year, printable(asset.year)],
                      [labels.manufacturer, manufacturer(asset)],
                      [labels.serial, printable(asset.serial_number)],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-(--theme-text-muted)">{label}</dt>
                        <dd className="mt-0.5 break-words font-semibold text-(--theme-text)">{value}</dd>
                      </div>
                    ))}
                    <div className="col-span-2 min-w-0">
                      <dt className="flex items-center gap-1 text-(--theme-text-muted)">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {labels.location}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-(--theme-text)">{location(asset)}</dd>
                    </div>
                    {notes(asset) !== '—' && (
                      <div className="col-span-2 min-w-0">
                        <dt className="text-(--theme-text-muted)">{labels.notes}</dt>
                        <dd className="mt-0.5 leading-6 text-(--theme-text)">{notes(asset)}</dd>
                      </div>
                    )}
                  </dl>
                </article>
              ))}
            </div>
          </>
        )}

        {!error && total > 0 && (
          <div className="border-t border-(--theme-border) px-4 py-3 sm:px-5">
            <p className="text-center text-xs text-(--theme-text-muted)">
              {labels.results} {number(from)} {labels.from} {number(to)} {labels.of} {number(total)}
            </p>
            <Pagination page={page} lastPage={lastPage} onChange={setPage} />
          </div>
        )}
      </section>
    </main>
  );
};
