import React from 'react';
import type { PageContent, PageOverrideEntry } from '../../types/index.ts';
import { ColorPicker } from '../ui/ColorPicker.tsx';
import { MediaUrlField } from '../ui/MediaUrlField.tsx';
import { RichTextEditor } from '../ui/RichTextEditor.tsx';
import { SearchableSelect } from '../ui/SearchableSelect.tsx';
import { homepageContentSectionMap } from '../../utils/homepageSections.ts';
import type { HomepageSectionsSettings } from '../../utils/homepageSections.ts';

interface HomepageContentSettingsEditorProps {
  settings: PageOverrideEntry;
  onChange: (patch: Partial<PageOverrideEntry>) => void;
  homeSections: HomepageSectionsSettings;
  onHomeSectionsChange: (settings: HomepageSectionsSettings) => void;
  spotlightPage: PageContent;
  onSpotlightPageChange: (page: PageContent) => void;
  selectedSection: string;
  onSectionSelected: (section: string) => void;
}

type TextFieldDefinition = {
  key: keyof PageOverrideEntry;
  label: string;
  dir?: 'rtl' | 'ltr';
};

const introductionFields: TextFieldDefinition[] = [
  { key: 'badge_fa', label: 'نشان بالای معرفی (فارسی)' },
  { key: 'badge_en', label: 'Badge (English)', dir: 'ltr' },
  { key: 'title_fa', label: 'عنوان معرفی (فارسی)' },
  { key: 'title_en', label: 'Introduction title (English)', dir: 'ltr' },
  { key: 'subtitle_fa', label: 'توضیح معرفی (فارسی)' },
  { key: 'subtitle_en', label: 'Introduction subtitle (English)', dir: 'ltr' },
];

const performanceFields: TextFieldDefinition[] = [
  { key: 'performance_eyebrow_fa', label: 'برچسب بالای شاخص‌ها (فارسی)' },
  { key: 'performance_eyebrow_en', label: 'Eyebrow (English)', dir: 'ltr' },
  { key: 'performance_title_fa', label: 'تیتر (فارسی)' },
  { key: 'performance_title_en', label: 'Title (English)', dir: 'ltr' },
  { key: 'performance_title_accent_fa', label: 'واژهٔ تأکیدی (فارسی)' },
  { key: 'performance_title_accent_en', label: 'Highlighted word (English)', dir: 'ltr' },
  { key: 'performance_subtitle_fa', label: 'توضیح (فارسی)' },
  { key: 'performance_subtitle_en', label: 'Description (English)', dir: 'ltr' },
  { key: 'performance_footer_fa', label: 'متن پایانی (فارسی)' },
  { key: 'performance_footer_en', label: 'Footer text (English)', dir: 'ltr' },
];

const productsFields: TextFieldDefinition[] = [
  { key: 'products_eyebrow_fa', label: 'برچسب بالای عنوان (فارسی)' },
  { key: 'products_eyebrow_en', label: 'Section eyebrow (English)', dir: 'ltr' },
  { key: 'products_title_fa', label: 'عنوان سکشن محصولات (فارسی)' },
  { key: 'products_title_en', label: 'Products section title (English)', dir: 'ltr' },
];

const projectsFields: TextFieldDefinition[] = [
  { key: 'projects_eyebrow_fa', label: 'برچسب بالای عنوان (فارسی)' },
  { key: 'projects_eyebrow_en', label: 'Section eyebrow (English)', dir: 'ltr' },
  { key: 'projects_title_fa', label: 'عنوان کارنامهٔ اجرایی (فارسی)' },
  { key: 'projects_title_en', label: 'Projects section title (English)', dir: 'ltr' },
  { key: 'projects_all_fa', label: 'متن دکمهٔ همهٔ پروژه‌ها (فارسی)' },
  { key: 'projects_all_en', label: 'All projects button (English)', dir: 'ltr' },
];

