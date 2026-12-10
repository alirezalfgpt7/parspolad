import React, { useState } from 'react';
import { SearchableSelect } from '../ui/SearchableSelect.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import { publicListingDefinitions, type PublicListingKey, type PublicListingLimits } from '../../utils/homepageSections.ts';

interface PublicListingSettingsEditorProps {
  limits: PublicListingLimits;
  onChange: (limits: PublicListingLimits) => void;
}

export const PublicListingSettingsEditor: React.FC<PublicListingSettingsEditorProps> = ({ limits, onChange }) => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [selectedKey, setSelectedKey] = useState<PublicListingKey | ''>('');
  const selectedListing = publicListingDefinitions.find((definition) => definition.key === selectedKey);

  const updateLimit = (key: PublicListingKey, value: string, max: number) => {
    const count = Number(value);
    onChange({
      ...limits,
      [key]: Number.isFinite(count) ? Math.min(max, Math.max(1, Math.floor(count))) : 1,
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
      <header>
        <h3 className="text-sm font-extrabold text-(--theme-text)">
          {text('تعداد در هر صفحهٔ فهرست‌های عمومی', 'Public listing page size')}
        </h3>
        <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
          {text(
            'تعداد آیتم هر صفحه را برای هر فهرست داینامیک جداگانه تنظیم کنید. چیدمان کارت‌ها در نمایشگرهای بزرگ یکسان و سه‌ستونه است؛ مقدار پیش‌فرض ۹ آیتم است.',
            'Set the number of items per page for each dynamic public listing. Desktop card grids use a consistent three-column layout; the default is 9 items.',
          )}
        </p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.5fr)]">
        <SearchableSelect
          options={publicListingDefinitions.map((definition) => ({
            value: definition.key,
            label: isEnglish ? definition.labelEn : definition.label,
            sublabel: text('صفحهٔ عمومی داینامیک', 'Dynamic public page'),
          }))}
          value={selectedKey}
          onChange={(value) => setSelectedKey(value as PublicListingKey | '')}
          label={text('انتخاب صفحهٔ عمومی', 'Select a public page')}
          placeholder={text('انتخاب صفحه...', 'Select a page...')}
        />
        {selectedListing ? (
          <article className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
            <div>
              <h4 className="text-xs font-bold text-(--theme-text)">
                {isEnglish ? selectedListing.labelEn : selectedListing.label}
              </h4>
              <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                {text('تعداد رکوردهایی که در هر صفحه دریافت و نمایش داده می‌شود.', 'The number of records fetched and displayed on each page.')}
              </p>
            </div>
            <label className="block max-w-48 space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
              {text('تعداد نمایش در هر صفحه', 'Items per page')}
              <input
                type="number"
                min="1"
                max={selectedListing.maxLimit}
                value={limits[selectedListing.key]}
                onChange={(event) => updateLimit(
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
            {text('برای تنظیم تعداد نمایش، یک صفحهٔ عمومی انتخاب کنید.', 'Select a public page to configure its page size.')}
          </p>
        )}
      </div>
    </section>
  );
};
