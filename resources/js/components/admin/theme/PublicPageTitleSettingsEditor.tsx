import React from 'react';
import { FileText, Waves } from 'lucide-react';
import type { FontFamilyKey, PublicPageTitleSettings } from '../../../types/index.ts';
import { BUNDLED_FONTS, FONT_CSS_MAP } from '../../../utils/brandingDefaults.ts';
import { resolveCmsPageTypography } from '../../../utils/cmsPageTypography.ts';
import { ColorPicker } from '../../ui/ColorPicker.tsx';
import { IconPicker } from '../../ui/IconPicker.tsx';
import { SearchableSelect } from '../../ui/SearchableSelect.tsx';
import { CmsPageHeader } from '../../common/CmsPageHeader.tsx';
import { CollapsibleThemeCard } from './CollapsibleThemeCard.tsx';
import { useAppStore } from '../../../store/useAppStore.ts';

interface PublicPageTitleSettingsEditorProps {
  settings: PublicPageTitleSettings;
  onChange: (settings: PublicPageTitleSettings) => void;
}

interface RangeSettingProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

const RangeSetting: React.FC<RangeSettingProps> = ({ label, value, min, max, onChange }) => (
  <label className="text-xs font-semibold text-(--theme-text)">
    <span className="mb-2 flex items-center justify-between gap-2">
      <span>{label}</span>
      <span className="font-mono text-(--theme-text-muted)" dir="ltr">{value}px</span>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      step="1"
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="w-full accent-(--theme-primary)"
      aria-label={label}
    />
  </label>
);

const fontFamilyValue = (value: string): FontFamilyKey | 'inherit' => {
  if (value === 'inherit') return value;
  return BUNDLED_FONTS.find((font) => font.key === value)?.key || 'inherit';
};

const contentAlignmentValue = (value: string): PublicPageTitleSettings['content_alignment'] => {
  if (value === 'top' || value === 'bottom') return value;
  return 'center';
};