const projectCardFields = [
  { key: 'project_completed', label: 'وضعیت تکمیل‌شده' },
  { key: 'project_in_progress', label: 'وضعیت در حال اجرا' },
  { key: 'project_client', label: 'برچسب کارفرما' },
  { key: 'project_contract', label: 'برچسب قرارداد' },
  { key: 'project_details', label: 'پیوند جزئیات پروژه' },
] as const;

const capabilitiesFields = [
  { key: 'capabilities_eyebrow', label: 'برچسب بالای عنوان' },
  { key: 'capabilities_title', label: 'عنوان توانمندی‌ها' },
  { key: 'services_all', label: 'متن پیوند همهٔ خدمات' },
  { key: 'service_details', label: 'متن پیوند شرح فنی کارت' },
  { key: 'capabilities_status', label: 'نشان مسیر مهندسی' },
  { key: 'capability_stage_design', label: 'مرحلهٔ طراحی' },
  { key: 'capability_stage_build', label: 'مرحلهٔ ساخت' },
  { key: 'capability_stage_test', label: 'مرحلهٔ آزمون' },
  { key: 'capability_stage_deploy', label: 'مرحلهٔ نصب و استقرار' },
  { key: 'capability_start', label: 'نشان شروع مسیر' },
  { key: 'capability_finish', label: 'نشان پایان مسیر' },
] as const;

const partnersFields = [
  { key: 'partners_eyebrow', label: 'برچسب بالای عنوان' },
  { key: 'partners_title', label: 'عنوان کارفرمایان و شرکا' },
  {
    key: 'partners_description',
    label: 'متن توضیحی',
    multiline: true,
    default_fa: 'همکاری پایدار با کارفرمایان و شرکای راهبردی، پشتوانهٔ اجرای پروژه‌های پیچیدهٔ صنعت نفت و گاز است.',
    default_en: 'Long-standing partnerships with leading operators support the delivery of complex oil and gas projects.',
  },
] as const;

const newsFields = [
  { key: 'news_eyebrow', label: 'برچسب بالای عنوان' },
  { key: 'news_title', label: 'عنوان اخبار و مقالات' },
  { key: 'articles_all', label: 'متن پیوند آرشیو مقالات' },
  { key: 'article_read', label: 'متن دکمهٔ مطالعهٔ مقاله' },
] as const;

const SettingsCard: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
    <header>
      <h3 className="text-sm font-extrabold text-(--theme-text)">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">{description}</p>
    </header>
    {children}
  </section>
);

