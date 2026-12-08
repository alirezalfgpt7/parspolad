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
import { useAppStore } from '../../store/useAppStore.ts';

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
  labelEn: string;
  resource: string;
  modes: Array<{ value: string; label: string; labelEn: string }>;
  max: number;
}

const sectionDefinitions: SectionDefinition[] = [
  {
    key: 'kpis',
    label: 'شاخص‌های عملکرد',
    labelEn: 'Performance metrics',
    resource: 'kpis',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده', labelEn: 'Saved order' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 50,
  },
  {
    key: 'services',
    label: 'مسیر خدمات و توانمندی‌ها',
    labelEn: 'Services and capabilities',
    resource: 'services',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده در خدمات', labelEn: 'Saved services order' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 4,
  },
  {
    key: 'products',
    label: 'زنجیرهٔ محصولات و تجهیزات',
    labelEn: 'Products and equipment',
    resource: 'products',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده در محصولات', labelEn: 'Saved products order' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 12,
  },
  {
    key: 'projects',
    label: 'کارنامهٔ اجرایی',
    labelEn: 'Project portfolio',
    resource: 'projects',
    modes: [
      { value: 'latest', label: 'پروژه‌های جدیدتر', labelEn: 'Newest projects' },
      { value: 'oldest', label: 'پروژه‌های قدیمی‌تر', labelEn: 'Oldest projects' },
      { value: 'featured', label: 'پروژه‌های ویژه', labelEn: 'Featured projects' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 12,
  },
  {
    key: 'partners',
    label: 'کارفرمایان و شرکا',
    labelEn: 'Clients and partners',
    resource: 'partners',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده', labelEn: 'Saved order' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 50,
  },
  {
    key: 'articles',
    label: 'اخبار و مقالات',
    labelEn: 'News and articles',
    resource: 'articles',
    modes: [
      { value: 'latest', label: 'جدیدترین', labelEn: 'Newest first' },
      { value: 'oldest', label: 'قدیمی‌ترین', labelEn: 'Oldest first' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 12,
  },
  {
    key: 'banners',
    label: 'بنرها و CTA صفحهٔ خانه',
    labelEn: 'Homepage banners and CTAs',
    resource: 'banners',
    modes: [
      { value: 'ordered', label: 'ترتیب ثبت‌شده', labelEn: 'Saved order' },
      { value: 'selected', label: 'انتخاب دستی', labelEn: 'Manual selection' },
    ],
    max: 50,
  },
];

const publicListingEnglishLabels: Record<PublicListingKey, string> = {
  products: 'Products page',
  projects: 'Projects page',
  articles: 'News and articles page',
  services: 'Services page',
  machinery: 'Machinery page',
  contracts: 'Contracts page',
  licenses: 'Certificates page',
  faqs: 'Frequently asked questions page',
  albums: 'Albums page',
};

const labelForRecord = (record: Record<string, unknown>, isEnglish: boolean): string => {
  const fields = isEnglish
    ? ['title_en', 'name_en', 'label_en', 'title_fa', 'name_fa', 'label_fa', 'key']
    : ['title_fa', 'name_fa', 'label_fa', 'title_en', 'name_en', 'label_en', 'key'];
  for (const field of fields) {
    const value = record[field];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return isEnglish ? `Record #${String(record.id ?? '')}` : `رکورد #${String(record.id ?? '')}`;
};
interface HomepageRecordPickerProps {
  resource: string;
  sectionLabel: string;
  sectionLabelEn: string;
  selectedItems: HomepageSelectedItem[];
  onChange: (items: HomepageSelectedItem[]) => void;
}

const HomepageRecordPicker: React.FC<HomepageRecordPickerProps> = ({
  resource,
  sectionLabel,
  sectionLabelEn,
  selectedItems,
  onChange,
}) => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  const text = (persian: string, english: string) => isEnglish ? english : persian;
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
              return Number.isInteger(id) && id > 0 ? [{ id, label: labelForRecord(record, isEnglish) }] : [];
            });
          if (active) setOptions(records);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setOptions([]);
          setError(cause instanceof Error ? cause.message : text('دریافت گزینه‌ها ناموفق بود.', 'Failed to load options.'));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [resource, search, isEnglish]);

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
  const selectedItemLabel = (item: HomepageSelectedItem) => {
    const option = options.find((candidate) => candidate.id === item.id);
    if (isEnglish && option) return option.label;
    if (isEnglish && item.label === `رکورد #${item.id}`) return `Record #${item.id}`;
    return item.label;
  };

  return (
    <div className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3">
      <label className="relative block">
        <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={text(`جست‌وجو در گزینه‌های ${sectionLabel}`, `Search ${sectionLabelEn}`)}
          placeholder={text(`جست‌وجوی ${sectionLabel}...`, `Search ${sectionLabelEn}...`)}
          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) py-2 ps-9 pe-3 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)"
        />
      </label>

      {selectedItems.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-(--theme-text-muted)">{text('ترتیب نمایش انتخاب‌ها', 'Selected item order')}</p>
          <ol className="max-h-36 space-y-1 overflow-y-auto">
            {selectedItems.map((item, index) => (
              <li key={item.id} className="flex items-center gap-2 rounded-lg bg-(--theme-surface-muted) px-2 py-1.5">
                <span className="min-w-0 flex-1 truncate text-xs text-(--theme-text)">{selectedItemLabel(item)}</span>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveItem(index, -1)}
                  aria-label={`${text('انتقال', 'Move')} ${item.label} ${text('به بالا', 'up')}`}
                  className="rounded p-1 text-(--theme-text-muted) hover:text-(--theme-primary-ink) disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === selectedItems.length - 1}
                  onClick={() => moveItem(index, 1)}
                  aria-label={`${text('انتقال', 'Move')} ${item.label} ${text('به پایین', 'down')}`}
                  className="rounded p-1 text-(--theme-text-muted) hover:text-(--theme-primary-ink) disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleItem(item, false)}
                  aria-label={`${text('حذف', 'Remove')} ${item.label} ${text('از انتخاب‌ها', 'from selection')}`}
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
        <p className="text-xs text-(--theme-text-muted)" role="status">{text('در حال جست‌وجوی رکوردها...', 'Searching records...')}</p>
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
        <p className="text-xs text-(--theme-text-muted)">{text('رکوردی برای این جست‌وجو پیدا نشد.', 'No records found for this search.')}</p>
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
  const isEnglish = useAppStore((state) => state.language === 'en');
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [selectedListingKey, setSelectedListingKey] = useState('');
  const selectedSection = sectionDefinitions.find((definition) => definition.key === selectedHomeSection);
  const selectedSetting = selectedSection ? settings[selectedSection.key] : undefined;
  const selectedListing = publicListingDefinitions.find((definition) => definition.key === selectedListingKey);
  const listingOptions = publicListingDefinitions.map((definition) => ({
    value: definition.key,
    label: isEnglish ? publicListingEnglishLabels[definition.key] : definition.label,
    sublabel: text('صفحهٔ عمومی', 'Public page'),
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
            <h3 className="text-sm font-extrabold text-(--theme-text)">{text('تنظیم نمایش و انتساب محتوا', 'Display and content assignment')}</h3>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
              {text(
                'این فهرست به سکشن انتخاب‌شده در پنل بالا متصل است. با انتخاب هر مورد، روش نمایش به «انتخاب دستی» تغییر می‌کند.',
                'This list is linked to the section selected above. Choosing an item switches the display mode to “Manual selection.”',
              )}
            </p>
          </header>
          {selectedSection && selectedSetting ? (
            <article className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <h4 className="text-xs font-bold text-(--theme-text)">{isEnglish ? selectedSection.labelEn : selectedSection.label}</h4>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                <SearchableSelect
                  label={text('روش انتخاب منبع', 'Source selection method')}
                  value={selectedSetting.mode}
                  onChange={(mode) => updateSection(selectedSection.key, { mode })}
                  options={selectedSection.modes.map((mode) => ({
                    value: mode.value,
                    label: isEnglish ? mode.labelEn : mode.label,
                  }))}
                  compact
                />
                <label className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
                  {text('تعداد نمایش', 'Display limit')}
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
                sectionLabelEn={selectedSection.labelEn}
                selectedItems={selectedSetting.selected_items}
                onChange={(selected_items) => updateSection(selectedSection.key, {
                  mode: 'selected',
                  selected_items,
                })}
              />
            </article>
          ) : (
            <p className="rounded-xl border border-dashed border-(--theme-border) p-4 text-xs leading-5 text-(--theme-text-muted)">
              {text('ابتدا سکشن موردنظر را در تنظیمات بالایی انتخاب کنید.', 'Select a section in the settings above first.')}
            </p>
          )}
        </div>
      )}

      {showPublicListingLimits && (
        <div className="space-y-4">
          <header>
            <h3 className="text-sm font-extrabold text-(--theme-text)">{text('تعداد نمایش صفحات عمومی', 'Public page display limits')}</h3>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
              {text(
                'تعداد رکوردهای هر صفحهٔ عمومی را جدا از محتوای سکشن‌های خانه تنظیم کنید.',
                'Set the number of records per public page independently from homepage section content.',
              )}
            </p>
          </header>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.5fr)]">
            <SearchableSelect
              options={listingOptions}
              value={selectedListingKey}
              onChange={setSelectedListingKey}
              label={text('انتخاب صفحهٔ عمومی', 'Select a public page')}
              placeholder={text('انتخاب صفحه...', 'Select a page...')}
            />
            {selectedListing ? (
              <article className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
                <div>
                  <h4 className="text-xs font-bold text-(--theme-text)">{isEnglish ? publicListingEnglishLabels[selectedListing.key] : selectedListing.label}</h4>
                  <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                  {text('تعداد رکوردهای هر صفحه در فهرست عمومی.', 'Number of records per page in the public listing.')}
                  </p>
                </div>
                <label className="block max-w-48 space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
                  {text('تعداد نمایش در هر صفحه', 'Items per page')}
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
                {text('برای تنظیم تعداد نمایش، یک صفحهٔ عمومی انتخاب کنید.', 'Select a public page to configure its display limit.')}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
