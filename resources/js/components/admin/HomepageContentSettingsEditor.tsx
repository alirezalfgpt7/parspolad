import React, { useState } from 'react';
import type { PageOverrideEntry } from '../../types/index.ts';
import { ColorPicker } from '../ui/ColorPicker.tsx';
import { MediaUrlField } from '../ui/MediaUrlField.tsx';
import { SearchableSelect } from '../ui/SearchableSelect.tsx';

interface HomepageContentSettingsEditorProps {
  settings: PageOverrideEntry;
  onChange: (patch: Partial<PageOverrideEntry>) => void;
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
}) => {
  const [selectedSection, setSelectedSection] = useState('');
  const sectionOptions = [
    { value: 'performance', label: 'شاخص‌های عملکرد', sublabel: 'ابتدای صفحهٔ خانه' },
    { value: 'products', label: 'زنجیرهٔ محصولات و تجهیزات', sublabel: 'پس از خدمات مهندسی' },
    { value: 'introduction', label: 'بخش معرفی صفحهٔ خانه', sublabel: 'پس از محصولات' },
    { value: 'projects', label: 'کارنامهٔ اجرایی', sublabel: 'پس از بخش معرفی' },
  ];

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
    key: 'performance_overlay_opacity' | 'products_overlay_opacity',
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
        onChange={setSelectedSection}
        label="انتخاب سکشن صفحهٔ خانه"
        placeholder="یک سکشن را انتخاب کنید..."
        searchPlaceholder="جست‌وجوی سکشن‌ها..."
      />

      {selectedSection === 'performance' && (
        <SettingsCard
          title="شاخص‌های عملکرد"
          description="متن‌ها، تصویر زمینه و رنگ‌بندی سکشن شاخص‌های عملکرد را تنظیم کنید."
        >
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

      {selectedSection === 'products' && (
        <SettingsCard
          title="زنجیرهٔ محصولات و تجهیزات"
          description="عنوان و پس‌زمینهٔ بخش کارت‌های محصولات صفحهٔ خانه را تنظیم کنید."
        >
          {renderTextFields(productsFields)}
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
        </SettingsCard>
      )}

      {selectedSection === 'projects' && (
        <SettingsCard
          title="کارنامهٔ اجرایی"
          description="عنوان، برچسب و متن دکمهٔ مشاهدهٔ پروژه‌های صفحهٔ خانه را تنظیم کنید."
        >
          {renderTextFields(projectsFields)}
        </SettingsCard>
      )}
    </div>
  );
};
