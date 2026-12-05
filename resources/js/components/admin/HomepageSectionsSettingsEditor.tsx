import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { HOMEPAGE_BANNER_PLACEMENTS, publicListingDefinitions } from '../../utils/homepageSections.ts';
import type {
  HomepageSectionKey,
  HomepageSectionSetting,
  HomepageSectionsSettings,
  HomepageSelectedItem,
  PublicListingKey,
  PublicListingLimits,
} from '../../utils/homepageSections.ts';
import { SearchableSelect } from '../ui/SearchableSelect.tsx';

interface HomepageSectionsSettingsEditorProps {
  settings: HomepageSectionsSettings;
  onChange: (settings: HomepageSectionsSettings) => void;
  selectedHomeSection: HomepageSectionKey | '';
  publicListingLimits: PublicListingLimits;
  onPublicListingLimitsChange: (limits: PublicListingLimits) => void;
  showSectionSettings: boolean;
  showPublicListingLimits: boolean;
}

interface SectionDefinition {
  key: HomepageSectionKey;
  label: string;
  resource: string;
  modes: Array<{ value: string; label: string }>;
  max: number;
}

const sectionDefinitions: SectionDefinition[] = [
  {
    key: 'kpis',
    label: 'شاخص‌های عملکرد',
    resource: 'kpis',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 50,
  },
  {
    key: 'services',
    label: 'مسیر خدمات و توانمندی‌ها',
    resource: 'services',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده در خدمات' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 4,
  },
  {
    key: 'products',
    label: 'زنجیرهٔ محصولات و تجهیزات',
    resource: 'products',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده در محصولات' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 12,
  },
  {
    key: 'projects',
    label: 'کارنامهٔ اجرایی',
    resource: 'projects',
    modes: [
      { value: 'latest', label: 'پروژه‌های جدیدتر' },
      { value: 'oldest', label: 'پروژه‌های قدیمی‌تر' },
      { value: 'featured', label: 'پروژه‌های ویژه' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 12,
  },
  {
    key: 'partners',
    label: 'کارفرمایان و شرکا',
    resource: 'partners',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 50,
  },
  {
    key: 'articles',
    label: 'اخبار و مقالات',
    resource: 'articles',
    modes: [
      { value: 'latest', label: 'جدیدترین' },
      { value: 'oldest', label: 'قدیمی‌ترین' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 12,
  },
  {
    key: 'banners',
    label: 'بنرها و CTA صفحهٔ خانه',
    resource: 'banners',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده' },
      { value: 'selected', label: 'انتخاب دستی' },
    ],
    max: 50,
  },
];

const labelForRecord = (record: Record<string, unknown>): string => {
  for (const field of ['title_fa', 'name_fa', 'label_fa', 'title_en', 'name_en', 'key']) {
    const value = record[field];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return `رکورد #${String(record.id ?? '')}`;
};

interface HomepageRecordPickerProps {
  resource: string;
  sectionLabel: string;
  selectedItems: HomepageSelectedItem[];
  onChange: (items: HomepageSelectedItem[]) => void;
}

const HomepageRecordPicker: React.FC<HomepageRecordPickerProps> = ({
  resource,
  sectionLabel,
  selectedItems,
  onChange,
}) => {
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<HomepageSelectedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ per_page: '20' });
      let path: string;
      if (resource === 'projects') {
        if (search.trim()) params.set('q', search.trim());
        path = `/projects?${params.toString()}`;
      } else {
        params.set('page', '1');
        if (search.trim()) params.set('search', search.trim());
        path = `/admin/${resource}?${params.toString()}`;
      }

      apiRequest<{ data: Array<Record<string, unknown>> }>(path)
        .then((response) => {
          if (!Array.isArray(response.data)) {
            throw new TypeError('Homepage section picker response must include a data array.');
          }
          const records = response.data
            .filter((record) => resource !== 'banners' || (
              typeof record.placement === 'string' &&
              HOMEPAGE_BANNER_PLACEMENTS.some((placement) => placement === record.placement) &&
              record.is_active === true
            ))
            .filter((record) => resource !== 'partners' || record.is_active === true)
            .flatMap((record): HomepageSelectedItem[] => {
              const id = Number(record.id);
              return Number.isInteger(id) && id > 0 ? [{ id, label: labelForRecord(record) }] : [];
            });
          if (active) setOptions(records);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setOptions([]);
          setError(cause instanceof Error ? cause.message : 'دریافت گزینه‌ها ناموفق بود.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [resource, search]);

  const toggleItem = (item: HomepageSelectedItem, checked: boolean) => {
    onChange(
      checked
        ? [...selectedItems.filter((selected) => selected.id !== item.id), item]
        : selectedItems.filter((selected) => selected.id !== item.id),
    );
  };

  const moveItem = (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= selectedItems.length) return;
    const reordered = [...selectedItems];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    onChange(reordered);
  };

  return (
    <div className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3">
      <label className="relative block">
        <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={`جست‌وجو در گزینه‌های ${sectionLabel}`}
          placeholder={`جست‌وجوی ${sectionLabel}...`}
          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) py-2 ps-9 pe-3 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)"
        />
      </label>

      {selectedItems.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-(--theme-text-muted)">ترتیب نمایش انتخاب‌ها</p>
          <ol className="max-h-36 space-y-1 overflow-y-auto">
            {selectedItems.map((item, index) => (
              <li key={item.id} className="flex items-center gap-2 rounded-lg bg-(--theme-surface-muted) px-2 py-1.5">
                <span className="min-w-0 flex-1 truncate text-xs text-(--theme-text)">{item.label}</span>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveItem(index, -1)}
                  aria-label={`انتقال ${item.label} به بالا`}
                  className="rounded p-1 text-(--theme-text-muted) hover:text-(--theme-primary-ink) disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === selectedItems.length - 1}
                  onClick={() => moveItem(index, 1)}
                  aria-label={`انتقال ${item.label} به پایین`}
                  className="rounded p-1 text-(--theme-text-muted) hover:text-(--theme-primary-ink) disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleItem(item, false)}
                  aria-label={`حذف ${item.label} از انتخاب‌ها`}
                  className="rounded px-1.5 py-0.5 text-xs font-bold text-red-600 hover:bg-red-500/10"
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-(--theme-text-muted)" role="status">در حال جست‌وجوی رکوردها...</p>
      ) : error ? (
        <p className="text-xs text-red-600" role="alert">{error}</p>
      ) : options.length > 0 ? (
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-(--theme-border) p-2">
          {options.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs text-(--theme-text) hover:bg-(--theme-surface-muted)">
              <input
                type="checkbox"
                checked={selectedItems.some((selected) => selected.id === option.id)}
                onChange={(event) => toggleItem(option, event.target.checked)}
                className="h-4 w-4 accent-(--theme-primary)"
              />
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
            </label>
          ))}
        </div>
      ) : (
        <p className="text-xs text-(--theme-text-muted)">رکوردی برای این جست‌وجو پیدا نشد.</p>
      )}
    </div>
  );
};

export const HomepageSectionsSettingsEditor: React.FC<HomepageSectionsSettingsEditorProps> = ({
  settings,
  onChange,
  selectedHomeSection,
  publicListingLimits,
  onPublicListingLimitsChange,
  showSectionSettings,
  showPublicListingLimits,
}) => {
  const [selectedListingKey, setSelectedListingKey] = useState('');
  const selectedSection = sectionDefinitions.find((definition) => definition.key === selectedHomeSection);
  const selectedSetting = selectedSection ? settings[selectedSection.key] : undefined;
  const selectedListing = publicListingDefinitions.find((definition) => definition.key === selectedListingKey);
  const listingOptions = publicListingDefinitions.map((definition) => ({
    value: definition.key,
    label: definition.label,
    sublabel: 'صفحهٔ عمومی',
  }));

  const updateSection = (key: HomepageSectionKey, patch: Partial<HomepageSectionSetting>) => {
    onChange({ ...settings, [key]: { ...settings[key], ...patch } });
  };

  const updatePublicListingLimit = (key: PublicListingKey, value: string, max: number) => {
    const count = Number(value);
    onPublicListingLimitsChange({
      ...publicListingLimits,
      [key]: Number.isFinite(count) ? Math.min(max, Math.max(1, Math.floor(count))) : 1,
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
      {showSectionSettings && (
        <div className="space-y-4">
          <header>
            <h3 className="text-sm font-extrabold text-(--theme-text)">تنظیم نمایش و انتساب محتوا</h3>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
              این فهرست به سکشن انتخاب‌شده در پنل بالا متصل است. با انتخاب هر مورد، روش نمایش به «انتخاب دستی» تغییر می‌کند.
            </p>
          </header>
          {selectedSection && selectedSetting ? (
            <article className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <h4 className="text-xs font-bold text-(--theme-text)">{selectedSection.label}</h4>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                <SearchableSelect
                  label="روش انتخاب منبع"
                  value={selectedSetting.mode}
                  onChange={(mode) => updateSection(selectedSection.key, { mode })}
                  options={selectedSection.modes}
                  compact
                />
                <label className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
                  تعداد نمایش
                  <input
                    type="number"
                    min="0"
                    max={selectedSection.max}
                    value={selectedSetting.limit}
                    onChange={(event) => {
                      const count = Number(event.target.value);
                      updateSection(selectedSection.key, {
                        limit: Number.isFinite(count)
                          ? Math.min(selectedSection.max, Math.max(0, Math.floor(count)))
                          : 0,
                      });
                    }}
                    className="h-10 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 text-sm text-(--theme-input-text)"
                  />
                </label>
              </div>
              <HomepageRecordPicker
                key={selectedSection.key}
                resource={selectedSection.resource}
                sectionLabel={selectedSection.label}
                selectedItems={selectedSetting.selected_items}
                onChange={(selected_items) => updateSection(selectedSection.key, {
                  mode: 'selected',
                  selected_items,
                })}
              />
            </article>
          ) : (
            <p className="rounded-xl border border-dashed border-(--theme-border) p-4 text-xs leading-5 text-(--theme-text-muted)">
              ابتدا سکشن موردنظر را در تنظیمات بالایی انتخاب کنید.
            </p>
          )}
        </div>
      )}

      {showPublicListingLimits && (
        <div className="space-y-4">
          <header>
            <h3 className="text-sm font-extrabold text-(--theme-text)">تعداد نمایش صفحات عمومی</h3>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
              تعداد رکوردهای هر صفحهٔ عمومی را جدا از محتوای سکشن‌های خانه تنظیم کنید.
            </p>
          </header>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.5fr)]">
            <SearchableSelect
              options={listingOptions}
              value={selectedListingKey}
              onChange={setSelectedListingKey}
              label="انتخاب صفحهٔ عمومی"
              placeholder="انتخاب صفحه..."
            />
            {selectedListing ? (
              <article className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
                <div>
                  <h4 className="text-xs font-bold text-(--theme-text)">{selectedListing.label}</h4>
                  <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                    تعداد رکوردهای هر صفحه در فهرست عمومی.
                  </p>
                </div>
                <label className="block max-w-48 space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
                  تعداد نمایش در هر صفحه
                  <input
                    type="number"
                    min="1"
                    max={selectedListing.maxLimit}
                    value={publicListingLimits[selectedListing.key]}
                    onChange={(event) => updatePublicListingLimit(
                      selectedListing.key,
                      event.target.value,
                      selectedListing.maxLimit,
                    )}
                    className="h-10 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 text-sm text-(--theme-input-text)"
                  />
                </label>
              </article>
            ) : (
              <p className="rounded-xl border border-dashed border-(--theme-border) p-4 text-xs leading-5 text-(--theme-text-muted)">
                برای تنظیم تعداد نمایش، یک صفحهٔ عمومی انتخاب کنید.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
