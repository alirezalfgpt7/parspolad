import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Project } from '../../types/index.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { PublicBanner } from '../../components/common/PublicBanner.tsx';
import { ProjectCard } from '../../components/public/ProjectCard.tsx';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';

interface ProjectFilterOptions {
  categories: Array<{ id: number; slug: string; name_fa: string; name_en: string }>;
  years: number[];
  clients: Array<{ client_name_fa: string | null; client_name_en: string | null }>;
  locations: Array<{ location_fa: string | null; location_en: string | null }>;
  contract_types: Array<{ contract_type_fa: string | null; contract_type_en: string | null }>;
}

export const ProjectsPage: React.FC = () => {
  const { language, addToast, bootstrap } = useAppStore();
  const perPage = usePublicListingLimit('projects');
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const [filterOptions, setFilterOptions] = useState<ProjectFilterOptions>({
    categories: [],
    years: [],
    clients: [],
    locations: [],
    contract_types: [],
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [year, setYear] = useState('');
  const [client, setClient] = useState('');
  const [location, setLocation] = useState('');
  const [contractType, setContractType] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');

  const updateCategory = (value: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) {
        next.set('category', value);
      } else {
        next.delete('category');
      }
      return next;
    });
  };

  useEffect(() => {
    setPage(1);
  }, [category]);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: ProjectFilterOptions }>('/projects/filters')
      .then((response) => {
        if (active) setFilterOptions(response.data);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'دریافت گزینه‌های فیلتر پروژه ناموفق بود.');
      });

    return () => {
      active = false;
    };
  }, [addToast]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    if (category) params.set('category', category);
    if (year) params.set('year', year);
    if (client) params.set('client', client);
    if (location) params.set('location', location);
    if (contractType) params.set('contract_type', contractType);
    if (status) params.set('status', status);
    if (q) params.set('q', q);

    setLoading(true);
    let active = true;
    const timer = window.setTimeout(() => {
      apiRequest<{ data: Project[]; meta: { last_page: number } }>(`/projects?${params.toString()}`)
      .then((res) => {
        if (active) {
          setProjects(res.data);
          setLastPage(res.meta.last_page);
        }
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'دریافت فهرست پروژه‌ها ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, year, client, location, contractType, status, q, page, perPage, addToast]);

  const categoryOpts = useMemo(
    () => [
      { value: '', label: 'همه دسته‌های فنی' },
      ...filterOptions.categories.map((c) => ({ value: c.slug, label: language === 'fa' ? c.name_fa : c.name_en })),
    ],
    [filterOptions.categories, language]
  );

  const yearOpts = useMemo(() => {
    return [{ value: '', label: 'همه سال‌ها' }, ...filterOptions.years.map((value) => ({ value: String(value), label: String(value) }))];
  }, [filterOptions.years]);

  const clientOpts = useMemo(() => {
    return [
      { value: '', label: 'همه کارفرمایان' },
      ...filterOptions.clients.map((client) => {
        const value = client.client_name_fa || client.client_name_en || '';
        return { value: language === 'fa' ? client.client_name_fa || value : client.client_name_en || value, label: language === 'fa' ? client.client_name_fa || value : client.client_name_en || value };
      }),
    ];
  }, [filterOptions.clients, language]);

  const locationOpts = useMemo(() => {
    return [
      { value: '', label: 'همه موقعیت‌ها' },
      ...filterOptions.locations.map((location) => {
        const value = location.location_fa || location.location_en || '';
        return { value: language === 'fa' ? location.location_fa || value : location.location_en || value, label: language === 'fa' ? location.location_fa || value : location.location_en || value };
      }),
    ];
  }, [filterOptions.locations, language]);

  const typeOpts = useMemo(() => {
    return [
      { value: '', label: 'همه انواع قرارداد' },
      ...filterOptions.contract_types.map((contractType) => {
        const value = contractType.contract_type_fa || contractType.contract_type_en || '';
        return { value: language === 'fa' ? contractType.contract_type_fa || value : contractType.contract_type_en || value, label: language === 'fa' ? contractType.contract_type_fa || value : contractType.contract_type_en || value };
      }),
    ];
  }, [filterOptions.contract_types, language]);

  const hasActiveFilters = Boolean(category || year || client || location || contractType || status || q);
  const resetFilters = () => {
    updateCategory('');
    setYear('');
    setClient('');
    setLocation('');
    setContractType('');
    setStatus('');
    setQ('');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="projects" className="mb-8" />
      {bootstrap?.banners?.filter((banner) => banner.placement === 'projects_top').map((banner) => (
        <PublicBanner key={banner.id} banner={banner} language={language} />
      ))}

      <div
        id="projects-list"
        className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]"
        dir={language === 'fa' ? 'rtl' : 'ltr'}
      >
        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-(--theme-text)">
                <SlidersHorizontal className="h-4 w-4 text-(--theme-primary-ink)" aria-hidden="true" />
                {language === 'fa' ? 'فیلتر پروژه‌ها' : 'Project filters'}
              </h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-surface-muted)"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {language === 'fa' ? 'پاک‌کردن' : 'Clear'}
                </button>
              )}
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="project-search" className="mb-1.5 block text-xs font-medium text-(--theme-text-muted)">
                  {language === 'fa' ? 'جستجوی عنوان یا شماره قرارداد' : 'Search title or contract number'}
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" aria-hidden="true" />
                  <input
                    id="project-search"
                    type="search"
                    value={q}
                    onChange={(event) => {
                      setQ(event.target.value);
                      setPage(1);
                    }}
                    placeholder={language === 'fa' ? 'جستجو...' : 'Search...'}
                    className="h-10.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) pe-3 ps-9 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:outline-none"
                  />
                </div>
              </div>
              <SearchableSelect
                label={language === 'fa' ? 'دسته‌بندی فنی' : 'Technical category'}
                options={categoryOpts}
                value={category}
                onChange={updateCategory}
                allowClear
              />
              <SearchableSelect
                label={language === 'fa' ? 'سال اجرا' : 'Execution year'}
                options={yearOpts.map((option) => ({ ...option, label: language === 'fa' && option.value ? new Intl.NumberFormat('fa-IR').format(Number(option.value)) : option.label }))}
                value={year}
                onChange={(value) => { setYear(value); setPage(1); }}
                allowClear
              />
              <SearchableSelect
                label={language === 'fa' ? 'کارفرما' : 'Client'}
                options={clientOpts}
                value={client}
                onChange={(value) => { setClient(value); setPage(1); }}
                allowClear
              />
              <SearchableSelect
                label={language === 'fa' ? 'موقعیت جغرافیایی' : 'Location'}
                options={locationOpts}
                value={location}
                onChange={(value) => { setLocation(value); setPage(1); }}
                allowClear
              />
              <SearchableSelect
                label={language === 'fa' ? 'نوع قرارداد' : 'Contract type'}
                options={typeOpts}
                value={contractType}
                onChange={(value) => { setContractType(value); setPage(1); }}
                allowClear
              />
              <SearchableSelect
                label={language === 'fa' ? 'وضعیت پروژه' : 'Project status'}
                options={[
                  { value: '', label: language === 'fa' ? 'همه وضعیت‌ها' : 'All statuses' },
                  { value: 'completed', label: language === 'fa' ? 'تکمیل‌شده' : 'Completed' },
                  { value: 'in_progress', label: language === 'fa' ? 'در حال اجرا' : 'In progress' },
                  { value: 'planned', label: language === 'fa' ? 'در برنامه‌ریزی' : 'Planned' },
                  { value: 'contracted', label: language === 'fa' ? 'قراردادشده' : 'Contracted' },
                ]}
                value={status}
                onChange={(value) => { setStatus(value); setPage(1); }}
                allowClear
              />
            </div>
          </section>
        </aside>

        <section className="min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-96 animate-pulse rounded-2xl bg-(--theme-surface-muted)" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-12 text-center text-sm text-(--theme-text-muted) shadow-(--theme-card-shadow)">
              {language === 'fa' ? 'پروژه‌ای با فیلترهای انتخاب‌شده یافت نشد.' : 'No projects match the selected filters.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} language={language} />
              ))}
            </div>
          )}
          <Pagination page={page} lastPage={lastPage} onChange={setPage} />
        </section>
      </div>
    </div>
  );
};
