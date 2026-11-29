import React from 'react';
import { FileText, Waves } from 'lucide-react';
import type { FontFamilyKey, PublicPageTitleSettings } from '../../../types/index.ts';
import { BUNDLED_FONTS, FONT_CSS_MAP } from '../../../utils/brandingDefaults.ts';
import { resolveCmsPageTypography } from '../../../utils/cmsPageTypography.ts';
import { ColorPicker } from '../../ui/ColorPicker.tsx';
import { IconPicker } from '../../ui/IconPicker.tsx';
import { CmsPageHeader } from '../../common/CmsPageHeader.tsx';
import { CollapsibleThemeCard } from './CollapsibleThemeCard.tsx';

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
    { label: 'نمایش نشان برند', checked: settings.show_brand_logo, onChange: (show_brand_logo: boolean) => update({ show_brand_logo }) },
    { label: 'نمایش عنوان', checked: settings.show_title, onChange: (show_title: boolean) => update({ show_title }) },
    { label: 'نمایش زیرعنوان', checked: settings.show_subtitle, onChange: (show_subtitle: boolean) => update({ show_subtitle }) },
    { label: 'نمایش برچسب', checked: settings.show_badge, onChange: (show_badge: boolean) => update({ show_badge }) },
    { label: 'نمایش آیکن سربرگ', checked: settings.show_icon, onChange: (show_icon: boolean) => update({ show_icon }) },
  ];

  return (
    <CollapsibleThemeCard
      title="عنوان صفحات عمومی"
      description="ارتفاع سربرگ، تایپوگرافی و آیکن صفحات داخلی را یکجا تنظیم و زنده پیش‌نمایش کنید."
      icon={FileText}
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ColorPicker
            label="رنگ پس‌زمینه"
            value={settings.background_color}
            onChange={(background_color) => update({ background_color })}
          />
          <ColorPicker
            label="رنگ عنوان"
            value={settings.title_color}
            onChange={(title_color) => update({ title_color })}
          />
          <ColorPicker
            label="رنگ زیرعنوان"
            value={settings.subtitle_color}
            onChange={(subtitle_color) => update({ subtitle_color })}
          />
          <ColorPicker
            label="رنگ حاشیه"
            value={settings.border_color}
            onChange={(border_color) => update({ border_color })}
          />
          <ColorPicker
            label="رنگ آیکن"
            value={settings.icon_color}
            onChange={(icon_color) => update({ icon_color })}
          />
          <ColorPicker
            label="پس‌زمینه آیکن"
            value={settings.icon_background_color}
            onChange={(icon_background_color) => update({ icon_background_color })}
          />
          <IconPicker
            label="آیکن سربرگ صفحات"
            value={settings.icon_name}
            onChange={(icon_name) => update({ icon_name })}
          />
        </div>

        <div className="grid gap-4 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 sm:grid-cols-2 xl:grid-cols-3">
          <RangeSetting
            label="حداقل ارتفاع سربرگ"
            value={settings.min_height}
            min={0}
            max={360}
            onChange={(min_height) => update({ min_height })}
          />
          <RangeSetting
            label="فاصله از بالای سربرگ"
            value={settings.padding_top}
            min={0}
            max={120}
            onChange={(padding_top) => update({ padding_top })}
          />
          <RangeSetting
            label="فاصله از پایین سربرگ"
            value={settings.padding_bottom}
            min={0}
            max={240}
            onChange={(padding_bottom) => update({ padding_bottom })}
          />
          <RangeSetting
            label="گردی گوشه‌های سربرگ صفحات عمومی"
            value={settings.radius}
            min={0}
            max={48}
            onChange={(radius) => update({ radius })}
          />
          <RangeSetting
            label="اندازه عنوان"
            value={settings.title_font_size}
            min={18}
            max={56}
            onChange={(title_font_size) => update({ title_font_size })}
          />
          <RangeSetting
            label="اندازه زیرعنوان"
            value={settings.subtitle_font_size}
            min={12}
            max={28}
            onChange={(subtitle_font_size) => update({ subtitle_font_size })}
          />
          <RangeSetting
            label="اندازه برچسب"
            value={settings.badge_font_size}
            min={10}
            max={20}
            onChange={(badge_font_size) => update({ badge_font_size })}
          />
          <RangeSetting
            label="اندازه قاب نشان برند"
            value={settings.brand_box_size}
            min={44}
            max={112}
            onChange={(brand_box_size) => update({ brand_box_size })}
          />
          <RangeSetting
            label="اندازه قاب آیکن انتخابی"
            value={settings.icon_box_size}
            min={44}
            max={112}
            onChange={(icon_box_size) => update({ icon_box_size })}
          />
          <RangeSetting
            label="اندازه خود آیکن انتخابی"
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
          <label className="block text-xs font-semibold text-(--theme-text)">
            تراز عمودی محتوا
            <select
              value={settings.content_alignment}
              onChange={(event) => update({ content_alignment: contentAlignmentValue(event.target.value) })}
              className="mt-1.5 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text)"
            >
              <option value="top">بالا</option>
              <option value="center">وسط</option>
              <option value="bottom">پایین</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-(--theme-text)">
            عنصر سمت چپ سربرگ همهٔ صفحات
            <select
              value={settings.header_decoration}
              onChange={(event) => {
                const value = event.target.value;
                update({ header_decoration: value === 'cube' || value === 'none' ? value : 'icon' });
              }}
              className="mt-1.5 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text)"
            >
              <option value="icon">آیکن انتخاب‌شده در تنظیمات</option>
              <option value="cube">مکعب سه‌بعدی</option>
              <option value="none">بدون آیکن</option>
            </select>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-(--theme-text)">
            <input
              type="checkbox"
              checked={settings.wave_enabled}
              onChange={(event) => update({ wave_enabled: event.target.checked })}
              className="h-4 w-4 accent-(--theme-primary)"
            />
            <Waves className="h-4 w-4 text-(--theme-primary-ink)" />
            نمایش موج رنگی در پایین سربرگ
          </label>
        </div>
        <p className="text-xs leading-5 text-(--theme-text-muted)">
          برای جمع‌شدن سربرگ تا حد محتوای باقی‌مانده، اجزای غیرضروری را خاموش و حداقل ارتفاع و پدینگ‌ها را کم کنید.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {([
            { label: 'فونت عنوان', value: settings.title_font_family, key: 'title_font_family' },
            { label: 'فونت توضیحات', value: settings.subtitle_font_family, key: 'subtitle_font_family' },
          ] as const).map(({ label, value, key }) => (
            <label key={key} className="block text-xs font-semibold text-(--theme-text)">
              {label}
              <select
                value={value}
                onChange={(event) => update({ [key]: fontFamilyValue(event.target.value) })}
                className="mt-1.5 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text)"
              >
                <option value="inherit">همگام با فونت عمومی سایت</option>
                {BUNDLED_FONTS.map((font) => (
                  <option key={font.key} value={font.key} style={{ fontFamily: FONT_CSS_MAP[font.key] }}>
                    {font.label_fa}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {([
            { index: 0, label: 'رنگ موج اول' },
            { index: 1, label: 'رنگ موج دوم' },
            { index: 2, label: 'رنگ موج سوم' },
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
          <p className="mb-3 text-xs font-bold text-(--theme-text)">پیش‌نمایش زندهٔ سربرگ صفحات عمومی و درباره‌ما</p>
          <CmsPageHeader
            title="عنوان نمونه صفحه"
            subtitle="پیش‌نمایش عنوان و توضیح صفحهٔ عمومی"
            badge="معرفی بخش"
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