export const HomepageContentSettingsEditor: React.FC<HomepageContentSettingsEditorProps> = ({
  settings,
  onChange,
  homeSections,
  onHomeSectionsChange,
  spotlightPage,
  onSpotlightPageChange,
  selectedSection,
  onSectionSelected,
}) => {
  const sectionOptions = [
    { value: 'performance', label: 'شاخص‌های عملکرد', sublabel: 'ابتدای صفحهٔ خانه' },
    { value: 'capabilities', label: 'توانمندی‌های مهندسی و تولیدی', sublabel: 'پس از شاخص‌های عملکرد' },
    { value: 'products', label: 'زنجیرهٔ محصولات و تجهیزات', sublabel: 'پس از خدمات مهندسی' },
    { value: 'introduction', label: 'بخش معرفی صفحهٔ خانه', sublabel: 'پس از محصولات' },
    { value: 'projects', label: 'کارنامهٔ اجرایی', sublabel: 'پس از بخش معرفی' },
    { value: 'partners', label: 'کارفرمایان و شرکا', sublabel: 'پس از کارنامهٔ اجرایی' },
    { value: 'news', label: 'اخبار و مقالات', sublabel: 'پس از شرکای راهبردی' },
    { value: 'banners', label: 'بنرها و CTA صفحهٔ خانه', sublabel: 'مدیریت متن، تصویر و جایگاه در بخش بنرها و CTA' },
  ];

  const rawVisibility = spotlightPage.metadata?.home_section_visibility;
  const visibility = typeof rawVisibility === 'object' && rawVisibility !== null && !Array.isArray(rawVisibility)
    ? rawVisibility as Record<string, unknown>
    : {};
  const configuredSpotlightOverlayOpacity = Number(spotlightPage.metadata?.section_background_overlay_opacity ?? 35);
  const spotlightOverlayOpacity = Number.isFinite(configuredSpotlightOverlayOpacity)
    ? Math.min(100, Math.max(0, configuredSpotlightOverlayOpacity))
    : 35;
  const isSectionVisible = (key: string) => visibility[key] !== false;
  const updateSectionVisibility = (key: string, enabled: boolean) => {
    onSpotlightPageChange({
      ...spotlightPage,
      metadata: {
        ...(spotlightPage.metadata || {}),
        home_section_visibility: { ...visibility, [key]: enabled },
      },
    });
  };
  const updateMetadataText = (key: string, language: 'fa' | 'en', value: string) => {
    onSpotlightPageChange({
      ...spotlightPage,
      metadata: { ...(spotlightPage.metadata || {}), [`${key}_${language}`]: value },
    });
  };
  const updateMetadataValue = (key: string, value: string) => {
    onSpotlightPageChange({
      ...spotlightPage,
      metadata: { ...(spotlightPage.metadata || {}), [key]: value },
    });
  };
  const renderDirectMetadataFields = (fields: ReadonlyArray<{ key: string; label: string; dir?: 'rtl' | 'ltr' }>) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map(({ key, label, dir }) => {
        const value = spotlightPage.metadata?.[key];
        return (
          <label key={key} className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
            {label}
            <input
              dir={dir || 'rtl'}
              value={typeof value === 'string' ? value : ''}
              onChange={(event) => updateMetadataValue(key, event.target.value)}
              className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
            />
          </label>
        );
      })}
    </div>
  );
  const renderMetadataFields = (fields: ReadonlyArray<{
    key: string;
    label: string;
    multiline?: boolean;
    default_fa?: string;
    default_en?: string;
  }>) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.flatMap(({ key, label, multiline, default_fa, default_en }) => (['fa', 'en'] as const).map((language) => {
        const fieldKey = `${key}_${language}`;
        const value = spotlightPage.metadata?.[fieldKey];
        const defaultValue = language === 'fa' ? default_fa : default_en;
        return (
          <label key={fieldKey} className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
            {language === 'fa' ? `${label} (فارسی)` : `${label} (English)`}
            {multiline ? (
              <textarea
                dir={language === 'fa' ? 'rtl' : 'ltr'}
                rows={3}
                value={typeof value === 'string' ? value : defaultValue || ''}
                onChange={(event) => updateMetadataText(key, language, event.target.value)}
                className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            ) : (
              <input
                dir={language === 'fa' ? 'rtl' : 'ltr'}
                value={typeof value === 'string' ? value : defaultValue || ''}
                onChange={(event) => updateMetadataText(key, language, event.target.value)}
                className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            )}
          </label>
        );
      }))}
    </div>
  );

  const renderVisibility = (key: string) => {
    const sectionKey = homepageContentSectionMap[key];
    return (
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-(--theme-text)">
        <input
          type="checkbox"
          checked={isSectionVisible(key) && (!sectionKey || homeSections[sectionKey].enabled)}
          onChange={(event) => {
            const enabled = event.target.checked;
            updateSectionVisibility(key, enabled);
            if (sectionKey) {
              onHomeSectionsChange({
                ...homeSections,
                [sectionKey]: { ...homeSections[sectionKey], enabled },
              });
            }
          }}
          className="h-4 w-4 accent-(--theme-primary)"
        />
        نمایش این سکشن در صفحهٔ خانه
      </label>
    );
  };

  const renderTextFields = (fields: TextFieldDefinition[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map(({ key, label, dir }) => {
        const value = settings[key];
        return (
          <label key={key} className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
            {label}
            <input
              dir={dir || 'rtl'}
              value={typeof value === 'string' ? value : ''}
              onChange={(event) => onChange({ [key]: event.target.value })}
              className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
            />
          </label>
        );
      })}
    </div>
  );

  const renderOpacity = (
    key: 'performance_overlay_opacity' | 'products_overlay_opacity' | 'capabilities_overlay_opacity',
    label: string,
    fallback: number,
  ) => (
    <label className="block space-y-1 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
      <span className="flex items-center justify-between text-[11px] font-semibold text-(--theme-text)">
        <span>{label}</span>
        <span>{settings[key] ?? fallback}%</span>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={settings[key] ?? fallback}
        onChange={(event) => onChange({ [key]: Number(event.target.value) })}
        className="w-full accent-(--theme-primary)"
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <SearchableSelect
        options={sectionOptions}
        value={selectedSection}
        onChange={onSectionSelected}
        label="انتخاب سکشن صفحهٔ خانه"
        placeholder="یک سکشن را انتخاب کنید..."
      />

      {selectedSection === 'performance' && (
        <SettingsCard
          title="شاخص‌های عملکرد"
          description="متن‌ها، تصویر زمینه و رنگ‌بندی سکشن شاخص‌های عملکرد را تنظیم کنید."
        >
          {renderVisibility('performance')}
          {renderTextFields(performanceFields)}
          <MediaUrlField
            label="تصویر پس‌زمینهٔ شاخص‌ها"
            value={settings.performance_background_url || ''}
            onChange={(url) => onChange({ performance_background_url: url })}
            folder="pages"
            accept=".jpg,.jpeg,.png,.webp,.gif,.svg"
            placeholder="/storage/pages/performance-background.jpg"
            hint="در صورت خالی بودن، تصویرسازی صنعتی فعلی حفظ می‌شود."
          />
          {settings.performance_background_url && (
            <button
              type="button"
              onClick={() => onChange({ performance_background_url: '' })}
              className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary) hover:text-(--theme-primary)"
            >
              بازگشت به تصویرسازی پیش‌فرض
            </button>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorPicker
              label="رنگ پایهٔ پس‌زمینه"
              value={settings.performance_background_color || '#080d17'}
              onChange={(color) => onChange({ performance_background_color: color })}
            />
            <ColorPicker
              label="رنگ لایهٔ روی تصویر"
              value={settings.performance_overlay_color || '#080d17'}
              onChange={(color) => onChange({ performance_overlay_color: color })}
            />
            {renderOpacity('performance_overlay_opacity', 'تیرگی لایه', 0)}
          </div>
        </SettingsCard>
      )}

      {selectedSection === 'capabilities' && (
        <SettingsCard
          title="توانمندی‌های مهندسی و تولیدی"
          description="عنوان، پیوندها و ظاهر مسیر توانمندی‌ها را ویرایش کنید. ارتفاع کارت‌ها در نمایشگرهای بزرگ بهینه شده است."
        >
          {renderVisibility('capabilities')}
          {renderMetadataFields(capabilitiesFields)}
          <MediaUrlField
            label="تصویر پس‌زمینهٔ سکشن توانمندی‌ها"
            value={settings.capabilities_background_url || ''}
            onChange={(url) => onChange({ capabilities_background_url: url })}
            folder="pages"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            placeholder="/storage/pages/home-capabilities-background.jpg"
            hint="در صورت خالی بودن، پس‌زمینهٔ صنعتی ظریف نمایش داده می‌شود."
          />
          {settings.capabilities_background_url && (
            <button
              type="button"
              onClick={() => onChange({ capabilities_background_url: '' })}
              className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary) hover:text-(--theme-primary)"
            >
              بازگشت به تصویرسازی پیش‌فرض
            </button>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorPicker
              label="رنگ پایهٔ پس‌زمینه"
              value={settings.capabilities_background_color || '#071522'}
              onChange={(color) => onChange({ capabilities_background_color: color })}
            />
            <ColorPicker
              label="رنگ تأکیدی مسیر"
              value={settings.capabilities_accent_color || '#22d3ee'}
              onChange={(color) => onChange({ capabilities_accent_color: color })}
            />
            {renderOpacity('capabilities_overlay_opacity', 'تیرگی روی تصویر', 72)}
          </div>
        </SettingsCard>
      )}

      {selectedSection === 'products' && (
        <SettingsCard
          title="زنجیرهٔ محصولات و تجهیزات"
          description="عنوان، متن پیوندها و پس‌زمینه را تنظیم کنید؛ انتخاب و ترتیب محصولات در بخش «منبع و تعداد نمایش» انجام می‌شود."
        >
          {renderVisibility('products')}
          {renderTextFields(productsFields)}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
              متن پیوند همهٔ محصولات (فارسی)
              <input
                value={settings.products_all_fa || ''}
                onChange={(event) => onChange({ products_all_fa: event.target.value })}
                className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            </label>
            <label className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
              View all products (English)
              <input
                dir="ltr"
                value={settings.products_all_en || ''}
                onChange={(event) => onChange({ products_all_en: event.target.value })}
                className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            </label>
            <label className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
              متن جزئیات محصول (فارسی)
              <input
                value={settings.products_details_fa || ''}
                onChange={(event) => onChange({ products_details_fa: event.target.value })}
                className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            </label>
            <label className="space-y-1 text-[11px] font-semibold text-(--theme-text-muted)">
              Product details (English)
              <input
                dir="ltr"
                value={settings.products_details_en || ''}
                onChange={(event) => onChange({ products_details_en: event.target.value })}
                className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            </label>
          </div>
          <MediaUrlField
            label="تصویر پس‌زمینهٔ سکشن محصولات"
            value={settings.products_background_url || ''}
            onChange={(url) => onChange({ products_background_url: url })}
            folder="pages"
            accept=".jpg,.jpeg,.png,.webp,.gif,.svg"
            placeholder="/storage/pages/home-products-background.jpg"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorPicker
              label="رنگ پایهٔ سکشن"
              value={settings.products_background_color || '#07111f'}
              onChange={(color) => onChange({ products_background_color: color })}
            />
            {renderOpacity('products_overlay_opacity', 'تیرگی روی تصویر', 0)}
          </div>
        </SettingsCard>
      )}

      {selectedSection === 'introduction' && (
        <SettingsCard
          title="بخش معرفی صفحهٔ خانه"
          description="نشان، عنوان، توضیحات و لوگوی بخش معرفی را تنظیم کنید."
        >
          {renderVisibility('spotlight')}
          {renderTextFields(introductionFields)}
          <MediaUrlField
            label="لوگو یا رسانهٔ بخش معرفی"
            value={settings.logo_url || ''}
            onChange={(url) => onChange({ logo_url: url })}
            showAnimatedPresets
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <ColorPicker
              label="رنگ پس‌زمینه"
              value={settings.section_background_color || '#0f172a'}
              onChange={(color) => onChange({ section_background_color: color })}
            />
            <ColorPicker
              label="رنگ متن"
              value={settings.section_text_color || '#ffffff'}
              onChange={(color) => onChange({ section_text_color: color })}
            />
            <ColorPicker
              label="رنگ تأکیدی"
              value={settings.section_accent_color || '#fbbf24'}
              onChange={(color) => onChange({ section_accent_color: color })}
            />
          </div>
          <MediaUrlField
            label="تصویر پس‌زمینهٔ معرفی"
            value={typeof spotlightPage.metadata?.section_background_url === 'string' ? spotlightPage.metadata.section_background_url : ''}
            onChange={(url) => onSpotlightPageChange({
              ...spotlightPage,
              metadata: { ...(spotlightPage.metadata || {}), section_background_url: url },
            })}
            folder="pages"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            placeholder="/storage/hero/home-spotlight-background.jpg"
          />
          <label className="block space-y-1 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
            <span className="flex items-center justify-between text-[11px] font-semibold text-(--theme-text)">
              <span>تیرگی روی تصویر پس‌زمینه</span>
              <span>{spotlightOverlayOpacity}%</span>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={spotlightOverlayOpacity}
              onChange={(event) => updateMetadataValue('section_background_overlay_opacity', event.target.value)}
              className="w-full accent-(--theme-primary)"
            />
          </label>
          {renderDirectMetadataFields([
            { key: 'primary_link', label: 'پیوند دکمهٔ اصلی', dir: 'ltr' },
            { key: 'primary_label_fa', label: 'متن دکمهٔ اصلی (فارسی)' },
            { key: 'primary_label_en', label: 'Primary button label (English)', dir: 'ltr' },
            { key: 'secondary_link', label: 'پیوند دکمهٔ دوم', dir: 'ltr' },
            { key: 'secondary_label_fa', label: 'متن دکمهٔ دوم (فارسی)' },
            { key: 'secondary_label_en', label: 'Secondary button label (English)', dir: 'ltr' },
          ])}
          <div className="grid gap-4 lg:grid-cols-2">
            <MediaUrlField
              label="تصویر اصلی معرفی"
              value={typeof spotlightPage.metadata?.image_url === 'string' ? spotlightPage.metadata.image_url : ''}
              onChange={(url) => onSpotlightPageChange({
                ...spotlightPage,
                metadata: { ...(spotlightPage.metadata || {}), image_url: url },
              })}
              folder="pages"
              accept=".jpg,.jpeg,.png,.webp,.gif"
            />
            <MediaUrlField
              label="تصویر دوم معرفی"
              value={typeof spotlightPage.metadata?.secondary_image_url === 'string' ? spotlightPage.metadata.secondary_image_url : ''}
              onChange={(url) => onSpotlightPageChange({
                ...spotlightPage,
                metadata: { ...(spotlightPage.metadata || {}), secondary_image_url: url },
              })}
              folder="pages"
              accept=".jpg,.jpeg,.png,.webp,.gif"
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <RichTextEditor
              label="توضیحات بخش معرفی (فارسی)"
              value={spotlightPage.content_fa}
              onChange={(content_fa) => onSpotlightPageChange({ ...spotlightPage, content_fa })}
            />
            <RichTextEditor
              label="Introduction description (English)"
              value={spotlightPage.content_en}
              onChange={(content_en) => onSpotlightPageChange({ ...spotlightPage, content_en })}
            />
          </div>
        </SettingsCard>
      )}

      {selectedSection === 'projects' && (
        <SettingsCard
          title="کارنامهٔ اجرایی"
          description="عنوان، برچسب و متن دکمهٔ مشاهدهٔ پروژه‌های صفحهٔ خانه را تنظیم کنید."
        >
          {renderVisibility('projects')}
          {renderTextFields(projectsFields)}
          {renderMetadataFields(projectCardFields)}
        </SettingsCard>
      )}

      {selectedSection === 'partners' && (
        <SettingsCard title="کارفرمایان و شرکا" description="عنوان بخش و نمایش سکشن را تنظیم کنید.">
          {renderVisibility('partners')}
          {renderMetadataFields(partnersFields)}
        </SettingsCard>
      )}

      {selectedSection === 'news' && (
        <SettingsCard title="اخبار و مقالات" description="عنوان، پیوند آرشیو و نمایش سکشن را تنظیم کنید.">
          {renderVisibility('news')}
          {renderMetadataFields(newsFields)}
        </SettingsCard>
      )}

      {selectedSection === 'banners' && (
        <SettingsCard
          title="بنرها و CTA صفحهٔ خانه"
          description="نمایش و انتساب بنرها را کنترل کنید. متن، تصویر، پیوند دکمه و جایگاه پس از هر سکشن در بخش «بنرها و CTA» مدیریت می‌شود."
        >
          {renderVisibility('banners')}
        </SettingsCard>
      )}
    </div>
  );
};