export const PublicPageTitleSettingsEditor: React.FC<PublicPageTitleSettingsEditorProps> = ({
  settings,
  onChange,
}) => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  const text = (fa: string, en: string) => isEnglish ? en : fa;
  const update = (patch: Partial<PublicPageTitleSettings>) => {
    onChange({ ...settings, ...patch });
  };
  const updateWaveColor = (index: 0 | 1 | 2, color: string) => {
    const wave_colors: [string, string, string] = [...settings.wave_colors];
    wave_colors[index] = color;
    update({
      wave_colors,
      ...(index === 0 ? { wave_color: color } : {}),
    });
  };
  const resolvedTypography = resolveCmsPageTypography(settings);
  const visibilityToggles = [
    { label: text('نمایش نشان برند', 'Show brand mark'), checked: settings.show_brand_logo, onChange: (show_brand_logo: boolean) => update({ show_brand_logo }) },
    { label: text('نمایش عنوان', 'Show title'), checked: settings.show_title, onChange: (show_title: boolean) => update({ show_title }) },
    { label: text('نمایش زیرعنوان', 'Show subtitle'), checked: settings.show_subtitle, onChange: (show_subtitle: boolean) => update({ show_subtitle }) },
    { label: text('نمایش برچسب', 'Show badge'), checked: settings.show_badge, onChange: (show_badge: boolean) => update({ show_badge }) },
    { label: text('نمایش آیکن سربرگ', 'Show header icon'), checked: settings.show_icon, onChange: (show_icon: boolean) => update({ show_icon }) },
  ];

  return (
    <CollapsibleThemeCard
      title={text('عنوان صفحات عمومی', 'Public page titles')}
      description={text('ارتفاع سربرگ، تایپوگرافی و آیکن صفحات داخلی را یکجا تنظیم و زنده پیش‌نمایش کنید.', 'Configure and preview internal page header height, typography, and icons in one place.')}
      icon={FileText}
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ColorPicker
            label={text('رنگ پس‌زمینه', 'Background color')}
            value={settings.background_color}
            onChange={(background_color) => update({ background_color })}
          />
          <ColorPicker
            label={text('رنگ عنوان', 'Title color')}
            value={settings.title_color}
            onChange={(title_color) => update({ title_color })}
          />
          <ColorPicker
            label={text('رنگ زیرعنوان', 'Subtitle color')}
            value={settings.subtitle_color}
            onChange={(subtitle_color) => update({ subtitle_color })}
          />
          <ColorPicker
            label={text('رنگ حاشیه', 'Border color')}
            value={settings.border_color}
            onChange={(border_color) => update({ border_color })}
          />
          <ColorPicker
            label={text('رنگ آیکن', 'Icon color')}
            value={settings.icon_color}
            onChange={(icon_color) => update({ icon_color })}
          />
          <ColorPicker
            label={text('پس‌زمینه آیکن', 'Icon background')}
            value={settings.icon_background_color}
            onChange={(icon_background_color) => update({ icon_background_color })}
          />
          <IconPicker
            label={text('آیکن سربرگ صفحات', 'Page header icon')}
            value={settings.icon_name}
            onChange={(icon_name) => update({ icon_name })}
          />
        </div>

        <div className="grid gap-4 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 sm:grid-cols-2 xl:grid-cols-3">
          <RangeSetting
            label={text('حداقل ارتفاع سربرگ', 'Minimum header height')}
            value={settings.min_height}
            min={0}
            max={360}
            onChange={(min_height) => update({ min_height })}
          />
          <RangeSetting
            label={text('فاصله از بالای سربرگ', 'Header top padding')}
            value={settings.padding_top}
            min={0}
            max={120}
            onChange={(padding_top) => update({ padding_top })}
          />
          <RangeSetting
            label={text('فاصله از پایین سربرگ', 'Header bottom padding')}
            value={settings.padding_bottom}
            min={0}
            max={240}
            onChange={(padding_bottom) => update({ padding_bottom })}
          />
          <RangeSetting
            label={text('گردی گوشه‌های سربرگ صفحات عمومی', 'Public page header radius')}
            value={settings.radius}
            min={0}
            max={48}
            onChange={(radius) => update({ radius })}
          />
          <RangeSetting
            label={text('اندازه عنوان', 'Title size')}
            value={settings.title_font_size}
            min={18}
            max={56}
            onChange={(title_font_size) => update({ title_font_size })}
          />
          <RangeSetting
            label={text('اندازه زیرعنوان', 'Subtitle size')}
            value={settings.subtitle_font_size}
            min={12}
            max={28}
            onChange={(subtitle_font_size) => update({ subtitle_font_size })}
          />
          <RangeSetting
            label={text('اندازه برچسب', 'Badge size')}
            value={settings.badge_font_size}
            min={10}
            max={20}
            onChange={(badge_font_size) => update({ badge_font_size })}
          />
          <RangeSetting
            label={text('اندازه قاب نشان برند', 'Brand mark frame size')}
            value={settings.brand_box_size}
            min={44}
            max={112}
            onChange={(brand_box_size) => update({ brand_box_size })}
          />
          <RangeSetting
            label={text('اندازه قاب آیکن انتخابی', 'Selected icon frame size')}
            value={settings.icon_box_size}
            min={44}
            max={112}
            onChange={(icon_box_size) => update({ icon_box_size })}
          />
          <RangeSetting
            label={text('اندازه خود آیکن انتخابی', 'Selected icon size')}
            value={settings.icon_size}
            min={16}
            max={72}
            onChange={(icon_size) => update({ icon_size })}
          />
        </div>

        <div className="grid gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibilityToggles.map(({ label, checked, onChange: onToggle }) => (
            <label key={label} className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-(--theme-text)">
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onToggle(event.target.checked)}
                className="h-4 w-4 accent-(--theme-primary)"
              />
              {label}
            </label>
          ))}
          <SearchableSelect
            label={text('تراز عمودی محتوا', 'Vertical content alignment')}
            value={settings.content_alignment}
            onChange={(value) => update({ content_alignment: contentAlignmentValue(value) })}
            options={[
              { value: 'top', label: text('بالا', 'Top') },
              { value: 'center', label: text('وسط', 'Center') },
              { value: 'bottom', label: text('پایین', 'Bottom') },
            ]}
            compact
          />
          <SearchableSelect
            label={text('عنصر سمت چپ سربرگ همهٔ صفحات', 'Left-side element in page headers')}
            value={settings.header_decoration}
            onChange={(value) => update({ header_decoration: value === 'cube' || value === 'none' ? value : 'icon' })}
            options={[
              { value: 'icon', label: text('آیکن انتخاب‌شده در تنظیمات', 'Selected settings icon') },
              { value: 'cube', label: text('مکعب سه‌بعدی', '3D cube') },
              { value: 'none', label: text('بدون آیکن', 'No icon') },
            ]}
            compact
          />
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-(--theme-text)">
            <input
              type="checkbox"
              checked={settings.wave_enabled}
              onChange={(event) => update({ wave_enabled: event.target.checked })}
              className="h-4 w-4 accent-(--theme-primary)"
            />
            <Waves className="h-4 w-4 text-(--theme-primary-ink)" />
            {text('نمایش موج رنگی در پایین سربرگ', 'Show color wave below the header')}
          </label>
        </div>
        <p className="text-xs leading-5 text-(--theme-text-muted)">
          {text('برای جمع‌شدن سربرگ تا حد محتوای باقی‌مانده، اجزای غیرضروری را خاموش و حداقل ارتفاع و پدینگ‌ها را کم کنید.', 'To reduce the header height, disable optional elements and lower the minimum height and padding.')}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {([
            { label: text('فونت عنوان', 'Title font'), value: settings.title_font_family, key: 'title_font_family' },
            { label: text('فونت توضیحات', 'Description font'), value: settings.subtitle_font_family, key: 'subtitle_font_family' },
          ] as const).map(({ label, value, key }) => (
            <SearchableSelect
              key={key}
              label={label}
              value={value}
              onChange={(nextValue) => update({ [key]: fontFamilyValue(nextValue) })}
              options={[
                { value: 'inherit', label: text('همگام با فونت عمومی سایت', 'Use the public-site font') },
                ...BUNDLED_FONTS.map((font) => ({
                  value: font.key,
                  label: isEnglish ? font.label_en : font.label_fa,
                  style: { fontFamily: FONT_CSS_MAP[font.key] },
                })),
              ]}
              compact
            />
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {([
            { index: 0, label: text('رنگ موج اول', 'Wave color 1') },
            { index: 1, label: text('رنگ موج دوم', 'Wave color 2') },
            { index: 2, label: text('رنگ موج سوم', 'Wave color 3') },
          ] as const).map(({ index, label }) => (
            <ColorPicker
              key={index}
              label={label}
              value={settings.wave_colors[index]}
              onChange={(color) => updateWaveColor(index, color)}
            />
          ))}
        </div>

        <div className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 sm:p-4">
          <p className="mb-3 text-xs font-bold text-(--theme-text)">{text('پیش‌نمایش زندهٔ سربرگ صفحات عمومی و درباره‌ما', 'Live preview of public page and About headers')}</p>
          <CmsPageHeader
            title={text('عنوان نمونه صفحه', 'Sample page title')}
            subtitle={text('پیش‌نمایش عنوان و توضیح صفحهٔ عمومی', 'Public page title and description preview')}
            badge={text('معرفی بخش', 'Section overview')}
            settings={settings}
            titleClassName="font-extrabold"
            typography={resolvedTypography}
            showIconOnMobile
          />
        </div>
      </div>
    </CollapsibleThemeCard>
  );
};
